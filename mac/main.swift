// StoryCraft Creatives — standalone Mac app.
// A small native window around the same web app page. It gives the page the
// "desktop" calls it used inside Claude (files, open in Preview, user name) and
// installs Ed25519-signed updates of the web bundle from GitHub releases.
import Cocoa
import WebKit
import CryptoKit
import UniformTypeIdentifiers

let info = Bundle.main.infoDictionary ?? [:]
let REPO = info["SCRepo"] as? String ?? ""
let PUBKEY = info["SCUpdateKey"] as? String ?? ""
let SHELL_VERSION = Int(info["SCShellVersion"] as? String ?? "1") ?? 1
let BUNDLED_VERSION = info["CFBundleShortVersionString"] as? String ?? "0.0.0"

let fm = FileManager.default
let home = NSHomeDirectory()
let supportDir = home + "/Library/Application Support/StoryCraft Creatives"
let versionsDir = supportDir + "/App versions"
let stateFile = versionsDir + "/state.json"
let updateBackups = supportDir + "/Backups/Before updates"

enum DeskError: Error, LocalizedError {
    case msg(String)
    var errorDescription: String? { if case .msg(let m) = self { return m }; return nil }
}

func expand(_ p: String) -> String {
    if p == "~" { return home }
    if p.hasPrefix("~/") { return home + String(p.dropFirst(1)) }
    return p
}

// MARK: - versions and state

func vparts(_ v: String) -> [Int] { v.split(separator: ".").map { Int($0.filter(\.isNumber)) ?? 0 } }
func vnewer(_ a: String, than b: String) -> Bool {
    let x = vparts(a), y = vparts(b)
    for i in 0..<max(x.count, y.count) {
        let p = i < x.count ? x[i] : 0, q = i < y.count ? y[i] : 0
        if p != q { return p > q }
    }
    return false
}

struct AppState: Codable { var current: String?; var previous: String?; var pinned: Bool? }
func loadState() -> AppState {
    guard let d = fm.contents(atPath: stateFile), let s = try? JSONDecoder().decode(AppState.self, from: d) else { return AppState() }
    return s
}
func saveState(_ s: AppState) {
    try? fm.createDirectory(atPath: versionsDir, withIntermediateDirectories: true)
    if let d = try? JSONEncoder().encode(s) { try? d.write(to: URL(fileURLWithPath: stateFile), options: .atomic) }
}
func installedDir(_ v: String) -> String? {
    if v == BUNDLED_VERSION || v == "bundled" { return Bundle.main.resourcePath! + "/web" }
    let d = versionsDir + "/" + v
    return fm.fileExists(atPath: d + "/index.html") ? d : nil
}
/// The web bundle in use: a downloaded one if it is newer than the one inside the app
/// (or if the user rolled back to it), else the one inside the app.
func activeVersion() -> String {
    let s = loadState()
    if let c = s.current, installedDir(c) != nil {
        if s.pinned == true || vnewer(c, than: BUNDLED_VERSION) { return c }
    }
    return BUNDLED_VERSION
}
func activeDir() -> String { installedDir(activeVersion()) ?? (Bundle.main.resourcePath! + "/web") }

// MARK: - serving the page from storycraft://app/

final class SchemeHandler: NSObject, WKURLSchemeHandler {
    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url else { return }
        var rel = url.path.removingPercentEncoding ?? url.path
        if rel.isEmpty || rel == "/" { rel = "/index.html" }
        let root = URL(fileURLWithPath: activeDir()).standardizedFileURL
        let file = root.appendingPathComponent(String(rel.dropFirst())).standardizedFileURL
        guard file.path.hasPrefix(root.path), let data = fm.contents(atPath: file.path) else {
            task.didFailWithError(NSError(domain: NSURLErrorDomain, code: NSURLErrorFileDoesNotExist)); return
        }
        let mime = UTType(filenameExtension: file.pathExtension)?.preferredMIMEType ?? "application/octet-stream"
        let resp = HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1",
                                   headerFields: ["Content-Type": mime, "Content-Length": "\(data.count)", "Cache-Control": "no-store"])!
        task.didReceive(resp); task.didReceive(data); task.didFinish()
    }
    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}

// MARK: - the "desktop" bridge

final class Bridge: NSObject, WKScriptMessageHandlerWithReply {
    func userContentController(_ ucc: WKUserContentController, didReceive message: WKScriptMessage,
                               replyHandler: @escaping (Any?, String?) -> Void) {
        // Only the app's own page may use files. A website shown inside a note (a frame) may not.
        guard message.frameInfo.isMainFrame, message.frameInfo.securityOrigin.protocol == "storycraft" else { replyHandler(nil, "Not allowed"); return }
        guard let body = message.body as? [String: Any], let op = body["op"] as? String else { replyHandler(nil, "Bad call"); return }
        let a = body["a"] as? [Any] ?? []
        func s(_ i: Int) -> String { i < a.count ? (a[i] as? String ?? "\(a[i])") : "" }
        do { replyHandler(try run(op, s), nil) }
        catch { replyHandler(nil, error.localizedDescription) }
    }

    func writeInPlace(_ data: Data, to path: String) throws {
        // Overwrite an existing file's contents instead of replacing the file, so
        // Google Drive keeps the same file (and the phone app keeps its access to it).
        if fm.fileExists(atPath: path) {
            let h = try FileHandle(forWritingTo: URL(fileURLWithPath: path))
            defer { try? h.close() }
            try h.truncate(atOffset: 0); try h.write(contentsOf: data)
        } else {
            try data.write(to: URL(fileURLWithPath: path))
        }
    }

    func run(_ op: String, _ s: (Int) -> String) throws -> Any? {
        switch op {
        case "exists": return fm.fileExists(atPath: expand(s(0)))
        case "readdir":
            let p = expand(s(0))
            return try fm.contentsOfDirectory(atPath: p).map { n -> [String: Any] in
                var dir: ObjCBool = false; fm.fileExists(atPath: p + "/" + n, isDirectory: &dir)
                return ["name": n, "isFile": !dir.boolValue, "isDirectory": dir.boolValue]
            }
        case "stat":
            let at = try fm.attributesOfItem(atPath: expand(s(0)))
            let isDir = (at[.type] as? FileAttributeType) == .typeDirectory
            let m = (at[.modificationDate] as? Date)?.timeIntervalSince1970 ?? 0
            return ["mtimeMs": m * 1000, "size": (at[.size] as? NSNumber)?.intValue ?? 0, "isFile": !isDir, "isDirectory": isDir]
        case "readFile":
            guard let d = fm.contents(atPath: expand(s(0))) else { throw DeskError.msg("File not found: " + s(0)) }
            if s(1) == "base64" { return d.base64EncodedString() }
            return String(decoding: d, as: UTF8.self)
        case "writeFile":
            let d: Data
            if s(2) == "base64" { guard let x = Data(base64Encoded: s(1), options: .ignoreUnknownCharacters) else { throw DeskError.msg("Bad file data") }; d = x }
            else { d = Data(s(1).utf8) }
            try writeInPlace(d, to: expand(s(0))); return true
        case "mkdir":
            try fm.createDirectory(atPath: expand(s(0)), withIntermediateDirectories: true); return true
        case "rename":
            let from = expand(s(0)), to = expand(s(1))
            var dir: ObjCBool = false
            if fm.fileExists(atPath: to, isDirectory: &dir), !dir.boolValue {
                guard let d = fm.contents(atPath: from) else { throw DeskError.msg("File not found: " + s(0)) }
                try writeInPlace(d, to: to); try fm.removeItem(atPath: from)
            } else { try fm.moveItem(atPath: from, toPath: to) }
            return true
        case "copyFile":
            let from = expand(s(0)), to = expand(s(1))
            if fm.fileExists(atPath: to) {
                guard let d = fm.contents(atPath: from) else { throw DeskError.msg("File not found: " + s(0)) }
                try writeInPlace(d, to: to)
            } else { try fm.copyItem(atPath: from, toPath: to) }
            return true
        case "remove":
            // move to the Bin (Google Drive files go to Drive's trash), so a mistake can be undone
            let p = expand(s(0))
            guard fm.fileExists(atPath: p) else { return true }
            try fm.trashItem(at: URL(fileURLWithPath: p), resultingItemURL: nil); return true
        case "openPath":
            let p = expand(s(0))
            guard fm.fileExists(atPath: p) else { throw DeskError.msg("Not found: " + s(0)) }
            guard NSWorkspace.shared.open(URL(fileURLWithPath: p)) else { throw DeskError.msg("Could not open " + s(0)) }
            return true
        case "showItemInFolder":
            NSWorkspace.shared.activateFileViewerSelecting([URL(fileURLWithPath: expand(s(0)))]); return true
        case "username": return NSUserName()
        case "setIcon":
            if let r = s(0).range(of: "base64,"), let d = Data(base64Encoded: String(s(0)[r.upperBound...])), let img = NSImage(data: d) {
                NSApp.applicationIconImage = img
            }
            return true
        case "version": return ["web": activeVersion(), "bundled": BUNDLED_VERSION, "shell": SHELL_VERSION]
        case "checkUpdates": DispatchQueue.main.async { Updater.shared.check(userAsked: true) }; return true
        case "rollBack": DispatchQueue.main.async { Updater.shared.rollBack() }; return true
        default: throw DeskError.msg("Unknown call: " + op)
        }
    }
}

// MARK: - updates

final class Updater {
    static let shared = Updater()
    weak var web: WKWebView?
    var busy = false

    /// Where update.json comes from: a test folder set with
    /// `defaults write com.storycraft.creatives SCUpdateFeed file:///path/` or the latest GitHub release.
    func feedAssets(_ done: @escaping (Result<[String: URL], Error>) -> Void) {
        if let feed = UserDefaults.standard.string(forKey: "SCUpdateFeed"), let base = URL(string: feed) {
            var m: [String: URL] = [:]
            for n in ["update.json", "update.json.sig", "mac-web-bundle.zip"] { m[n] = base.appendingPathComponent(n) }
            done(.success(m)); return
        }
        guard !REPO.isEmpty, let api = URL(string: "https://api.github.com/repos/\(REPO)/releases/latest") else { done(.failure(DeskError.msg("No update source set"))); return }
        var req = URLRequest(url: api); req.setValue("StoryCraft-Creatives-Mac", forHTTPHeaderField: "User-Agent")
        req.setValue("application/vnd.github+json", forHTTPHeaderField: "Accept")
        URLSession.shared.dataTask(with: req) { d, r, e in
            if let e = e { done(.failure(e)); return }
            guard let d = d, let j = try? JSONSerialization.jsonObject(with: d) as? [String: Any], let assets = j["assets"] as? [[String: Any]] else {
                done(.failure(DeskError.msg("No release found on GitHub yet"))); return
            }
            var m: [String: URL] = [:]
            for a in assets { if let n = a["name"] as? String, let u = a["browser_download_url"] as? String, let url = URL(string: u) { m[n] = url } }
            done(.success(m))
        }.resume()
    }

    func get(_ url: URL, _ done: @escaping (Data?) -> Void) {
        if url.isFileURL { done(fm.contents(atPath: url.path)); return }
        var req = URLRequest(url: url); req.setValue("StoryCraft-Creatives-Mac", forHTTPHeaderField: "User-Agent")
        URLSession.shared.dataTask(with: req) { d, r, _ in
            let ok = ((r as? HTTPURLResponse)?.statusCode ?? 200) < 400
            done(ok ? d : nil)
        }.resume()
    }

    func alert(_ title: String, _ text: String, _ buttons: [String] = ["OK"]) -> NSApplication.ModalResponse {
        let a = NSAlert(); a.messageText = title; a.informativeText = text
        for b in buttons { a.addButton(withTitle: b) }
        return a.runModal()
    }

    func check(userAsked: Bool) {
        if busy { return }; busy = true
        let fail: (String) -> Void = { m in DispatchQueue.main.async { self.busy = false; if userAsked { _ = self.alert("Couldn’t check for updates", m) } } }
        feedAssets { res in
            guard case .success(let assets) = res else { if case .failure(let e) = res { fail(e.localizedDescription) }; return }
            guard let mu = assets["update.json"], let su = assets["update.json.sig"] else { fail("The latest release has no update files."); return }
            self.get(mu) { md in self.get(su) { sd in
                guard let md = md, let sd = sd else { fail("Could not download the update details."); return }
                guard self.verify(md, sigFile: sd) else { fail("The update’s signature is not valid, so it was not installed."); return }
                guard let man = try? JSONSerialization.jsonObject(with: md) as? [String: Any],
                      let v = man["version"] as? String, let mac = man["mac"] as? [String: Any],
                      let file = mac["file"] as? String, let sha = mac["sha256"] as? String else { fail("The update details are unreadable."); return }
                DispatchQueue.main.async { self.offer(v, file: file, sha: sha, man: man, assets: assets, userAsked: userAsked) }
            } }
        }
    }

    func verify(_ data: Data, sigFile: Data) -> Bool {
        guard let pk = Data(base64Encoded: PUBKEY), let key = try? Curve25519.Signing.PublicKey(rawRepresentation: pk) else { return false }
        let t = String(decoding: sigFile, as: UTF8.self).trimmingCharacters(in: .whitespacesAndNewlines)
        guard let sig = Data(base64Encoded: t) else { return false }
        return key.isValidSignature(sig, for: data)
    }

    func offer(_ v: String, file: String, sha: String, man: [String: Any], assets: [String: URL], userAsked: Bool) {
        let cur = activeVersion()
        if !vnewer(v, than: cur) {
            busy = false
            if userAsked { _ = alert("You’re up to date", "StoryCraft Creatives \(cur) is the latest version.") }
            return
        }
        let skipped = UserDefaults.standard.string(forKey: "SCSkipVersion")
        if !userAsked && skipped == v { busy = false; return }
        if let need = man["minShell"] as? Int, need > SHELL_VERSION {
            busy = false
            if alert("Version \(v) needs a new download", "This update changes the Mac app itself. Download the new DMG from the Releases page and install it over this one. Your data is not affected.", ["Open Releases page", "Later"]) == .alertFirstButtonReturn,
               let u = URL(string: "https://github.com/\(REPO)/releases/latest") { NSWorkspace.shared.open(u) }
            return
        }
        let notes = (man["notes"] as? String).map { "\n\n" + $0 } ?? ""
        let r = alert("Update to version \(v)?", "You have \(cur). A backup of the data on this Mac is taken first, and you can roll back from the StoryCraft Creatives menu." + notes, ["Install update", "Later", "Skip this version"])
        if r == .alertThirdButtonReturn { UserDefaults.standard.set(v, forKey: "SCSkipVersion") }
        guard r == .alertFirstButtonReturn, let zu = assets[file] else { busy = false; return }
        get(zu) { zd in DispatchQueue.main.async {
            defer { self.busy = false }
            guard let zd = zd else { _ = self.alert("Update failed", "Could not download the update."); return }
            let got = SHA256.hash(data: zd).map { String(format: "%02x", $0) }.joined()
            guard got == sha.lowercased() else { _ = self.alert("Update failed", "The download does not match the signed update, so it was not installed."); return }
            do { try self.install(v, zip: zd, from: cur); self.web?.reload()
                _ = self.alert("Updated to \(v)", "A backup of your data from before the update is in Backups › Before updates.")
            } catch { _ = self.alert("Update failed", error.localizedDescription + "\nNothing was changed.") }
        } }
    }

    func backup(_ label: String) throws -> String {
        let df = DateFormatter(); df.dateFormat = "yyyy-MM-dd HHmm"
        let dir = updateBackups + "/" + df.string(from: Date()) + " " + label
        try fm.createDirectory(atPath: dir, withIntermediateDirectories: true)
        for sub in ["Data", "Settings"] where fm.fileExists(atPath: supportDir + "/" + sub) {
            try fm.copyItem(atPath: supportDir + "/" + sub, toPath: dir + "/" + sub)
        }
        // a copy of the Google Drive data file too, if Drive is on this Mac
        let cs = home + "/Library/CloudStorage"
        for g in (try? fm.contentsOfDirectory(atPath: cs)) ?? [] where g.hasPrefix("GoogleDrive") {
            for top in ["My Drive/StoryCraft Creatives", "My Drive/Project Priyanka"] {
                let f = cs + "/" + g + "/" + top + "/shoots.json"
                if fm.fileExists(atPath: f) { try? fm.copyItem(atPath: f, toPath: dir + "/shoots (Google Drive).json"); break }
            }
        }
        return dir
    }

    func install(_ v: String, zip: Data, from cur: String) throws {
        _ = try backup("v\(cur) to v\(v)")
        try fm.createDirectory(atPath: versionsDir, withIntermediateDirectories: true)
        let tmpZip = versionsDir + "/.download.zip", tmpDir = versionsDir + "/." + v
        try? fm.removeItem(atPath: tmpDir)
        try zip.write(to: URL(fileURLWithPath: tmpZip))
        defer { try? fm.removeItem(atPath: tmpZip) }
        let p = Process(); p.executableURL = URL(fileURLWithPath: "/usr/bin/ditto"); p.arguments = ["-x", "-k", tmpZip, tmpDir]
        try p.run(); p.waitUntilExit()
        guard p.terminationStatus == 0, fm.fileExists(atPath: tmpDir + "/index.html") else { throw DeskError.msg("The update could not be unpacked.") }
        let final = versionsDir + "/" + v
        try? fm.removeItem(atPath: final)
        try fm.moveItem(atPath: tmpDir, toPath: final)
        var s = loadState(); s.previous = cur; s.current = v; s.pinned = false; saveState(s)
        // keep only the newest few downloaded versions
        let keep = Set([v, cur])
        let all = ((try? fm.contentsOfDirectory(atPath: versionsDir)) ?? []).filter { !$0.hasPrefix(".") && $0 != "state.json" }
        for old in all.sorted(by: { vnewer($1, than: $0) }).dropLast(3) where !keep.contains(old) { try? fm.removeItem(atPath: versionsDir + "/" + old) }
    }

    func rollBack() {
        let cur = activeVersion(), s = loadState()
        var options = ((try? fm.contentsOfDirectory(atPath: versionsDir)) ?? []).filter { !$0.hasPrefix(".") && $0 != "state.json" && $0 != cur && installedDir($0) != nil }
        if cur != BUNDLED_VERSION { options.append(BUNDLED_VERSION) }
        options = Array(Set(options)).sorted { vnewer($0, than: $1) }
        guard !options.isEmpty else { _ = alert("Nothing to roll back to", "You are on version \(cur), the only version on this Mac."); return }
        let target = s.previous.flatMap { p in options.contains(p) ? p : nil } ?? options[0]
        let r = alert("Roll back to version \(target)?", "You are on \(cur). The app goes back to \(target)'s screens. Your jobs, bills and payments are not changed. A backup is taken first.\n\nIt stays on \(target) until you choose Check for Updates.", ["Roll back", "Cancel"])
        guard r == .alertFirstButtonReturn else { return }
        do { _ = try backup("rollback v\(cur) to v\(target)") } catch {}
        var n = loadState(); n.previous = cur; n.current = target; n.pinned = true; saveState(n)
        UserDefaults.standard.set(cur, forKey: "SCSkipVersion")
        web?.reload()
    }
}

// MARK: - window, menus, dialogs

final class AppDelegate: NSObject, NSApplicationDelegate, NSWindowDelegate, WKUIDelegate, WKNavigationDelegate {
    var window: NSWindow!
    var web: WKWebView!
    var leaving = false   // the user has already agreed to close

    // MARK: unsaved changes: ask before anything that would throw away a half-filled form
    func pageHasChanges(_ done: @escaping (Bool) -> Void) {
        var answered = false
        func reply(_ v: Bool) { if !answered { answered = true; done(v) } }
        web.evaluateJavaScript("typeof window.unsavedChanges === 'function' && window.unsavedChanges()") { r, _ in reply((r as? Bool) ?? false) }
        DispatchQueue.main.asyncAfter(deadline: .now() + 3) { reply(false) }   // a stuck page must not block quitting
    }
    func discardOK(_ verb: String) -> Bool {
        let a = NSAlert(); a.messageText = "You have unsaved changes"; a.informativeText = "\(verb) without saving them?"
        a.addButton(withTitle: "Keep Editing"); a.addButton(withTitle: verb)
        return a.runModal() == .alertSecondButtonReturn
    }
    func unlessUnsaved(_ verb: String, _ go: @escaping () -> Void) {
        pageHasChanges { dirty in if !dirty || self.discardOK(verb) { go() } }
    }
    func applicationShouldTerminate(_ s: NSApplication) -> NSApplication.TerminateReply {
        if leaving { return .terminateNow }
        if window.attachedSheet != nil { window.makeKeyAndOrderFront(nil); return .terminateCancel }   // a question is already open
        pageHasChanges { dirty in
            let ok = !dirty || self.discardOK("Quit")
            if ok { self.leaving = true }
            NSApp.reply(toApplicationShouldTerminate: ok)
        }
        return .terminateLater
    }
    func windowShouldClose(_ w: NSWindow) -> Bool {
        if leaving { return true }
        unlessUnsaved("Close") { self.leaving = true; w.close() }
        return false
    }

    func applicationDidFinishLaunching(_ n: Notification) {
        buildMenu()
        let cfg = WKWebViewConfiguration()
        cfg.setURLSchemeHandler(SchemeHandler(), forURLScheme: "storycraft")
        cfg.userContentController.addScriptMessageHandler(Bridge(), contentWorld: .page, name: "desk")
        cfg.preferences.setValue(true, forKey: "developerExtrasEnabled")
        web = WKWebView(frame: .zero, configuration: cfg)
        web.uiDelegate = self; web.navigationDelegate = self
        web.setValue(false, forKey: "drawsBackground")
        Updater.shared.web = web
        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1280, height: 840),
                          styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
        window.title = "StoryCraft Creatives"; window.contentView = web
        window.delegate = self; window.isReleasedWhenClosed = false
        window.center(); window.setFrameAutosaveName("main"); window.makeKeyAndOrderFront(nil)
        web.load(URLRequest(url: URL(string: "storycraft://app/index.html")!))
        NSApp.activate(ignoringOtherApps: true)
        DispatchQueue.main.asyncAfter(deadline: .now() + 8) { self.autoCheck(force: true) }
        // check again every few hours while the app stays open, and after the Mac wakes from sleep
        let h = UserDefaults.standard.double(forKey: "SCCheckHours")
        let t = Timer(timeInterval: h > 0 ? min(15 * 60, h * 3600) : 15 * 60, repeats: true) { [weak self] _ in self?.autoCheck() }
        RunLoop.main.add(t, forMode: .common)
        NSWorkspace.shared.notificationCenter.addObserver(forName: NSWorkspace.didWakeNotification, object: nil, queue: .main) { [weak self] _ in
            DispatchQueue.main.asyncAfter(deadline: .now() + 30) { self?.autoCheck() }
        }
    }

    /// Automatic check, at most once every `SCCheckHours` hours (default 4).
    func autoCheck(force: Bool = false) {
        let d = UserDefaults.standard
        let hours = d.double(forKey: "SCCheckHours") > 0 ? d.double(forKey: "SCCheckHours") : 4
        let last = d.double(forKey: "SCLastCheck")
        let now = Date().timeIntervalSince1970
        if !force && last > 0 && now - last < hours * 3600 && last <= now { return }
        if window.attachedSheet != nil || NSApp.modalWindow != nil { return }   // don't interrupt a dialog
        // an update reloads the screen, so it waits while a form has unsaved changes
        pageHasChanges { dirty in if !dirty { d.set(now, forKey: "SCLastCheck"); Updater.shared.check(userAsked: false) } }
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ s: NSApplication) -> Bool { true }

    func buildMenu() {
        let main = NSMenu()
        func item(_ t: String, _ a: Selector?, _ k: String = "", _ target: AnyObject? = nil) -> NSMenuItem {
            let i = NSMenuItem(title: t, action: a, keyEquivalent: k); i.target = target; return i
        }
        let app = NSMenu(title: "StoryCraft Creatives")
        app.addItem(item("About StoryCraft Creatives", #selector(about), "", self))
        app.addItem(item("Check for Updates…", #selector(checkUpdates), "", self))
        app.addItem(item("Roll Back to an Earlier Version…", #selector(rollBack), "", self))
        app.addItem(item("Show Backups Taken Before Updates", #selector(showBackups), "", self))
        app.addItem(.separator())
        app.addItem(item("Hide StoryCraft Creatives", #selector(NSApplication.hide(_:)), "h"))
        app.addItem(.separator())
        app.addItem(item("Quit StoryCraft Creatives", #selector(NSApplication.terminate(_:)), "q"))
        let edit = NSMenu(title: "Edit")
        edit.addItem(item("Undo", Selector(("undo:")), "z"))
        let redo = item("Redo", Selector(("redo:")), "z"); redo.keyEquivalentModifierMask = [.command, .shift]; edit.addItem(redo)
        edit.addItem(.separator())
        edit.addItem(item("Cut", #selector(NSText.cut(_:)), "x"))
        edit.addItem(item("Copy", #selector(NSText.copy(_:)), "c"))
        edit.addItem(item("Paste", #selector(NSText.paste(_:)), "v"))
        edit.addItem(item("Select All", #selector(NSText.selectAll(_:)), "a"))
        let view = NSMenu(title: "View")
        view.addItem(item("Reload", #selector(reload), "r", self))
        let win = NSMenu(title: "Window")
        win.addItem(item("Minimize", #selector(NSWindow.performMiniaturize(_:)), "m"))
        win.addItem(item("Close", #selector(NSWindow.performClose(_:)), "w"))
        for m in [app, edit, view, win] { let i = NSMenuItem(); i.submenu = m; main.addItem(i) }
        NSApp.mainMenu = main; NSApp.windowsMenu = win
    }
    @objc func about() {
        _ = Updater.shared.alert("StoryCraft Creatives", "App version \(activeVersion()) (installed with \(BUNDLED_VERSION), shell \(SHELL_VERSION)).\nYour data stays in Google Drive and in ~/Library/Application Support/StoryCraft Creatives.")
    }
    @objc func checkUpdates() { unlessUnsaved("Continue") { Updater.shared.check(userAsked: true) } }
    @objc func rollBack() { unlessUnsaved("Continue") { Updater.shared.rollBack() } }
    @objc func showBackups() { try? fm.createDirectory(atPath: updateBackups, withIntermediateDirectories: true); NSWorkspace.shared.open(URL(fileURLWithPath: updateBackups)) }
    @objc func reload() { unlessUnsaved("Reload") { self.web.reload() } }

    // open links to websites in the browser
    func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if let u = a.request.url, u.scheme == "http" || u.scheme == "https", a.navigationType == .linkActivated || a.targetFrame == nil {
            NSWorkspace.shared.open(u); decisionHandler(.cancel); return
        }
        decisionHandler(.allow)
    }
    func webView(_ w: WKWebView, createWebViewWith c: WKWebViewConfiguration, for a: WKNavigationAction, windowFeatures f: WKWindowFeatures) -> WKWebView? {
        if let u = a.request.url, u.scheme == "http" || u.scheme == "https" { NSWorkspace.shared.open(u) }
        return nil
    }
    func webView(_ w: WKWebView, runOpenPanelWith p: WKOpenPanelParameters, initiatedByFrame f: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
        let o = NSOpenPanel(); o.allowsMultipleSelection = p.allowsMultipleSelection; o.canChooseDirectories = false
        o.beginSheetModal(for: window) { r in completionHandler(r == .OK ? o.urls : nil) }
    }
    func webView(_ w: WKWebView, runJavaScriptAlertPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let a = NSAlert(); a.messageText = m; a.addButton(withTitle: "OK")
        a.beginSheetModal(for: window) { _ in completionHandler() }
    }
    func webView(_ w: WKWebView, runJavaScriptConfirmPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let a = NSAlert(); a.messageText = m; a.addButton(withTitle: "OK"); a.addButton(withTitle: "Cancel")
        a.beginSheetModal(for: window) { r in completionHandler(r == .alertFirstButtonReturn) }
    }
    func webView(_ w: WKWebView, runJavaScriptTextInputPanelWithPrompt p: String, defaultText d: String?, initiatedByFrame f: WKFrameInfo, completionHandler: @escaping (String?) -> Void) {
        let a = NSAlert(); a.messageText = p; a.addButton(withTitle: "OK"); a.addButton(withTitle: "Cancel")
        let t = NSTextField(frame: NSRect(x: 0, y: 0, width: 300, height: 24)); t.stringValue = d ?? ""; a.accessoryView = t
        a.window.initialFirstResponder = t
        a.beginSheetModal(for: window) { r in completionHandler(r == .alertFirstButtonReturn ? t.stringValue : nil) }
    }
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.regular)
app.run()
