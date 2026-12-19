// Run with swift tests/webkit.swift on macOS against the local production server.
import AppKit
import WebKit
let app = NSApplication.shared
app.setActivationPolicy(.prohibited)
final class Check: NSObject, WKNavigationDelegate {
    let view: WKWebView
    let routes = ["/", "/discover", "/events/lagoon", "/reserve/lagoon", "/tickets", "/about", "/concierge"]
    let widths = [320,375,390,430,768,1024,1440,1920]
    var route = 0
    var size = 0
    override init() {
        let configuration = WKWebViewConfiguration()
        configuration.websiteDataStore = .nonPersistent()
        view = WKWebView(frame: NSRect(x:0,y:0,width:390,height:900),configuration:configuration)
        super.init()
        view.navigationDelegate = self
    }
    func next() {
        if route == routes.count { print("System WebKit route checks passed"); exit(0) }
        view.load(URLRequest(url: URL(string:"http://127.0.0.1:3151"+routes[route])!))
    }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) { check() }
    func check() {
        let width = widths[size]
        view.setFrameSize(NSSize(width: CGFloat(width),height:900))
        DispatchQueue.main.asyncAfter(deadline:.now()+0.3) {
            self.view.evaluateJavaScript("document.querySelector('main') !== null && document.querySelectorAll('nav a').length===5 && innerWidth===\(width) && document.documentElement.scrollWidth<=innerWidth") { valid, error in
                guard valid as? Bool == true else { print("WebKit failed",self.routes[self.route],width,error?.localizedDescription ?? "layout");exit(1) }
                self.size += 1
                if self.size == self.widths.count {
                    print("WebKit",self.routes[self.route],"passed")
                    self.size=0; self.route+=1; self.next()
                } else { self.check() }
            }
        }
    }
}
let check = Check()
check.next()
DispatchQueue.main.asyncAfter(deadline:.now()+100){print("WebKit timeout");exit(1)}
app.run()
