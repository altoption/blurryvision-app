# BlurryVision

A fast, dark-glass IPTV player built for **macOS, Windows, Amazon Fire TV, and Android TV**.

**[Download Preview & Release Notes](https://altoption.github.io/blurryvision-app/)** · **[Changelog](https://altoption.github.io/blurryvision-app/changelog.html)** · **[Fire TV & Android TV Install Guide](https://altoption.github.io/blurryvision-app/tv-install.html)** · **[Report a Bug](https://github.com/altoption/blurryvision-app/issues/new/choose)**

---

## Bring Your Own Playlist

> **BlurryVision is a media player only.** It does not include, host, sell, or provide any TV channels, movies, series, or IPTV subscriptions. You supply your own legal Xtream Codes or M3U playlist—or try the built-in **Demo Sandbox** with local test fixtures.

## Development Preview Notice

While BlurryVision is in active preview development, public release builds include a **30-day preview window**. You will see a non-intrusive reminder 7 days before expiry, and installing the newest build preserves all of your saved sources, pinned/hidden categories, favorites, reminders, and watch progress.

## Highlights

- **Spotlight Search (`⌘K` / `Ctrl+K`) & Live Preview:** Search 50,000+ channels, movies, series, genres, and categories across multiple sources in under 20ms without losing your place. Arrow through matches for instant metadata and settled EPG/synopsis—streams never auto-play until you hit Play.
- **Zero-Config Category Curation & Portable JSON Profiles:** Auto-detected prefix chips (`US`, `UK`, `EN`, `24/7`), 1-click **Keep only selected** with Undo, Shift-click batch Pin/Hide, and portable JSON profiles shared between Desktop and TV. Favorites and Continue Watching stay visible even when a category is hidden.
- **Built-In Web TV Studio (`http://<tv-ip>:8090`):** Curate hundreds of TV categories from any laptop or phone browser on your Wi-Fi, search your TV library with a real keyboard and click **Play on TV**, or paste Xtream/M3U credentials without typing on a remote. Desktop discovers TVs over mDNS with a 1-click **Manage on TV ↗** shortcut.
- **Desktop (macOS & Windows x64):** Native in-app MKV/MP4 playback with FFmpeg remux fallback, mini-player mode, live Speech/Audio Sync (`-2000ms` to `+2000ms`), scroll position restoration, and casting to Chromecast, Fire TV (BlurryVision Beam), and AirPlay 2.
- **Living Room (Fire TV & Android TV):** Native 10-foot Jetpack Compose TV app (100% GMS-free on Fire OS), bundled FFmpeg audio decoding (`AC3`, `EAC3`, `DTS`), 10-foot Category Picker with Prefix Jump Rail, Focused Title Preview Strip, and 1-click in-app preview updates.

## Screenshots

| Spotlight Search (`⌘K`) | Web TV Studio (`:8090`) |
|---|---|
| ![Desktop Spotlight Search](site/assets/desktop-spotlight-search.jpg) | ![Web Category Manager](site/assets/web-category-manager.jpg) |

| Desktop Category Curation | Web Search & Play on TV |
|---|---|
| ![Desktop Category Curation](site/assets/desktop-category-curation.jpg) | ![Web Search & Play on TV](site/assets/web-search-play.jpg) |

See the full Desktop, Web TV Studio, and Living Room gallery on the **[BlurryVision website](https://altoption.github.io/blurryvision-app/#showcase)**.

## Verify Downloads

Every release in [GitHub Releases](https://github.com/altoption/blurryvision-app/releases) ships with a SHA-256 `checksums.txt` file.

## Need Help or Found a Bug?

Open a structured report in [Issues](https://github.com/altoption/blurryvision-app/issues/new/choose). Please **never paste your IPTV hostname, username, or password** into an issue.
