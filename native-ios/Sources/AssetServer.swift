import Foundation
import Network

/// Read-only, loopback-only asset server. No upload route, proxying or Internet access.
/// HTTP loopback retains secure-context APIs needed by the existing mesh and UV workers.
final class AssetServer {
    private let queue = DispatchQueue(label: "boxlab.local-assets")
    private let root: URL
    private var listener: NWListener?
    private var sessions = [UUID: NWConnection]()
    let port: UInt16 = 48761
    var origin: URL { URL(string: "http://127.0.0.1:\(port)/")! }

    init(root: URL) { self.root = root.standardizedFileURL }
    func start(_ ready: @escaping (Result<URL, Error>) -> Void) throws {
        let params = NWParameters.tcp
        params.requiredLocalEndpoint = .hostPort(host: "127.0.0.1", port: NWEndpoint.Port(rawValue: port)!)
        let listener = try NWListener(using: params)
        self.listener = listener
        listener.stateUpdateHandler = { [weak self] state in
            guard let self = self else { return }
            switch state {
            case .ready: DispatchQueue.main.async { ready(.success(self.origin)) }
            case .failed(let error): DispatchQueue.main.async { ready(.failure(error)) }
            default: break
            }
        }
        listener.newConnectionHandler = { [weak self] conn in self?.accept(conn) }
        listener.start(queue: queue)
    }

    private func accept(_ connection: NWConnection) {
        let id = UUID()
        sessions[id] = connection
        connection.stateUpdateHandler = { [weak self] state in
            switch state { case .failed, .cancelled: self?.sessions.removeValue(forKey: id); default: break }
        }
        connection.start(queue: queue)
        queue.asyncAfter(deadline: .now() + 15) { [weak self, weak connection] in
            if self?.sessions[id] != nil { connection?.cancel() }
        }
        read(connection, Data())
    }

    private func read(_ conn: NWConnection, _ buffer: Data) {
        conn.receive(minimumIncompleteLength: 1, maximumLength: 16384) { [weak self] data, _, finished, error in
            guard let self = self, error == nil else { conn.cancel(); return }
            var bytes = buffer
            bytes.append(data ?? Data())
            guard bytes.count <= 65536 else { self.reply(conn, status: "431 Request Header Fields Too Large"); return }
            if let end = bytes.range(of: Data("\r\n\r\n".utf8)),
               let header = String(data: bytes[..<end.lowerBound], encoding: .utf8) {
                self.handle(conn, header)
            } else if finished { conn.cancel() }
            else { self.read(conn, bytes) }
        }
    }
    private func handle(_ conn: NWConnection, _ header: String) {
        let lines = header.components(separatedBy: "\r\n")
        let request = lines.first?.split(separator: " ") ?? []
        guard request.count == 3, request[0] == "GET" || request[0] == "HEAD",
              lines.dropFirst().contains(where: { $0.lowercased().trimmingCharacters(in: .whitespaces) == "host: 127.0.0.1:\(port)" }) else {
            reply(conn, status: "403 Forbidden"); return
        }
        let target = String(request[1])
        guard target.hasPrefix("/"), let raw = target.split(separator: "?", maxSplits: 1).first,
              let decoded = String(raw).removingPercentEncoding,
              !decoded.contains("\\"), !decoded.contains("\0"),
              !decoded.split(separator: "/").contains(where: { $0 == ".." || $0 == "." }) else {
            reply(conn, status: "400 Bad Request"); return
        }
        let relative = decoded == "/" ? "index.html" : String(decoded.dropFirst())
        let file = root.appendingPathComponent(relative).standardizedFileURL
        guard file.path.hasPrefix(root.path + "/"), let data = try? Data(contentsOf: file) else {
            reply(conn, status: "404 Not Found"); return
        }
        let types = ["html":"text/html; charset=utf-8","js":"text/javascript; charset=utf-8","mjs":"text/javascript; charset=utf-8",
                     "css":"text/css; charset=utf-8","json":"application/json","svg":"image/svg+xml","png":"image/png",
                     "jpg":"image/jpeg","jpeg":"image/jpeg","wasm":"application/wasm","base64":"text/plain"]
        reply(conn, status: "200 OK", mime: types[file.pathExtension.lowercased()] ?? "application/octet-stream",
              data: data, head: request[0] == "HEAD")
    }
    private func reply(_ conn: NWConnection, status: String, mime: String = "text/plain", data: Data = Data(), head: Bool = false) {
        let csp = "default-src 'self' blob: data:; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; connect-src 'self' blob:; img-src 'self' blob: data:; worker-src 'self' blob:; frame-src 'none'; object-src 'none'; base-uri 'none'"
        let header = "HTTP/1.1 \(status)\r\nContent-Type: \(mime)\r\nContent-Length: \(data.count)\r\nConnection: close\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nContent-Security-Policy: \(csp)\r\n\r\n"
        var message = Data(header.utf8)
        if !head { message.append(data) }
        conn.send(content: message, completion: .contentProcessed { _ in conn.cancel() })
    }
}
