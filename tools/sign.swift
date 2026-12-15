// Ed25519 release signing for StoryCraft Creatives updates.
//   sign keygen          make a new key pair: private key into this Mac's Keychain, public key printed
//   sign pubkey          print the public key of the key in the Keychain
//   sign import PUB [check]  read a private key from standard input; check only tests it
//   sign sign FILE       write FILE.sig (base64 signature)
//   sign verify FILE PUB check FILE.sig against a base64 public key
// The private key never leaves the Keychain (service "StoryCraft Creatives release key").
import Foundation
import CryptoKit

let service = "StoryCraft Creatives release key", account = "release"

func security(_ args: [String]) -> (Int32, String) {
    let p = Process(); p.executableURL = URL(fileURLWithPath: "/usr/bin/security"); p.arguments = args
    let out = Pipe(); p.standardOutput = out; p.standardError = Pipe()
    try? p.run(); p.waitUntilExit()
    return (p.terminationStatus, String(decoding: out.fileHandleForReading.readDataToEndOfFile(), as: UTF8.self).trimmingCharacters(in: .whitespacesAndNewlines))
}
func die(_ m: String) -> Never { FileHandle.standardError.write(Data((m + "\n").utf8)); exit(1) }
func privateKey() -> Curve25519.Signing.PrivateKey {
    let (code, b64) = security(["find-generic-password", "-s", service, "-a", account, "-w"])
    guard code == 0, let d = Data(base64Encoded: b64), let k = try? Curve25519.Signing.PrivateKey(rawRepresentation: d) else {
        die("No release key in this Mac's Keychain. Run: ./build.sh keygen")
    }
    return k
}

let a = CommandLine.arguments
switch a.count > 1 ? a[1] : "" {
case "keygen":
    if security(["find-generic-password", "-s", service, "-a", account]).0 == 0 { die("A release key already exists in the Keychain; not replacing it.") }
    let k = Curve25519.Signing.PrivateKey()
    let (code, _) = security(["add-generic-password", "-s", service, "-a", account, "-w", k.rawRepresentation.base64EncodedString()])
    guard code == 0 else { die("Could not save the key in the Keychain") }
    print(k.publicKey.rawRepresentation.base64EncodedString())
case "import":
    // the key comes from standard input (see tools/key-backup.sh), never from the command line. A key already here is not replaced.
    let t = String(decoding: FileHandle.standardInput.readDataToEndOfFile(), as: UTF8.self).trimmingCharacters(in: .whitespacesAndNewlines)
    guard let d = Data(base64Encoded: t), let k = try? Curve25519.Signing.PrivateKey(rawRepresentation: d) else { die("That is not a release key. Wrong password?") }
    let pub = k.publicKey.rawRepresentation.base64EncodedString()
    guard a.count > 2, pub == a[2] else { die("This key does not belong to the app's public key (keys/update-public-key.txt).") }
    if a.count > 3, a[3] == "check" { print("key OK"); break }
    if security(["find-generic-password", "-s", service, "-a", account]).0 == 0 { die("A release key already exists in the Keychain; not replacing it.") }
    guard security(["add-generic-password", "-s", service, "-a", account, "-w", t]).0 == 0 else { die("Could not save the key in the Keychain") }
    print("key saved in the Keychain")
case "pubkey":
    print(privateKey().publicKey.rawRepresentation.base64EncodedString())
case "sign":
    guard a.count > 2, let d = FileManager.default.contents(atPath: a[2]) else { die("usage: sign sign FILE") }
    let s = try! privateKey().signature(for: d)
    try! (s.base64EncodedString() + "\n").write(toFile: a[2] + ".sig", atomically: true, encoding: .utf8)
case "verify":
    guard a.count > 3, let d = FileManager.default.contents(atPath: a[2]),
          let sd = FileManager.default.contents(atPath: a[2] + ".sig"),
          let sig = Data(base64Encoded: String(decoding: sd, as: UTF8.self).trimmingCharacters(in: .whitespacesAndNewlines)),
          let pk = Data(base64Encoded: a[3]), let key = try? Curve25519.Signing.PublicKey(rawRepresentation: pk) else { die("usage: sign verify FILE PUBKEY") }
    if key.isValidSignature(sig, for: d) { print("signature OK") } else { die("signature NOT valid") }
default:
    die("usage: sign keygen | import PUB [check] | pubkey | sign FILE | verify FILE PUBKEY")
}
