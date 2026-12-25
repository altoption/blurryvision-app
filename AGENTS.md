# BlurryVision Public Distribution Repository (`altoption/blurryvision-app`) — Agent Constitution

This repository is the **public** distribution, marketing site, changelog, and issue tracker for BlurryVision. Application source code lives in a separate private repository.

## Hard Rules

1. **Zero source code or internal details:** Never commit application source code, internal architecture paths, private commit hashes, internal task IDs (`BLURR-*`), or private repository links here.
2. **Zero IPTV credentials or provider domains:** Never commit, paste, or echo real IPTV URLs, provider hostnames, Xtream usernames/passwords, or personal playlist files anywhere in code, docs, screenshots, or issue comments. All screenshots MUST come from BlurryVision's built-in Demo Sandbox.
3. **CI-managed files — do not hand-edit:**
   - `site/data/releases.json`
   - `site/latest.json`
   - `site/firetv/index.html`
   - `site/androidtv/index.html`
   - **Sole emergency exception:** Maintainers may edit `minSupportedVersion` or `revokedVersions` inside `site/latest.json` to remotely retire a faulty preview build immediately.
4. **Keep the site static and dependency-free:** `site/` deploys directly to GitHub Pages with `.nojekyll`. Use plain HTML, CSS, and vanilla JavaScript with zero build step and zero third-party CDNs or trackers.
5. **Clear BYO-playlist stance:** Never imply that BlurryVision provides, bundles, hosts, or recommends TV streams, channels, or media sources.
6. **Issue triage hygiene:** Keep `.github/ISSUE_TEMPLATE/*.yml`, `.github/labels.yml`, and `.github/workflows/issue-triage.yml` aligned. If a reporter accidentally posts credentials, prioritize warning them to redact and rotate their password.
7. **`altoption` Git identity only:** Every commit and automated release update in this repository must be authored and committed as `altoption <72532987+altoption@users.noreply.github.com>`. Verify `git config --local user.email` before committing and never inherit an unrelated global Git identity.
