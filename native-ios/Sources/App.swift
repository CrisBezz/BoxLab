import UIKit
import WebKit

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    var window: UIWindow?
    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        let window = UIWindow(frame: UIScreen.main.bounds)
        window.rootViewController = BoxLabController()
        window.makeKeyAndVisible()
        self.window = window
        return true
    }
}

final class BoxLabController: UIViewController, WKNavigationDelegate, WKUIDelegate {
    private var server: AssetServer?
    private var bridge: DocumentBridge?
    private var web: WKWebView?
    private let receipt = UILabel()
    #if DEBUG
    private var smoke: Bool { ProcessInfo.processInfo.arguments.contains("--boxlab-smoke") }
    #endif
    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 0.067, green: 0.075, blue: 0.094, alpha: 1)
        receipt.textColor = .white; receipt.numberOfLines = 0; receipt.textAlignment = .center
        receipt.text = "Starting BoxLab…"; receipt.accessibilityIdentifier = "BoxLabReceipt"
        receipt.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(receipt)
        NSLayoutConstraint.activate([receipt.centerXAnchor.constraint(equalTo: view.centerXAnchor),receipt.centerYAnchor.constraint(equalTo: view.centerYAnchor),receipt.widthAnchor.constraint(lessThanOrEqualTo: view.widthAnchor, multiplier: 0.9)])
        guard let root = Bundle.main.url(forResource: "GeneratedWeb", withExtension: nil) else {
            receipt.text = "BoxLab resources missing"; return
        }
        let server = AssetServer(root: root); self.server = server
        do {
            try server.start { [weak self] result in
                switch result {
                case .success(let url): self?.launch(url)
                case .failure(let error): self?.showError(error.localizedDescription)
                }
            }
        } catch { showError(error.localizedDescription) }
    }
    private func launch(_ origin: URL) {
        let configuration = WKWebViewConfiguration()
        let bridge = DocumentBridge(origin: origin)
        bridge.presenter = self
        #if DEBUG
        bridge.smoke = smoke
        if smoke { configuration.websiteDataStore = .nonPersistent() }
        #endif
        configuration.userContentController.addScriptMessageHandler(bridge, contentWorld: .page, name: "boxlabDocument")
        self.bridge = bridge
        let web = WKWebView(frame: .zero, configuration: configuration)
        self.web = web; web.navigationDelegate = self; web.uiDelegate = self
        web.scrollView.bounces = false; web.scrollView.contentInsetAdjustmentBehavior = .never
        web.isOpaque = false; web.backgroundColor = view.backgroundColor
        web.translatesAutoresizingMaskIntoConstraints = false
        view.insertSubview(web, at: 0)
        NSLayoutConstraint.activate([web.leadingAnchor.constraint(equalTo: view.leadingAnchor),web.trailingAnchor.constraint(equalTo: view.trailingAnchor),web.topAnchor.constraint(equalTo: view.topAnchor),web.bottomAnchor.constraint(equalTo: view.bottomAnchor)])
        web.load(URLRequest(url: origin))
    }
    private func showError(_ description: String) {
        receipt.isHidden = false; receipt.text = "BoxLab could not start: \(description)"
    }
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let url = navigationAction.request.url
        let origin = server?.origin
        let local = url?.scheme == origin?.scheme && url?.host == origin?.host && url?.port == origin?.port
        decisionHandler(local ? .allow : .cancel)
    }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { showError(error.localizedDescription) }
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) { showError(error.localizedDescription) }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { showError("The modelling view stopped; reopen BoxLab.") }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        receipt.isHidden = true
        #if DEBUG
        if smoke {
            receipt.isHidden = false; receipt.text = "SMOKE RUNNING"
            guard let url = Bundle.main.url(forResource: "smoke", withExtension: "js"), let script = try? String(contentsOf: url, encoding: .utf8) else { showError("Smoke script missing"); return }
            webView.evaluateJavaScript(script) { [weak self] _, error in
                if let error = error { self?.showError(error.localizedDescription) }
                else { self?.pollSmoke(remaining: 100) }
            }
        }
        #endif
    }
    #if DEBUG
    private func pollSmoke(remaining: Int) {
        guard remaining > 0 else { receipt.text = "SMOKE FAIL timeout"; return }
        web?.evaluateJavaScript("globalThis.__boxlabSmokeResult || ''") { [weak self] value, error in
            guard let self = self else { return }
            if let value = value as? String, !value.isEmpty {
                self.receipt.text = value; print(value); return
            }
            DispatchQueue.main.asyncAfter(deadline: .now() + 1) { self.pollSmoke(remaining: remaining - 1) }
        }
    }
    #endif
    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        #if DEBUG
        if smoke { completionHandler(true); return }
        #endif
        guard presentedViewController == nil else { completionHandler(false); return }
        let alert = UIAlertController(title: "BoxLab", message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in completionHandler(false) })
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(true) })
        present(alert, animated: true)
    }
    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        guard presentedViewController == nil else { completionHandler(); return }
        let alert = UIAlertController(title: "BoxLab", message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler() })
        present(alert, animated: true)
    }
}
