# Contributing to BlurryVision

Thanks for testing BlurryVision and helping improve the app, website, and install guides.

## Before Filing an Issue

1. **Test on the latest preview build** from [GitHub Releases](https://github.com/altoption/blurryvision-app/releases) or [the download page](https://altoption.github.io/blurryvision-app/).
2. **Never post credentials or playlist URLs.** Strip any `http://`, hostname, username, or password from logs and screenshots before pasting. Our automated triage bot flags suspected credentials, and you should rotate any password posted publicly.
3. **Check if it reproduces on the built-in Demo Sandbox.** Every BlurryVision build includes a local Demo Source (Live TV, Movies, Series, and MKV playback). Knowing whether an issue happens in Demo Mode or only on your provider helps us isolate bugs fast.
4. **Use the structured issue forms** (Desktop Bug, Fire TV / Android TV Bug, Feature Request, or Site & Docs). Blank issues are disabled so every report includes the platform and version needed to triage it.

## Contributing to the Public Site & Docs

Pull requests to improve `site/` (copy, layout, accessibility, Fire TV / Android TV sideload steps) or issue templates are welcome:

- Keep `site/` plain HTML, CSS, and vanilla JavaScript with zero third-party CDNs or tracking scripts.
- Do not edit CI-generated release manifests (`site/data/releases.json`, `site/latest.json`, `site/firetv/index.html`, `site/androidtv/index.html`).
- Keep all screenshots strictly limited to the built-in Demo Sandbox.

## Important Disclaimer

BlurryVision is a media player only. It does not bundle, provide, sell, or endorse any IPTV subscriptions, playlists, channels, or media content. Do not request or share third-party stream sources in issues or pull requests.
