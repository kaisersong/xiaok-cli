/* Denied ASCII substrings in any component, shared with the Git pathspec.
 * Keep the macOS sandbox expressions in shell6.c in sync. */
#ifndef XK_PATHS8_H
#define XK_PATHS8_H
#define XK_DENIED8(X) \
    X("node_modules") X("id_rsa") X("id_ed25519") X("id_dsa") \
    X("id_ecdsa") X("config.json") X("config.yaml") X("config.yml") \
    X("blood-sessions") X("blood-state") X("blood-approvals-v1") X("settings.json") \
    X("auth.json") X("keychain") X("kubeconfig") X("private_key") \
    X("private-key") X("apikey") X("api_key") X("api-key") \
    X("secret") X("token") X("credential") X("passwd") \
    X("password") X("cookie") X("keyring") X(".pem") \
    X(".p12") X(".pfx") X(".key") X(".jks") \
    X(".keystore") X(".kdbx") X(".env")
#endif
