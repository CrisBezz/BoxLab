import Foundation
import UIKit
import WebKit

/// Receives one bounded file at a time from the top-level bundled page only.
/// A real file URL, not a browser blob, is handed to the iPad document/share UI.
final class DocumentBridge: NSObject, WKScriptMessageHandlerWithReply, UIDocumentPickerDelegate {
    weak var presenter: UIViewController?
    private let origin: URL
    private var pending: Transfer?
    private var completion: ((Any?, String?) -> Void)?
    #if DEBUG
    var smoke = false
    var smokeFiles = [String: URL]()
    #endif
    private struct Transfer {
        let folder: URL
        let file: URL
        let handle: FileHandle
        let expected: Int
        var received: Int
        let mode: String
    }
    init(origin: URL) { self.origin = origin }
    private func clear() {
        if let transfer = pending {
            try? transfer.handle.close()
            try? FileManager.default.removeItem(at: transfer.folder)
        }
        pending = nil
    }
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage, replyHandler: @escaping (Any?, String?) -> Void) {
        guard message.frameInfo.isMainFrame,
              let url = message.frameInfo.request.url,
              url.scheme == origin.scheme, url.host == origin.host, url.port == origin.port,
              let input = message.body as? [String: Any], let action = input["action"] as? String else {
            replyHandler(nil, "Invalid file service request"); return
        }
        do {
            switch action {
            case "begin":
                guard pending == nil, completion == nil,
                      let name = input["name"] as? String, !name.isEmpty, name.utf8.count <= 240,
                      name == URL(fileURLWithPath: name).lastPathComponent, !name.contains("/"), !name.contains("\\"), !name.contains("\0"),
                      ["boxlab","nom","glb","obj"].contains(URL(fileURLWithPath: name).pathExtension.lowercased()),
                      let size = input["size"] as? Int, size > 0, size <= 256 * 1024 * 1024,
                      let mode = input["mode"] as? String, ["save","share"].contains(mode) else {
                    replyHandler(nil,"File request refused or exceeds the 256 MB transport limit"); return
                }
                let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
                try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
                let file = folder.appendingPathComponent(name)
                do {
                    try Data().write(to: file)
                    pending = Transfer(folder: folder, file: file, handle: try FileHandle(forWritingTo: file), expected: size, received: 0, mode: mode)
                } catch { try? FileManager.default.removeItem(at: folder); throw error }
                replyHandler("ready",nil)
            case "chunk":
                guard var t = pending, completion == nil,
                      let value = input["data"] as? String, value.utf8.count <= 350000,
                      let data = Data(base64Encoded: value), data.count <= 262144, data.count > 0,
                      t.received + data.count <= t.expected else {
                    clear(); replyHandler(nil,"Invalid file chunk"); return
                }
                try t.handle.write(contentsOf: data)
                t.received += data.count; pending = t
                replyHandler("ok",nil)
            case "abort":
                if completion == nil { clear() }
                replyHandler("ok",nil)
            case "finish":
                guard let t = pending, completion == nil, t.received == t.expected else {
                    clear(); replyHandler(nil,"Incomplete file"); return
                }
                try t.handle.close()
                #if DEBUG
                if smoke {
                    let dir = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0].appendingPathComponent("Smoke", isDirectory: true)
                    try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
                    let file = dir.appendingPathComponent(t.file.lastPathComponent)
                    try? FileManager.default.removeItem(at: file)
                    try FileManager.default.copyItem(at: t.file, to: file)
                    smokeFiles[t.file.pathExtension.lowercased()] = file
                    clear(); replyHandler(t.mode == "save" ? "saved" : "shared",nil); return
                }
                #endif
                guard let presenter = presenter, presenter.presentedViewController == nil else {
                    clear(); replyHandler(nil,"File presentation unavailable"); return
                }
                completion = replyHandler
                if t.mode == "share" {
                    let activity = UIActivityViewController(activityItems: [t.file], applicationActivities: nil)
                    activity.popoverPresentationController?.sourceView = presenter.view
                    activity.popoverPresentationController?.sourceRect = CGRect(x: presenter.view.bounds.midX, y: presenter.view.bounds.midY, width: 1, height: 1)
                    activity.completionWithItemsHandler = { [weak self] _, completed, _, error in
                        self?.end(completed ? "shared" : "cancelled", error?.localizedDescription)
                    }
                    presenter.present(activity, animated: true)
                } else {
                    let picker = UIDocumentPickerViewController(forExporting: [t.file], asCopy: true)
                    picker.delegate = self; presenter.present(picker, animated: true)
                }
            #if DEBUG
            case "smokeReadProject":
                guard smoke, let file = smokeFiles["boxlab"], let data = try? Data(contentsOf: file), data.count < 2 * 1024 * 1024 else {
                    replyHandler(nil,"Smoke project unavailable"); return
                }
                replyHandler(data.base64EncodedString(),nil)
            #endif
            default: replyHandler(nil,"Unknown file service operation")
            }
        } catch {
            if completion == nil { clear() }
            replyHandler(nil,error.localizedDescription)
        }
    }
    private func end(_ value: String, _ error: String? = nil) {
        let done = completion; completion = nil; clear(); done?(error == nil ? value : nil,error)
    }
    func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) { end(urls.isEmpty ? "cancelled" : "saved") }
    func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) { end("cancelled") }
}
