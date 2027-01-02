// macOS boundary only. No mutable credential API, logging, environment,
// subprocess or on-disk output. The caller validates the store and its owner.
import Foundation
import Security
import LocalAuthentication
import CryptoKit

func unseal9(_ sealed: Data, _ encoded: Data, _ aad: Data) -> Data? {
    guard var key = Data(base64Encoded: encoded), key.count == 32,
          key.base64EncodedData() == encoded else { return nil }
    defer { key.resetBytes(in: 0..<key.count) }
    guard let bytes = Data(base64Encoded: sealed), bytes.count >= 30,
          bytes.base64EncodedData() == sealed else { return nil }
    do {
        let nonce = try AES.GCM.Nonce(data: bytes.prefix(12))
        let box = try AES.GCM.SealedBox(nonce: nonce,
            ciphertext: bytes.dropFirst(28), tag: bytes[12..<28])
        return try AES.GCM.open(box, using: SymmetricKey(data: key), authenticating: aad)
    } catch { return nil }
}

private func readMaster9(_ identifier: String, interactive: Bool, status: inout OSStatus) -> Data? {
    // Older login-keychain ACL prompts are process-wide. This CLI runs a
    // single request loop. Restore the caller's original UI policy on exit.
    var previous: DarwinBoolean = false
    if !interactive {
        guard SecKeychainGetUserInteractionAllowed(&previous) == errSecSuccess,
              SecKeychainSetUserInteractionAllowed(false) == errSecSuccess else { return nil }
    }
    defer {
        if !interactive { _ = SecKeychainSetUserInteractionAllowed(previous.boolValue) }
    }
    let context = LAContext()
    context.interactionNotAllowed = !interactive
    defer { context.invalidate() }
    let attributes: [String:Any] = [
        kSecClass as String: kSecClassGenericPassword,
        kSecAttrService as String: "com.xiaok.credentials.master.v2",
        kSecAttrAccount as String: identifier,
        kSecUseAuthenticationContext as String: context,
        kSecMatchLimit as String: kSecMatchLimitOne,
        kSecReturnData as String: true,
    ]
    var result: CFTypeRef?
    status = SecItemCopyMatching(attributes as CFDictionary,&result)
    guard status == errSecSuccess else {
        return nil
    }
    return result as? Data
}

@_cdecl("xk_unseal9")
public func xkUnseal9(_ account: UnsafePointer<UInt8>?, _ n: Int,
                     _ ciphertext: UnsafePointer<UInt8>?, _ count: Int,
                     _ context: UnsafePointer<UInt8>?, _ contextSize: Int,
                     _ interactive: Int32, _ output: UnsafeMutablePointer<UInt8>?, _ cap: Int) -> Int32 {
    guard n == 36, count >= 40, count <= 8 * 1024 * 1024,
          contextSize > 0, contextSize <= 32768, cap <= 8 * 1024 * 1024,
          let account,let ciphertext,let context,let output else { return -1 }
    return autoreleasepool {
        var status: OSStatus = errSecSuccess
        guard let identifier = String(bytes: UnsafeBufferPointer(start: account, count: n), encoding: .ascii),
              UUID(uuidString: identifier)?.uuidString.lowercased() == identifier,
              var encoded = readMaster9(identifier, interactive: interactive == 1, status: &status) else {
            switch status {
            case errSecAuthFailed, errSecInteractionNotAllowed, errSecUserCanceled, errSecItemNotFound:
                return status
            default: return -1
            }
        }
        defer { encoded.resetBytes(in: 0..<encoded.count) }
        guard var value = unseal9(Data(bytes: ciphertext, count: count), encoded,
            Data(bytes: context, count: contextSize)) else { return -1 }
        defer { value.resetBytes(in: 0..<value.count) }
        guard value.count >= 2, value.count <= cap else { return -1 }
        value.copyBytes(to: output, count: value.count)
        return Int32(value.count)
    }
}
