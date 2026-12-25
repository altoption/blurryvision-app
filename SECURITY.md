# Security Policy

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for security vulnerabilities.

Instead, report vulnerabilities privately through [GitHub Security Advisories](https://github.com/altoption/blurryvision-app/security/advisories/new). Include:

- Affected platform(s) and BlurryVision version
- Steps to reproduce or proof of concept
- Potential impact

We aim to acknowledge reports within 72 hours and will coordinate disclosure once a fix is published.

## Credential Hygiene

BlurryVision encrypts your saved Xtream and M3U credentials locally (macOS Keychain / Windows DPAPI on Desktop, Android Keystore on TV) and never transmits them to BlurryVision servers.

If you accidentally paste a playlist URL or Xtream credentials into a public issue:

1. Edit the issue immediately to remove the text.
2. Ask your provider to rotate your password or token (GitHub issue edit history can still retain prior text until redacted by a maintainer).

## Build Integrity

Every official release publishes a `checksums.txt` file containing SHA-256 hashes for all desktop installers and TV APKs. Verify downloads against `checksums.txt` before installing.
