// Runs one test file inside WebKit, the same engine the Mac app uses. Usage: runner <url> <test.js> [screenshot.png]
import AppKit
import WebKit

let app = NSApplication.shared
app.setActivationPolicy(.prohibited)
let args = CommandLine.arguments

final class Delegate: NSObject, WKNavigationDelegate {
    func webView(_ w: WKWebView, didFinish n: WKNavigation!) {
        Task { @MainActor in
            var code: Int32 = 1
            do {
                let js = try String(contentsOfFile: args[2], encoding: .utf8)
                let r = try await w.callAsyncJavaScript(js, arguments: [:], in: nil, contentWorld: .page) as? String ?? "no result"
                print(r)
                code = r.contains("FAIL") || !r.contains("ok ") ? 1 : 0
            } catch { print("FAIL test stopped: \(error)") }
            if args.count > 3, let im = try? await w.takeSnapshot(configuration: nil), let t = im.tiffRepresentation {
                try? NSBitmapImageRep(data: t)?.representation(using: .png, properties: [:])?.write(to: URL(fileURLWithPath: args[3]))
            }
            exit(code)
        }
    }
}

let conf = WKWebViewConfiguration()
conf.websiteDataStore = .nonPersistent()
// The window is never shown, and WebKit slows the timers of a hidden page to one tick a second after a while. Tests need them at full speed
for k in ["hiddenPageDOMTimerThrottlingEnabled", "hiddenPageDOMTimerThrottlingAutoIncreases"]
where conf.preferences.responds(to: Selector(("_set" + k.prefix(1).uppercased() + k.dropFirst() + ":"))) { conf.preferences.setValue(false, forKey: k) }
let win = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1280, height: 860), styleMask: [.titled], backing: .buffered, defer: false)
let web = WKWebView(frame: win.contentView!.bounds, configuration: conf)
win.contentView!.addSubview(web)
let d = Delegate()
web.navigationDelegate = d
web.load(URLRequest(url: URL(string: args[1])!))
DispatchQueue.main.asyncAfter(deadline: .now() + 90) { print("FAIL timed out"); exit(1) }
app.run()
