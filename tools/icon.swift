// Draws the app icons from mac/mark.png: icon OUT_DIR
// writes mac.png (1024, rounded, for the Mac .icns) and square PNGs for the web app.
import AppKit

let a = CommandLine.arguments
guard a.count > 2, let mark = NSImage(contentsOfFile: a[1]) else { print("usage: icon MARK.png OUT_DIR"); exit(1) }
let out = a[2]

func render(_ size: Int, rounded: Bool, inset: CGFloat) -> Data {
    let s = CGFloat(size)
    let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: size, pixelsHigh: size, bitsPerSample: 8, samplesPerPixel: 4,
                               hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
    let box = rounded ? NSRect(x: s * 0.1, y: s * 0.1, width: s * 0.8, height: s * 0.8) : NSRect(x: 0, y: 0, width: s, height: s)
    let path = rounded ? NSBezierPath(roundedRect: box, xRadius: box.width * 0.225, yRadius: box.width * 0.225) : NSBezierPath(rect: box)
    NSColor.white.setFill(); path.fill()
    path.addClip()
    mark.draw(in: box.insetBy(dx: box.width * inset, dy: box.width * inset))
    NSGraphicsContext.restoreGraphicsState()
    return rep.representation(using: .png, properties: [:])!
}
try! render(1024, rounded: true, inset: 0.02).write(to: URL(fileURLWithPath: out + "/mac.png"))
for n in [180, 192, 512] { try! render(n, rounded: false, inset: 0.06).write(to: URL(fileURLWithPath: out + "/icon-\(n).png")) }
