(function () {
  const REPO_URL = "https://github.com/altoption/blurryvision-app";
  const prefersReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const uiPolicy = window.trustedTypes && window.trustedTypes.createPolicy
    ? window.trustedTypes.createPolicy("bv-ui", { createHTML: (s) => s })
    : null;
  function setHtml(el, html) {
    if (!el) return;
    el.innerHTML = uiPolicy ? uiPolicy.createHTML(html) : html;
  }

  let currentAppVersion = "";

  function trackEvent(eventName, params) {
    try {
      const payload = Object.assign({ page_path: window.location.pathname || "/" }, params || {});
      if (currentAppVersion && !payload.app_version) payload.app_version = currentAppVersion;
      Object.keys(payload).forEach((k) => {
        if (payload[k] === undefined || payload[k] === null || payload[k] === "") delete payload[k];
      });
      if (window.zaraz && typeof window.zaraz.track === "function") {
        window.zaraz.track(eventName, payload);
      }
    } catch (_err) {
      // Never disrupt user interaction if analytics is blocked
    }
  }
  window.__bvTrack = trackEvent;

  function detectSection(el) {
    if (!el || !el.closest) return "page";
    if (el.closest("#build-finder-form, #build-finder-output")) return "build_finder";
    if (el.closest("header.nav")) return "header_nav";
    if (el.closest(".cinema-dock")) return "floating_dock";
    if (el.closest(".stone-colophon, footer.subpage-footer")) return "footer";
    if (el.closest("#changelog-list")) return "changelog";
    const sec = el.closest("section[id], article[id]");
    return sec ? sec.id : "page";
  }

  function classifyDownload(el, href) {
    if (!href) return null;
    const id = el.id || "";
    const text = (el.textContent || "").trim();
    const lowHref = href.toLowerCase();
    const lowText = text.toLowerCase();
    let parsed;
    try { parsed = new URL(href, window.location.href); } catch { return null; }
    const fileName = decodeURIComponent((parsed.pathname.split("/").pop() || "").trim());
    const tagMatch = parsed.pathname.match(/\/releases\/download\/([^/]+)\//i);
    const releaseTag = tagMatch ? decodeURIComponent(tagMatch[1]) : (currentAppVersion ? `v${currentAppVersion}` : "");

    if (id === "dl-mac" || /\.dmg($|\?)/i.test(lowHref) || lowText.includes("macos dmg")) {
      return { download_type: "macos_dmg", platform: "macos", file_extension: "dmg", file_name: fileName || "macos.dmg", release_tag: releaseTag };
    }
    if (id === "dl-win-portable" || /portable.*\.exe($|\?)/i.test(lowHref) || lowText.includes("portable")) {
      return { download_type: "windows_portable", platform: "windows", file_extension: "exe", file_name: fileName || "windows-portable.exe", release_tag: releaseTag };
    }
    if (id === "dl-win-setup" || /\.exe($|\?)/i.test(lowHref) || lowText.includes("windows setup")) {
      return { download_type: "windows_setup", platform: "windows", file_extension: "exe", file_name: fileName || "windows-setup.exe", release_tag: releaseTag };
    }
    if (id === "dl-firetv" || /firetv.*\.apk($|\?)/i.test(lowHref) || /\/firetv\/?$/i.test(parsed.pathname) || lowText.includes("fire tv apk")) {
      return { download_type: "firetv_apk", platform: "firetv", file_extension: "apk", file_name: fileName || "firetv-release.apk", release_tag: releaseTag };
    }
    if (id === "dl-androidtv" || /androidtv.*\.apk($|\?)/i.test(lowHref) || /\/androidtv\/?$/i.test(parsed.pathname) || lowText.includes("android tv apk")) {
      return { download_type: "androidtv_apk", platform: "androidtv", file_extension: "apk", file_name: fileName || "androidtv-release.apk", release_tag: releaseTag };
    }
    if (id === "dl-checksums" || /checksums\.txt($|\?)/i.test(lowHref) || lowText.includes("checksum")) {
      return { download_type: "checksums_txt", platform: "all", file_extension: "txt", file_name: fileName || "checksums.txt", release_tag: releaseTag };
    }
    if (/\.apk($|\?)/i.test(lowHref)) {
      return { download_type: "tv_apk", platform: "tv", file_extension: "apk", file_name: fileName, release_tag: releaseTag };
    }
    if (el.getAttribute("data-download-platform")) {
      const p = el.getAttribute("data-download-platform");
      return { download_type: `${p}_release`, platform: p, file_extension: "release", file_name: fileName || "releases", release_tag: releaseTag };
    }
    return null;
  }

  function initGlobalClickTracking() {
    document.addEventListener("click", (e) => {
      const target = e.target && e.target.closest ? e.target.closest("a, button") : null;
      if (!target) return;
      if (target.matches(".hero-surface-card, #focusChips .f-chip, #inspJumpBtn, #inspCloseBtn, .dev-tab, .sub-tab, [data-win-ch], [data-fire-card], [data-tv-sync], [data-tv-zap], #captureFilterChips .f-chip, .beat-item, [data-copy-short], #build-finder-form button[type='submit']")) {
        return;
      }

      const section = target.getAttribute("data-ui-section") || detectSection(target);
      const text = (target.textContent || "").replace(/\s+/g, " ").trim().slice(0, 100);

      if (target.tagName === "A") {
        const href = target.getAttribute("href") || "";
        const fullUrl = target.href || href;
        const dl = classifyDownload(target, fullUrl);
        if (dl) {
          trackEvent("file_download", {
            download_type: dl.download_type,
            platform: dl.platform,
            file_extension: dl.file_extension,
            file_name: dl.file_name,
            release_tag: dl.release_tag,
            ui_section: section,
            link_url: fullUrl,
            link_text: text,
            download_count: 1,
            value: 1,
          });
          return;
        }

        let isExternal = false;
        let domain = window.location.hostname;
        try {
          const u = new URL(fullUrl, window.location.href);
          domain = u.hostname;
          isExternal = u.origin !== window.location.origin;
        } catch (_e) {}

        if (isExternal) {
          trackEvent("outbound_click", {
            link_domain: domain,
            link_url: fullUrl,
            link_text: text,
            ui_section: section,
            value: 1,
          });
        } else if (target.matches(".hero-btn, .c-dock-cta, .stone-btn")) {
          trackEvent("cta_click", {
            cta_label: text,
            link_url: href,
            ui_section: section,
            value: 1,
          });
        } else {
          trackEvent("nav_click", {
            link_url: href,
            link_text: text,
            ui_section: section,
            value: 1,
          });
        }
        return;
      }

      trackEvent("ui_click", {
        element_id: target.id || "",
        link_text: text,
        ui_section: section,
        value: 1,
      });
    }, { capture: true });
  }

  function formatDate(iso) {
    if (!iso) return null;
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return null;
    return d.toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderMarkdownLite(md) {
    const lines = String(md || "").split(/\r?\n/);
    const out = [];
    let inList = false;

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) {
        if (inList) {
          out.push("</ul>");
          inList = false;
        }
        continue;
      }
      if (line.startsWith("### ")) {
        if (inList) { out.push("</ul>"); inList = false; }
        out.push(`<h4>${escapeHtml(line.slice(4))}</h4>`);
      } else if (line.startsWith("## ")) {
        if (inList) { out.push("</ul>"); inList = false; }
        out.push(`<h3>${escapeHtml(line.slice(3))}</h3>`);
      } else if (line.startsWith("- ") || line.startsWith("* ")) {
        if (!inList) { out.push("<ul>"); inList = true; }
        const item = escapeHtml(line.slice(2))
          .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
          .replace(/`([^`]+)`/g, "<code>$1</code>");
        out.push(`<li>${item}</li>`);
      } else {
        if (inList) { out.push("</ul>"); inList = false; }
        out.push(`<p>${escapeHtml(line)}</p>`);
      }
    }
    if (inList) out.push("</ul>");
    return out.join("");
  }

  function bindButton(el, url, readyLabel, emptyLabel) {
    if (!el) return;
    if (url) {
      el.href = url;
      el.textContent = readyLabel;
      el.classList.remove("btn-disabled");
      el.removeAttribute("aria-disabled");
    } else {
      el.href = `${REPO_URL}/releases`;
      el.textContent = emptyLabel;
      el.classList.add("btn-disabled");
      el.setAttribute("aria-disabled", "true");
    }
  }

  // =========================================================================
  // 1. LIVE RELEASE MANIFEST HYDRATION (latest.json + releases.json)
  // =========================================================================
  async function hydrateLanding() {
    const versionBadge = document.getElementById("latest-version-pill");
    const expiryPill = document.getElementById("expiry-window-pill");
    const heroKicker = document.getElementById("heroReleaseKicker");
    const dockCta = document.getElementById("dockCtaBtn");
    const checksumLink = document.getElementById("dl-checksums");
    if (!versionBadge) return;

    try {
      const resp = await fetch("./latest.json", { cache: "no-cache" });
      if (!resp.ok) throw new Error("manifest fetch failed");
      const manifest = await resp.json();

      if (manifest.version) {
        currentAppVersion = manifest.version;
        const released = formatDate(manifest.releasedAt);
        const expires = formatDate(manifest.expiresAt);
        versionBadge.textContent = `DEVELOPMENT PREVIEW · V${manifest.version.toUpperCase()}`;
        if (expiryPill && expires) {
          expiryPill.textContent = `30-DAY PREVIEW · ${released ? `${released.toUpperCase()} → ` : ""}${expires.toUpperCase()}`;
        }
        if (heroKicker) {
          heroKicker.textContent = `IPTV PLAYER · PREVIEW V${manifest.version.toUpperCase()}`;
        }
        if (dockCta) {
          dockCta.textContent = `Get v${manifest.version}`;
        }
        if (checksumLink) {
          checksumLink.href = `${REPO_URL}/releases/download/v${encodeURIComponent(manifest.version)}/checksums.txt`;
        }
      }

      const a = manifest.assets || {};
      bindButton(document.getElementById("dl-mac"), a.macArm64, "Download .dmg", "macOS DMG — Soon");
      bindButton(document.getElementById("dl-win-setup"), a.winX64Setup, "Installer (.exe)", "Windows Setup — Soon");
      bindButton(document.getElementById("dl-win-portable"), a.winX64Portable, "Portable (.exe)", "Portable — Soon");
      bindButton(document.getElementById("dl-firetv"), a.fireTvApk, "Fire TV APK", "Fire TV APK — Soon");
      bindButton(document.getElementById("dl-androidtv"), a.androidTvApk, "Android TV APK", "Android TV APK — Soon");
    } catch {
      versionBadge.textContent = "PREVIEW CHANNEL · SEE GITHUB RELEASES";
    }
  }

  async function hydrateChangelog() {
    const container = document.getElementById("changelog-list");
    if (!container) return;

    try {
      const resp = await fetch("./data/releases.json", { cache: "no-cache" });
      if (!resp.ok) throw new Error("releases fetch failed");
      const data = await resp.json();
      const releases = Array.isArray(data.releases) ? data.releases : [];

      if (releases.length === 0) {
        setHtml(container, `<article class="editorial-card"><h2>First Preview Release Pending</h2><p>Release notes, platform installers, and SHA-256 checksums appear here automatically as each preview tag publishes.</p></article>`);
        return;
      }

      setHtml(container, releases
        .map((rel) => {
          const released = formatDate(rel.releasedAt) || "";
          const expires = formatDate(rel.expiresAt);
          const tag = rel.tag || `v${rel.version}`;
          const assets = rel.assets || {};
          const chips = [
            assets.macArm64 && `<a class="asset-chip" href="${escapeHtml(assets.macArm64)}">macOS DMG</a>`,
            assets.winX64Setup && `<a class="asset-chip" href="${escapeHtml(assets.winX64Setup)}">Windows Setup</a>`,
            assets.winX64Portable && `<a class="asset-chip" href="${escapeHtml(assets.winX64Portable)}">Windows Portable</a>`,
            assets.fireTvApk && `<a class="asset-chip" href="${escapeHtml(assets.fireTvApk)}">Fire TV APK</a>`,
            assets.androidTvApk && `<a class="asset-chip" href="${escapeHtml(assets.androidTvApk)}">Android TV APK</a>`,
            `<a class="asset-chip" href="${REPO_URL}/releases/download/${encodeURIComponent(tag)}/checksums.txt">SHA-256 Checksums</a>`,
          ].filter(Boolean).join("");

          return `
            <article class="editorial-card" id="${escapeHtml(tag)}">
              <div class="release-entry-head">
                <h2>${escapeHtml(tag)} <span class="release-badge">${rel.prerelease ? "Preview" : "Release"}</span></h2>
                <span class="mono" style="color:var(--cream-muted)">
                  ${released ? `Released ${escapeHtml(released)}` : ""}${expires ? ` · Valid through ${escapeHtml(expires)}` : ""}
                </span>
              </div>
              <div class="release-notes">${renderMarkdownLite(rel.notes)}</div>
              <div class="asset-chips">${chips}</div>
            </article>
          `;
        })
        .join(""));
    } catch {
      setHtml(container, `<p class="mono" style="color:var(--cream-muted)">Unable to load changelog. View <a href="${REPO_URL}/releases" style="color:var(--ice)">GitHub Releases</a>.</p>`);
    }
  }

  // =========================================================================
  // 2. CINEMA LIGHTBOX (works on captures gallery & hardware live captures)
  // =========================================================================
  let openLightbox = () => {};

  function initLightbox() {
    const lightbox = document.getElementById("lightbox");
    if (!lightbox) return;
    const img = document.getElementById("lightbox-img");
    const cap = document.getElementById("lightbox-caption");

    openLightbox = (src, alt, caption, section = "captures") => {
      if (!img) return;
      img.src = src;
      img.alt = alt || "";
      if (cap) cap.textContent = caption || alt || "";
      lightbox.classList.add("open");
      const imageName = String(src || "").split("/").pop() || "";
      trackEvent("screenshot_interact", {
        interaction_type: "lightbox_open",
        image_name: imageName,
        caption: String(caption || alt || "").slice(0, 120),
        ui_section: section,
        value: 1,
      });
    };

    document.querySelectorAll(".shot-card").forEach((card) => {
      card.addEventListener("click", () => {
        const cardImg = card.querySelector("img");
        const strong = card.querySelector("figcaption strong");
        const p = card.querySelector("figcaption p");
        if (!cardImg) return;
        const caption = [strong && strong.textContent, p && p.textContent].filter(Boolean).join(" — ");
        openLightbox(cardImg.getAttribute("data-full-src") || cardImg.currentSrc || cardImg.src, cardImg.alt, caption);
      });
    });

    lightbox.addEventListener("click", () => lightbox.classList.remove("open"));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") lightbox.classList.remove("open");
    });
  }

  // =========================================================================
  // 3. CAPTURES FILTER CHIPS
  // =========================================================================
  function initCapturesFilter() {
    const chips = document.querySelectorAll("#captureFilterChips [data-cap-filter]");
    const cards = document.querySelectorAll("#capturesGrid .shot-card");
    if (!chips.length) return;

    chips.forEach((chip) => {
      chip.addEventListener("click", () => {
        const filter = chip.getAttribute("data-cap-filter");
        chips.forEach((c) => {
          const isMatch = c === chip;
          c.classList.toggle("active", isMatch);
          c.setAttribute("aria-selected", isMatch ? "true" : "false");
        });
        cards.forEach((card) => {
          card.hidden = filter !== "all" && card.getAttribute("data-cap-group") !== filter;
        });
        trackEvent("screenshot_interact", {
          interaction_type: "filter",
          filter_group: filter || "all",
          ui_section: "captures",
          value: 1,
        });
      });
    });
  }

  // =========================================================================
  // 4. INTERACTIVE HERO SURFACES, 5-SURFACE HARDWARE SHOWCASE & 4 BEATS
  // =========================================================================
  function initSpatialCinema() {
    const heroCardsGrid = document.getElementById("heroCardsGrid");
    if (!heroCardsGrid) return;

    const planesData = [
      { id: 0, code: "01 · FIRE TV OLED", tag: "100% GMS-FREE", title: "10-Foot Living Room Home", desc: "Compose TV rail, Prefix Category Picker, bundled AC3/EAC3/DTS surround decoding, and 1-click preview updates.", device: "firetv", sub: 0 },
      { id: 1, code: "02 · WINDOWS DESK", tag: "LIVE EPG + MKV", title: "Live TV & EPG Split", desc: "Automatic M3U & Xtream XMLTV guides, conditional refreshes, 1-click reminders, bundled FFmpeg live MKV remux, and Chromecast / Fire TV Beam casting.", device: "win", sub: 0 },
      { id: 2, code: "03 · ANDROID TV", tag: "±2000MS / 50MS", title: "Couch Audio Sync HUD", desc: "Nudge speech timing live from -2000ms to +2000ms in 50ms steps inside 10-foot playback—saved automatically per source.", device: "androidtv", sub: 0 },
      { id: 3, code: "04 · MACOS DESK", tag: "AIRPLAY 2 HELPER", title: "MacBook + AirPlay 2", desc: "Signed Apple Silicon app with native Swift AirPlay 2 route picker, Keychain vault, inline & mini-player modes.", device: "mac", sub: 3 },
      { id: 4, code: "05 · 320K SQLITE ENGINE", tag: "6.6S SYNC · ~25MS ⌘K", title: "320k-Channel Speed & Search", desc: "Streaming 320,000-channel M3U import in 6.6s (61% less RAM), <1ms category switch, 14ms Source Home, and ~25ms FTS5 Spotlight Search.", device: "mac", sub: 0 },
      { id: 5, code: "06 · TV MANAGER :8090", tag: "LAN COMPANION", title: "TV Content Manager", desc: "Manage your TV's playlists and categories from any phone or laptop browser—hide noisy prefixes, search with a real keyboard, and launch playback on the TV.", device: "web", sub: 0 },
    ];

    const focalReadout = document.getElementById("focalReadout");
    const focusChips = document.querySelectorAll("#focusChips .f-chip");
    const heroInspector = document.getElementById("heroInspector");
    const inspKicker = document.getElementById("inspKicker");
    const inspTitle = document.getElementById("inspTitle");
    const inspDesc = document.getElementById("inspDesc");
    const inspJumpBtn = document.getElementById("inspJumpBtn");
    const inspCloseBtn = document.getElementById("inspCloseBtn");

    let selectedId = -1;

    const cardEls = Array.from(heroCardsGrid.querySelectorAll(".hero-surface-card"));
    cardEls.forEach((btn, idx) => {
      const cardId = Number(btn.getAttribute("data-hero-card") ?? idx);
      btn.addEventListener("click", () => {
        const nextId = selectedId === cardId ? -1 : cardId;
        selectHeroSurface(nextId);
        const item = planesData[cardId];
        if (item) {
          trackEvent("hero_surface_select", {
            card_code: item.code,
            card_title: item.title,
            surface: item.device,
            trigger_source: nextId === -1 ? "hero_card_deselect" : "hero_card",
            ui_section: "overview",
            value: 1,
          });
        }
      });
    });

    function selectHeroSurface(id) {
      selectedId = id;
      const hasSel = id !== -1;
      heroCardsGrid.classList.toggle("has-selection", hasSel);
      cardEls.forEach((el, idx) => {
        const active = idx === id;
        el.classList.toggle("is-selected", active);
        el.setAttribute("aria-pressed", active ? "true" : "false");
      });
      focusChips.forEach((c) => {
        const active = Number(c.dataset.plane) === id;
        c.classList.toggle("active", active);
        c.setAttribute("aria-selected", active ? "true" : "false");
      });
      if (hasSel) {
        const item = planesData[id];
        if (inspKicker) inspKicker.textContent = `${item.code} · ${item.tag}`;
        if (inspTitle) inspTitle.textContent = item.title;
        if (inspDesc) inspDesc.textContent = item.desc;
        if (heroInspector) heroInspector.hidden = false;
        if (focalReadout) focalReadout.textContent = `SELECTED: ${item.code}`;
      } else {
        if (heroInspector) heroInspector.hidden = true;
        if (focalReadout) focalReadout.textContent = "CLICK ANY CARD OR TAB TO INSPECT";
      }
    }

    focusChips.forEach((chip) => {
      chip.addEventListener("click", () => {
        const id = Number(chip.dataset.plane);
        selectHeroSurface(id);
        const item = planesData[id];
        trackEvent("hero_surface_select", {
          card_code: item ? item.code : "ALL",
          card_title: item ? item.title : "ALL SURFACES",
          surface: item ? item.device : "all",
          trigger_source: "hero_tab",
          ui_section: "overview",
          value: 1,
        });
      });
    });

    if (inspCloseBtn) {
      inspCloseBtn.addEventListener("click", () => selectHeroSurface(-1));
    }

    if (inspJumpBtn) {
      inspJumpBtn.addEventListener("click", () => {
        if (selectedId === -1) return;
        const item = planesData[selectedId];
        selectSurface(item.device, item.sub, true);
        trackEvent("hero_surface_select", {
          card_code: item.code,
          card_title: item.title,
          surface: item.device,
          trigger_source: "hero_inspector_jump",
          ui_section: "overview",
          value: 1,
        });
      });
    }

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && selectedId !== -1) selectHeroSurface(-1);
    });

    // =======================================================================
    // 5-SURFACE INTERACTIVE HARDWARE SHOWCASE
    // =======================================================================
    const deviceGallery = document.getElementById("devices");
    const hardwareMount = document.getElementById("hardwareMount");
    const subscreenTabs = document.getElementById("subscreenTabs");
    const deviceTelemetry = document.getElementById("deviceTelemetry");
    const deviceCaption = document.getElementById("deviceCaption");
    const deviceActionHint = document.getElementById("deviceActionHint");

    const demoPosters = [
      { title: "Blade Runner: Demo Cut", meta: "1982 · Sci-Fi", rating: "9.6", bg: "linear-gradient(145deg,#6666F4,#343072)" },
      { title: "Solaris Drift (2025)", meta: "2025 · Sci-Fi", rating: "8.8", bg: "linear-gradient(145deg,#1285C8,#0C4A75)" },
      { title: "Neon District (2023)", meta: "2023 · Thriller", rating: "8.2", bg: "linear-gradient(145deg,#D14568,#541F3B)" },
      { title: "Orbital Zero (2024)", meta: "2024 · Adventure", rating: "9.0", bg: "linear-gradient(145deg,#6F4CE0,#30276D)" },
      { title: "Glass Meridian", meta: "2022 · Doc", rating: "8.6", bg: "linear-gradient(145deg,#129682,#104954)" },
    ];

    const epgChannels = [
      { name: "World News 24/7", now: "Global Evening Report", next: "Markets Tonight", prog: 52, codec: "HLS 4K · 60FPS" },
      { name: "Sports Arena HD", now: "Championship Matchday Live", next: "Post-Match Analysis", prog: 74, codec: "HLS 1080P60" },
      { name: "Sci-Fi Channel HD", now: "Deep Space Marathon", next: "Cyberpunk Anthology", prog: 34, codec: "HEVC + AC3 5.1" },
      { name: "Nature 4K Showcase", now: "Arctic Horizons", next: "Ocean Trenches", prog: 86, codec: "4K HDR10" },
      { name: "Motorsport Trackside", now: "Qualifying Lap Sessions", next: "Paddock Live", prog: 61, codec: "60FPS · 1-CONN" },
    ];

    let activeDevice = "mac";
    let activeSub = 0;
    let fireFocusIdx = 0;
    let winEpgIdx = 0;
    let couchSyncMs = -150;
    let couchChIdx = 0;

    const deviceConfig = {
      mac: {
        glow: "rgba(142, 216, 234, 0.14)",
        telemetry: "MACOS APPLE SILICON · SPOTLIGHT ⌘K · NATIVE SWIFT AIRPLAY 2 · KEYCHAIN",
        caption: "The Desk (macOS): Signed Apple Silicon app with ⌘K Spotlight Search, local prefix curation & JSON profiles, native AirPlay 2 route picker, and inline + mini-player modes.",
        hint: "SWITCH TABS TO INSPECT SPOTLIGHT ⌘K & CATEGORY CURATION",
        subs: ["Spotlight Search (⌘K)", "Category Curation", "Home Dashboard", "Inline Player + AirPlay 2"],
      },
      win: {
        glow: "rgba(124, 92, 255, 0.16)",
        telemetry: "WINDOWS 10/11 X64 · BUNDLED FFMPEG MKV REMUX · DPAPI VAULT",
        caption: "The Desk (Windows): Fast Live TV & EPG split view, Ctrl+K Spotlight Search across multiple sources, automatic FFmpeg MKV/AC3 remux fallback, and Chromecast / Fire TV Beam casting.",
        hint: "CLICK CHANNELS IN EPG OR INSPECT SPOTLIGHT CTRL+K",
        subs: ["Live TV & EPG Split", "Spotlight Search (Ctrl+K)", "FFmpeg MKV + Cast Beam"],
      },
      web: {
        glow: "rgba(16, 185, 129, 0.16)",
        telemetry: "TV LAN COMPANION (:8090) · CONTENT MANAGER ONLY (VIDEO PLAYS ON TV)",
        caption: "TV Content Manager (:8090): A local Wi-Fi companion served by your Fire TV or Android TV—add playlists, bulk-hide noisy prefixes, import Desktop JSON profiles, or search and launch playback on your TV (not a web video player).",
        hint: "CLICK SCREEN TO ZOOM · SWITCH BETWEEN CATEGORY MANAGER & REMOTE SEARCH",
        subs: ["Manage Categories (:8090)", "Search & Launch on TV"],
      },
      firetv: {
        glow: "rgba(233, 168, 76, 0.16)",
        telemetry: "AMAZON FIRE TV · 100% GMS-FREE · BUNDLED AC3/EAC3/DTS · :8090 TV MANAGER",
        caption: "The Living Room (Fire TV): Native 10-foot Jetpack Compose TV with Prefix Category Picker—click posters to move the D-pad focus ring, or inspect QR Phone Pairing.",
        hint: "CLICK POSTERS TO MOVE FOCUS RING · TRY QR PAIRING",
        subs: ["10-Foot TV Home", "QR Phone Pairing & :8090"],
      },
      androidtv: {
        glow: "rgba(142, 216, 234, 0.18)",
        telemetry: "ANDROID TV & GOOGLE TV · ARMV7 + ARM64 · LIVE AUDIO SYNC OSD",
        caption: "The Couch (Android TV / Shield / Bravia): Full-bleed cinema playback with live 50ms Speech/Audio Sync calibration and single-connection-safe channel zapping.",
        hint: "TEST -50MS / LOCK 0MS RIGHT INSIDE THE TV SCREEN",
        subs: ["In-Player Audio Sync OSD", "Fast Channel Zap"],
      },
    };

    function sidebarHtml(activeLabel) {
      const items = ["Home", "All Channels", "Favorites", "Recently Played", "Sources", "Reminders"];
      return `
        <aside class="bv-sidebar">
          <div>
            <div class="bv-logo-row"><img class="bv-logo-img" src="./assets/icon-64.webp" alt="BlurryVision" width="22" height="22" decoding="async" /><span>BlurryVision</span></div>
            <div class="bv-nav-list">
              ${items.map((n) => `<div class="bv-nav-item ${n === activeLabel ? "active" : ""}"><span>${n}</span>${n === "Reminders" ? '<span style="font-size:9px;background:#E9A84C;color:#111;padding:1px 5px;border-radius:999px;font-weight:700">1</span>' : ""}</div>`).join("")}
            </div>
          </div>
          <div class="bv-source-box">
            <div style="display:flex;justify-content:space-between;color:#E5E8F5"><span>● BlurryVision Demo</span><span>100%</span></div>
            <div class="bv-source-bar"><i></i></div>
            <div>⌘K Spotlight · ⌘F Filter</div>
          </div>
        </aside>
      `;
    }

    function renderMac() {
      if (activeSub === 0 || activeSub === 1 || activeSub === 2) {
        const map = [
          { base: "desktop-spotlight-search", alt: "BlurryVision macOS Spotlight Search (⌘K)" },
          { base: "desktop-category-curation", alt: "BlurryVision macOS Category Curation & Prefix Chips" },
          { base: "desktop-home", alt: "BlurryVision macOS Home Dashboard" },
        ];
        const entry = map[activeSub];
        const src = `./assets/${entry.base}.jpg`;
        const webpFull = `./assets/${entry.base}.webp`;
        const webpSrcset = `./assets/${entry.base}-680w.webp 680w, ./assets/${entry.base}-960w.webp 960w, ${webpFull} 1600w`;
        return `
          <div class="hw-macbook">
            <div class="mac-lid">
              <div class="mac-notch"></div>
              <div class="hw-frame-bar">
                <div class="mac-dots"><span class="r"></span><span class="y"></span><span class="g"></span></div>
                <span class="hw-frame-brand"><img class="bv-logo-img" src="./assets/icon-64.webp" alt="" width="16" height="16" style="width:16px;height:16px;border-radius:4px" decoding="async" />BlurryVision — macOS</span>
                <span class="mono" style="font-size:9px;color:var(--ice)">APPLE SILICON</span>
              </div>
              <picture>
                <source srcset="${webpSrcset}" sizes="(max-width: 760px) calc(100vw - 48px), min(920px, 86vw)" type="image/webp" />
                <img class="hw-capture-img" src="${src}" alt="${entry.alt}" width="1600" height="1000" loading="lazy" decoding="async" data-zoom-src="${webpFull}" data-zoom-cap="${entry.alt}" />
              </picture>
            </div>
            <div class="mac-base"></div>
          </div>
        `;
      }

      const mainBody = `
          <div style="display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,0.8fr);gap:14px;flex:1;align-items:stretch">
            <div style="background:radial-gradient(circle at 60% 35%,rgba(142,216,234,.22),#090A10 72%);border:1px solid var(--bv-border);border-radius:10px;padding:14px;display:flex;flex-direction:column;justify-content:space-between">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <div>
                  <div style="font-weight:700;font-size:14px">Blade Runner: Demo Cut (1982)</div>
                  <div style="font-size:10.5px;color:#8F98B2">MKV · HEVC 4K · AC3 5.1 · Live Remux Active</div>
                </div>
                <span class="mono" style="color:var(--ice);font-size:9px">1-CONN SAFE</span>
              </div>
              <div style="display:flex;align-items:center;justify-content:center;gap:14px;padding:24px 0">
                <span style="padding:5px 10px;border-radius:999px;background:rgba(255,255,255,.08);font-size:10px">-10s</span>
                <span style="width:40px;height:40px;border-radius:50%;background:var(--amber);color:#111;display:grid;place-items:center;font-weight:800">❚❚</span>
                <span style="padding:5px 10px;border-radius:999px;background:rgba(255,255,255,.08);font-size:10px">+10s</span>
              </div>
              <div>
                <div style="height:4px;background:rgba(255,255,255,.15);border-radius:2px;overflow:hidden"><div style="width:38%;height:100%;background:var(--amber)"></div></div>
                <div style="display:flex;justify-content:space-between;margin-top:6px;font-size:10px;color:#9AA3BA" class="tabular"><span>00:44:12</span><span>AIRPLAY 2 READY · 0MS SYNC</span><span>01:57:00</span></div>
              </div>
            </div>
            <div class="float-popover">
              <div class="mono" style="font-size:10px;color:var(--amber)">NATIVE SWIFT AIRPLAY 2</div>
              <div style="font-size:11px;color:#9AA3BA;line-height:1.4">Local playback aborts automatically before handing stream to TV.</div>
              <div class="pop-row selected"><span>Living Room Apple TV 4K</span><span>● Connected</span></div>
              <div class="pop-row"><span>Studio HomePod Stereo</span><span>Ready</span></div>
              <div class="pop-row"><span>Bedroom Fire TV Beam</span><span>LAN :8090</span></div>
            </div>
          </div>
        `;

      return `
        <div class="hw-macbook">
          <div class="mac-lid">
            <div class="mac-notch"></div>
            <div class="bv-app">
              <div class="bv-titlebar">
                <div class="mac-dots"><span class="r"></span><span class="y"></span><span class="g"></span></div>
                <span>BlurryVision — macOS Apple Silicon</span>
                <span class="mono" style="font-size:9px;color:var(--ice)">KEYCHAIN</span>
              </div>
              <div class="bv-shell">
                ${sidebarHtml("All Channels")}
                <div class="bv-main">${mainBody}</div>
              </div>
            </div>
          </div>
          <div class="mac-base"></div>
        </div>
      `;
    }

    function renderWindows() {
      if (activeSub === 1) {
        return `
          <div class="hw-windows">
            <div class="win-bezel">
              <div class="hw-frame-bar">
                <span class="hw-frame-brand"><img class="bv-logo-img" src="./assets/icon-64.webp" alt="" width="16" height="16" style="width:16px;height:16px;border-radius:4px" decoding="async" />BlurryVision · Windows 11 x64</span>
                <div class="win-ctrls"><span>—</span><span>□</span><span>×</span></div>
              </div>
              <picture>
                <source srcset="./assets/desktop-spotlight-search-680w.webp 680w, ./assets/desktop-spotlight-search-960w.webp 960w, ./assets/desktop-spotlight-search.webp 1600w" sizes="(max-width: 760px) calc(100vw - 48px), min(980px, 88vw)" type="image/webp" />
                <img class="hw-capture-img" src="./assets/desktop-spotlight-search.jpg" alt="BlurryVision Windows Spotlight Search (Ctrl+K)" width="1600" height="1000" loading="lazy" decoding="async" data-zoom-src="./assets/desktop-spotlight-search.webp" data-zoom-cap="Spotlight Search (Ctrl+K) — Multi-source FTS5 with live metadata preview" />
              </picture>
            </div>
            <div class="win-stand-neck"></div>
            <div class="win-stand-foot"></div>
          </div>
        `;
      }

      const ch = epgChannels[winEpgIdx];
      const body = activeSub === 0
        ? `
          <div style="display:flex;justify-content:space-between;align-items:center">
            <span style="font-size:16px;font-weight:700">Live TV</span>
            <span class="mono" style="font-size:9.5px;color:#8F98B2;border:1px solid var(--bv-border);padding:4px 10px;border-radius:6px">Search 320,000+ titles (Ctrl+K)</span>
          </div>
          <div class="bv-epg-grid">
            <div class="epg-list">
              ${epgChannels.map((c, idx) => `
                <button type="button" class="epg-row ${idx === winEpgIdx ? "active" : ""}" data-win-ch="${idx}">
                  <div>
                    <div style="font-weight:600;color:#F3F5FC">${c.name}</div>
                    <div style="font-size:10.5px;color:#8E97B0">${c.now} · Next: ${c.next}</div>
                  </div>
                  <span class="mono" style="font-size:9px;color:${idx === winEpgIdx ? "#8ED8EA" : "#64708C"}">${c.codec}</span>
                </button>
              `).join("")}
            </div>
            <div class="epg-preview">
              <div class="epg-live-box">
                <span class="live-pill">LIVE</span>
                <div>
                  <div style="font-weight:700;font-size:14px">${ch.name}</div>
                  <div style="font-size:10px;color:#C4CCE3">DEMO SANDBOX STREAM</div>
                </div>
              </div>
              <div>
                <div class="mono" style="font-size:9px;color:#8E97B0">NOW PLAYING</div>
                <div style="font-weight:600;margin-top:3px">${ch.now}</div>
                <div style="height:4px;background:rgba(255,255,255,.12);border-radius:2px;margin:8px 0"><div style="width:${ch.prog}%;height:100%;background:#7C5CFF;border-radius:2px"></div></div>
                <div style="font-size:10.5px;color:#8E97B0">Up Next: ${ch.next}</div>
              </div>
              <div style="display:flex;gap:8px">
                <span style="flex:1;text-align:center;padding:8px;border-radius:7px;background:#7C5CFF;color:#fff;font-weight:600">▶ Play Now</span>
                <span style="padding:8px 10px;border-radius:7px;border:1px solid var(--bv-border);color:#CFD5E6">Remind</span>
              </div>
            </div>
          </div>
        `
        : `
          <div style="display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,0.85fr);gap:14px;flex:1">
            <div style="border:1px solid var(--bv-border);border-radius:10px;background:#0C0D14;padding:14px;display:flex;flex-direction:column;justify-content:space-between">
              <div>
                <span class="mono" style="font-size:9px;color:var(--amber)">LOCAL RELAY 127.0.0.1 · FFMPEG LIVE REMUX</span>
                <div style="font-size:16px;font-weight:700;margin-top:6px">Solaris Drift (2025) — MKV AC3 5.1</div>
                <p style="font-size:11.5px;color:#8E97B0;margin-top:6px;line-height:1.45">Container remuxes cleanly in-app without re-encoding video or opening duplicate upstream connections.</p>
              </div>
              <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:14px">
                <div style="background:#151724;padding:9px;border-radius:6px"><div class="mono" style="font-size:9px;color:#8E97B0">VIDEO</div><div style="font-weight:700;margin-top:3px">HEVC Copy</div></div>
                <div style="background:#151724;padding:9px;border-radius:6px"><div class="mono" style="font-size:9px;color:#8E97B0">AUDIO</div><div style="font-weight:700;margin-top:3px">AAC / AC3</div></div>
                <div style="background:#151724;padding:9px;border-radius:6px"><div class="mono" style="font-size:9px;color:#8E97B0">VAULT</div><div style="font-weight:700;margin-top:3px;color:var(--ice)">Win DPAPI</div></div>
              </div>
            </div>
            <div class="float-popover">
              <div class="mono" style="font-size:10px;color:var(--ice)">LAN CAST &amp; MANAGE ON TV</div>
              <div class="pop-row selected"><span>Fire TV Stick 4K Max</span><span>● Beam LAN</span></div>
              <div class="pop-row"><span>Living Room Chromecast</span><span>Cast v2</span></div>
              <div class="pop-row"><span>Sony Bravia Google TV</span><span>:8090 Manager ↗</span></div>
              <div style="font-size:10px;color:#8E97B0;margin-top:4px">Desktop stream stops cleanly before TV playback starts.</div>
            </div>
          </div>
        `;

      return `
        <div class="hw-windows">
          <div class="win-bezel">
            <div class="bv-app">
              <div class="bv-titlebar">
                <span>BlurryVision · Windows 11 x64</span>
                <div class="win-ctrls"><span>—</span><span>□</span><span>×</span></div>
              </div>
              <div class="bv-shell">
                ${sidebarHtml("All Channels")}
                <div class="bv-main">${body}</div>
              </div>
            </div>
          </div>
          <div class="win-stand-neck"></div>
          <div class="win-stand-foot"></div>
        </div>
      `;
    }

    function renderWebStudio() {
      const isCat = activeSub === 0;
      const url = isCat ? "http://192.168.1.42:8090/#categories" : "http://192.168.1.42:8090/#search";
      const base = isCat ? "web-category-manager" : "web-search-play";
      const src = `./assets/${base}.jpg`;
      const webpFull = `./assets/${base}.webp`;
      const webpSrcset = `./assets/${base}-680w.webp 680w, ./assets/${base}-960w.webp 960w, ${webpFull} 1600w`;
      const cap = isCat
        ? "TV Content Manager (:8090) — Organize your TV's categories with the prefix sidebar, Keep Only Selected Prefixes with Undo, Shift-click batch Pin/Hide, and JSON profiles"
        : "TV Content Manager (:8090) — Search 320,000+ titles from your laptop or phone keyboard and click Play on TV (video plays natively on the TV)";

      return `
        <div class="hw-browser">
          <div class="browser-chrome">
            <div class="mac-dots"><span class="r"></span><span class="y"></span><span class="g"></span></div>
            <div class="browser-url-bar">${url}</div>
            <span class="mono" style="font-size:9.5px;color:#10B981">TV COMPANION · NOT A WEB PLAYER</span>
          </div>
          <picture>
            <source srcset="${webpSrcset}" sizes="(max-width: 760px) calc(100vw - 48px), min(960px, 86vw)" type="image/webp" />
            <img class="hw-capture-img" src="${src}" alt="${cap}" width="1600" height="1000" loading="lazy" decoding="async" data-zoom-src="${webpFull}" data-zoom-cap="${cap}" />
          </picture>
        </div>
      `;
    }

    function renderFireTv() {
      const focused = demoPosters[fireFocusIdx];
      const screenBody = activeSub === 0
        ? `
          <div class="bv-shell" style="min-height:410px">
            <aside class="bv-sidebar" style="background:#10111E">
              <div>
                <div class="bv-logo-row"><img class="bv-logo-img" src="./assets/icon-64.webp" alt="BlurryVision" width="22" height="22" decoding="async" /><div><div>BlurryVision</div><div style="font-size:9px;color:#A5B4FC;font-weight:500">Fire TV · GMS-Free</div></div></div>
                <div class="bv-nav-list">
                  <div class="bv-nav-item active"><span>Home</span></div>
                  <div class="bv-nav-item"><span>Live TV</span></div>
                  <div class="bv-nav-item"><span>Movies</span></div>
                  <div class="bv-nav-item"><span>Series</span></div>
                  <div class="bv-nav-item"><span>Search</span></div>
                  <div class="bv-nav-item"><span>Sources</span></div>
                  <div class="bv-nav-item"><span>Settings</span></div>
                </div>
              </div>
              <div class="bv-source-box">
                <div style="color:#22C55E">● :8090 TV Manager Active</div>
                <div style="margin-top:4px">ARMv7 + ARM64 FFmpeg</div>
              </div>
            </aside>
            <div class="bv-main" style="background:#0A0A12">
              <div style="border-radius:12px;padding:18px;background:${focused.bg};border:1px solid rgba(255,255,255,.16);display:flex;justify-content:space-between;align-items:flex-end;gap:14px;min-height:132px">
                <div>
                  <span class="mono" style="font-size:9px;background:rgba(10,10,18,.65);padding:3px 8px;border-radius:4px">10-FOOT FOCUS · AC3/EAC3/DTS SURROUND</span>
                  <div style="font-size:22px;font-weight:700;letter-spacing:-0.02em;margin-top:8px">${focused.title}</div>
                  <div style="font-size:11.5px;opacity:.88;margin-top:3px">${focused.meta} · ★ ${focused.rating} · Native Compose TV Playback</div>
                </div>
                <span style="padding:8px 14px;border-radius:8px;background:#fff;color:#0A0A12;font-weight:700;font-size:11.5px;white-space:nowrap">▶ Watch Now</span>
              </div>
              <div>
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
                  <span style="font-size:12px;font-weight:600;color:#E2E8F0">Movies &amp; Series Rail (Click any card to move D-pad focus)</span>
                  <span class="mono" style="font-size:9px;color:#A5B4FC">0% GOOGLE PLAY SERVICES</span>
                </div>
                <div class="bv-posters">
                  ${demoPosters.map((p, idx) => `
                    <button type="button" class="bv-poster ${idx === fireFocusIdx ? "tv-focused" : ""}" data-fire-card="${idx}" style="text-align:left">
                      <div class="bv-poster-art" style="background:${p.bg}">
                        <div style="display:flex;justify-content:space-between"><span>${idx === fireFocusIdx ? "FOCUSED" : "VOD"}</span><span style="color:#F59E0B">★ ${p.rating}</span></div>
                        <div style="font-size:10px;line-height:1.2">${p.title}</div>
                      </div>
                      <div class="bv-poster-cap">${p.meta}</div>
                    </button>
                  `).join("")}
                </div>
              </div>
            </div>
          </div>
        `
        : `
          <div class="qr-couch-grid" style="background:#0A0A12;min-height:410px">
            <div style="display:flex;flex-direction:column;gap:14px">
              <span class="mono" style="color:var(--amber)">COUCH ONBOARDING &amp; :8090 TV MANAGER</span>
              <div style="font-size:24px;font-weight:700;letter-spacing:-0.03em;line-height:1.05">Pair, curate &amp; search from your phone or laptop.</div>
              <p style="font-size:12.5px;color:#94A3B8;line-height:1.5;max-width:44ch">Scan the local Wi-Fi QR code on Fire TV to open the local :8090 TV Content Manager—send credentials directly to Android Keystore, bulk-hide noisy prefixes, or tap Play on TV.</p>
              <div style="display:flex;align-items:center;gap:16px;margin-top:6px">
                <div style="width:94px;height:94px;background:#fff;padding:8px;border-radius:8px;display:grid;grid-template-columns:repeat(5,1fr);gap:3px">
                  <span style="background:#0A0A12"></span><span style="background:#0A0A12"></span><span></span><span style="background:#0A0A12"></span><span style="background:#0A0A12"></span>
                  <span style="background:#0A0A12"></span><span></span><span style="background:#0A0A12"></span><span></span><span style="background:#0A0A12"></span>
                  <span></span><span style="background:#0A0A12"></span><span style="background:#6366F1"></span><span style="background:#0A0A12"></span><span></span>
                  <span style="background:#0A0A12"></span><span></span><span style="background:#0A0A12"></span><span></span><span style="background:#0A0A12"></span>
                  <span style="background:#0A0A12"></span><span style="background:#0A0A12"></span><span></span><span style="background:#0A0A12"></span><span style="background:#0A0A12"></span>
                </div>
                <div class="mono" style="font-size:10px;color:var(--ice);line-height:1.7">
                  HTTP://TV-IP:8090/#CATEGORIES<br/>
                  LOCAL WI-FI ONLY · ZERO CLOUD<br/>
                  ENCRYPTED ANDROID KEYSTORE
                </div>
              </div>
            </div>
            <div class="phone-mock">
              <div style="width:42px;height:4px;background:#2C2F3D;border-radius:99px;margin:0 auto"></div>
              <div class="mono" style="font-size:9px;color:var(--amber)">TV CONTENT MANAGER</div>
              <div style="font-weight:700;font-size:14px">Living Room Fire TV</div>
              <div style="padding:8px;border-radius:8px;background:#171926;font-size:11px;color:#94A3B8">Kept US, UK · Hid 240 others</div>
              <div style="padding:9px;border-radius:8px;background:#22C55E;color:#07130C;font-weight:700;text-align:center;font-size:11px">● Synced to TV Live ✓</div>
              <div style="font-size:10px;color:#64748B;text-align:center">Credentials stay on your local LAN</div>
            </div>
          </div>
        `;

      return `
        <div class="hw-tv" style="--tv-wash:rgba(233, 168, 76, 0.22)">
          <div class="tv-ambient-glow"></div>
          <div class="tv-oled-bezel">
            <div class="bv-app" style="border-radius:3px">${screenBody}</div>
            <div class="tv-chin-led"></div>
          </div>
          <div class="tv-plinth"></div>
        </div>
      `;
    }

    function renderAndroidTv() {
      const ch = epgChannels[couchChIdx];
      const locked = couchSyncMs === 0;
      const sign = couchSyncMs > 0 ? "+" : "";

      const bottomOsd = activeSub === 0
        ? `
          <div class="tv-osd-dock">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
              <div>
                <span class="mono" style="font-size:9.5px;color:var(--amber)">IN-PLAYER QUICK MENU · SPEECH / AUDIO SYNC</span>
                <div style="font-size:15px;font-weight:700;margin-top:3px">Audio Offset: <span style="color:${locked ? "#22C55E" : "#8ED8EA"}" class="tabular">${sign}${couchSyncMs}ms ${locked ? "· PHASE LOCKED" : ""}</span></div>
              </div>
              <div class="tv-sync-controls">
                <button type="button" class="tv-key-btn" data-tv-sync="-50">-50ms</button>
                <button type="button" class="tv-key-btn focus-btn" data-tv-sync="0">Lock 0ms</button>
                <button type="button" class="tv-key-btn" data-tv-sync="50">+50ms</button>
              </div>
            </div>
            <div style="display:flex;gap:10px;flex-wrap:wrap;font-size:10.5px;color:#94A3B8;padding-top:8px;border-top:1px solid rgba(255,255,255,.08)">
              <span>Audio Track: <strong style="color:#fff">AC3 5.1 (FFmpeg)</strong></span>
              <span>·</span>
              <span>Saved per source automatically</span>
              <span>·</span>
              <span>Range: -2000ms to +2000ms</span>
            </div>
          </div>
        `
        : `
          <div class="tv-osd-dock">
            <div class="mono" style="font-size:9.5px;color:var(--ice)">FAST CHANNEL ZAP · SINGLE-CONNECTION SAFE (CLICK TO ZAP)</div>
            <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px">
              ${epgChannels.slice(0, 4).map((c, idx) => `
                <button type="button" class="tv-key-btn ${idx === couchChIdx ? "focus-btn" : ""}" data-tv-zap="${idx}" style="text-align:left;padding:10px">
                  <div style="font-weight:700;font-size:11px;font-family:var(--font-sans)">${c.name}</div>
                  <div style="font-size:9.5px;opacity:.75;margin-top:2px">${c.codec}</div>
                </button>
              `).join("")}
            </div>
          </div>
        `;

      return `
        <div class="hw-tv" style="--tv-wash:rgba(142, 216, 234, 0.24)">
          <div class="tv-ambient-glow"></div>
          <div class="tv-oled-bezel">
            <div class="tv-cinema-screen">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px">
                <div>
                  <span class="live-pill">LIVE · ANDROID TV</span>
                  <div style="font-size:clamp(22px,3vw,34px);font-weight:700;letter-spacing:-0.03em;margin-top:8px">${ch.name}</div>
                  <div style="font-size:12.5px;color:#CBD5E1;margin-top:2px">${ch.now} · ${ch.codec}</div>
                </div>
                <div class="mono" style="text-align:right;color:var(--ice);font-size:10px">
                  SONY BRAVIA / SHIELD<br/>
                  ARMv7 + ARM64 NATIVE
                </div>
              </div>

              <div style="margin:26px 0;padding:12px 16px;border-left:2px solid ${locked ? "#22C55E" : "#E9A84C"};background:rgba(10,13,20,.55);max-width:460px">
                <div class="mono" style="font-size:9px;color:${locked ? "#22C55E" : "#E9A84C"}">${locked ? "● LIP-SYNC ALIGNED AT 0MS" : `LIVE SPEECH PREVIEW (${sign}${couchSyncMs}MS)`}</div>
                <div style="font-size:14px;margin-top:4px;transform:translateX(${(couchSyncMs / 250) * 6}px);transition:transform .2s ease">“Good evening—live coverage across all screens.”</div>
              </div>

              ${bottomOsd}
            </div>
            <div class="tv-chin-led"></div>
          </div>
          <div class="tv-plinth"></div>
        </div>
      `;
    }

    function renderDeviceStage(animate = true) {
      const cfg = deviceConfig[activeDevice];
      deviceGallery.style.setProperty("--room-glow", cfg.glow);
      deviceTelemetry.textContent = cfg.telemetry;
      deviceCaption.textContent = cfg.caption;
      deviceActionHint.textContent = cfg.hint;

      setHtml(subscreenTabs, cfg.subs.map((label, idx) =>
        `<button type="button" class="sub-tab mono ${idx === activeSub ? "active" : ""}" data-sub="${idx}">${label}</button>`
      ).join(""));

      subscreenTabs.querySelectorAll(".sub-tab").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeSub = Number(btn.dataset.sub);
          renderDeviceStage(false);
          trackEvent("device_preview_interact", {
            surface: activeDevice,
            view_name: cfg.subs[activeSub] || "",
            interaction_type: "subscreen_tab",
            ui_section: "devices",
            value: 1,
          });
        });
      });

      const paint = () => {
        if (activeDevice === "mac") setHtml(hardwareMount, renderMac());
        else if (activeDevice === "win") setHtml(hardwareMount, renderWindows());
        else if (activeDevice === "web") setHtml(hardwareMount, renderWebStudio());
        else if (activeDevice === "firetv") setHtml(hardwareMount, renderFireTv());
        else setHtml(hardwareMount, renderAndroidTv());

        hardwareMount.querySelectorAll("[data-zoom-src]").forEach((imgEl) => {
          imgEl.addEventListener("click", () => {
            openLightbox(imgEl.getAttribute("data-zoom-src"), imgEl.alt, imgEl.getAttribute("data-zoom-cap"), "devices");
          });
        });
        hardwareMount.querySelectorAll("[data-win-ch]").forEach((b) => {
          b.addEventListener("click", () => {
            winEpgIdx = Number(b.dataset.winCh);
            renderDeviceStage(false);
            trackEvent("device_preview_interact", {
              surface: "win",
              view_name: epgChannels[winEpgIdx]?.name || "",
              interaction_type: "epg_channel",
              ui_section: "devices",
              value: 1,
            });
          });
        });
        hardwareMount.querySelectorAll("[data-fire-card]").forEach((b) => {
          b.addEventListener("click", () => {
            fireFocusIdx = Number(b.dataset.fireCard);
            renderDeviceStage(false);
            trackEvent("device_preview_interact", {
              surface: "firetv",
              view_name: demoPosters[fireFocusIdx]?.title || "",
              interaction_type: "firetv_poster",
              ui_section: "devices",
              value: 1,
            });
          });
        });
        hardwareMount.querySelectorAll("[data-tv-sync]").forEach((b) => {
          b.addEventListener("click", () => {
            const delta = Number(b.dataset.tvSync);
            couchSyncMs = delta === 0 ? 0 : Math.max(-2000, Math.min(2000, couchSyncMs + delta));
            renderDeviceStage(false);
            trackEvent("device_preview_interact", {
              surface: "androidtv",
              view_name: `${couchSyncMs}ms`,
              interaction_type: "audio_sync",
              ui_section: "devices",
              value: 1,
            });
          });
        });
        hardwareMount.querySelectorAll("[data-tv-zap]").forEach((b) => {
          b.addEventListener("click", () => {
            couchChIdx = Number(b.dataset.tvZap);
            renderDeviceStage(false);
            trackEvent("device_preview_interact", {
              surface: "androidtv",
              view_name: epgChannels[couchChIdx]?.name || "",
              interaction_type: "channel_zap",
              ui_section: "devices",
              value: 1,
            });
          });
        });
      };

      if (animate && !prefersReduced) {
        hardwareMount.classList.add("is-swapping");
        setTimeout(() => {
          paint();
          hardwareMount.classList.remove("is-swapping");
        }, 140);
      } else {
        paint();
      }
    }

    function selectSurface(surface, viewIndex = 0, scrollIntoView = false) {
      if (!deviceConfig[surface]) {
        return { ok: false, error: "Unsupported surface. Choose one of: mac, win, web, firetv, androidtv." };
      }
      const maxSub = deviceConfig[surface].subs.length - 1;
      activeDevice = surface;
      activeSub = Math.max(0, Math.min(maxSub, Number(viewIndex) || 0));
      document.querySelectorAll(".dev-tab").forEach((t) => {
        const isMatch = t.dataset.device === surface;
        t.classList.toggle("active", isMatch);
        t.setAttribute("aria-selected", isMatch ? "true" : "false");
      });
      renderDeviceStage(false);
      if (scrollIntoView && deviceGallery) {
        deviceGallery.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth", block: "start" });
      }
      return {
        ok: true,
        surface: activeDevice,
        viewIndex: activeSub,
        viewName: deviceConfig[activeDevice].subs[activeSub],
        telemetry: deviceConfig[activeDevice].telemetry,
      };
    }

    window.__bvSelectSurface = selectSurface;

    document.querySelectorAll(".dev-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        document.querySelectorAll(".dev-tab").forEach((t) => {
          t.classList.remove("active");
          t.setAttribute("aria-selected", "false");
        });
        tab.classList.add("active");
        tab.setAttribute("aria-selected", "true");
        activeDevice = tab.dataset.device;
        activeSub = 0;
        renderDeviceStage(true);
        trackEvent("device_preview_interact", {
          surface: activeDevice,
          view_name: deviceConfig[activeDevice]?.subs[0] || "",
          interaction_type: "device_tab",
          ui_section: "devices",
          value: 1,
        });
      });
    });

    renderDeviceStage(false);

    // =======================================================================
    // PINNED SCROLL-SCRUBBED 4-BEAT LIVING-ROOM CANVAS
    // =======================================================================
    const stickyTrack = document.getElementById("living-room");
    const beatItems = document.querySelectorAll(".beat-item");
    const stageTitle = document.getElementById("stageTitle");
    const stageScrubFill = document.getElementById("stageScrubFill");
    const beatCanvas = document.getElementById("beatCanvas");
    const bCtx = beatCanvas.getContext("2d");

    const beatTitles = [
      "BEAT 01 · INSTANT CHANNEL ZAP (1-CONN)",
      "BEAT 02 · LIVE SPEECH / AUDIO SYNC LOCK",
      "BEAT 03 · AIRPLAY 2 / CHROMECAST / BEAM",
      "BEAT 04 · :8090 TV CONTENT MANAGER & QR",
    ];

    let activeBeat = 0;
    let beatLocalP = 0.5;

    function fitBeat() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = beatCanvas.getBoundingClientRect();
      beatCanvas.width = Math.max(1, Math.floor(r.width * dpr));
      beatCanvas.height = Math.max(1, Math.floor(r.height * dpr));
      return { w: r.width, h: r.height, dpr };
    }
    let bSize = fitBeat();
    let beatVisible = false;
    let beatRafId = 0;

    function startBeatLoop() {
      if (beatRafId || prefersReduced) {
        drawBeatStage(performance.now());
        return;
      }
      const loop = (now) => {
        if (!beatVisible) {
          beatRafId = 0;
          return;
        }
        drawBeatStage(now);
        beatRafId = requestAnimationFrame(loop);
      };
      beatRafId = requestAnimationFrame(loop);
    }

    if ("IntersectionObserver" in window && stickyTrack) {
      const beatIo = new IntersectionObserver((entries) => {
        beatVisible = Boolean(entries[0] && entries[0].isIntersecting);
        if (beatVisible) startBeatLoop();
      }, { rootMargin: "120px 0px" });
      beatIo.observe(stickyTrack);
    } else {
      beatVisible = true;
      startBeatLoop();
    }

    window.addEventListener("resize", () => {
      bSize = fitBeat();
      if (beatVisible) drawBeatStage(performance.now());
    });

    function setBeatUI(idx) {
      activeBeat = idx;
      beatItems.forEach((b, i) => b.classList.toggle("active", i === idx));
      stageTitle.textContent = beatTitles[idx];
    }

    beatItems.forEach((item) => {
      item.addEventListener("click", () => {
        const idx = Number(item.dataset.beat);
        trackEvent("beat_select", {
          beat_index: idx + 1,
          beat_title: beatTitles[idx] || "",
          ui_section: "living-room",
          value: 1,
        });
        if (window.innerWidth > 960 && !prefersReduced) {
          const trackTop = stickyTrack.offsetTop;
          const runway = Math.max(1, stickyTrack.offsetHeight - window.innerHeight);
          window.scrollTo({ top: trackTop + runway * ((idx + 0.42) / 4), behavior: "smooth" });
        } else {
          setBeatUI(idx);
          beatLocalP = 0.72;
        }
      });
    });

    function drawBeatStage(now) {
      const { w, h, dpr } = bSize;
      bCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      bCtx.clearRect(0, 0, w, h);

      const t = prefersReduced ? 1.2 : now * 0.0014;
      bCtx.strokeStyle = "rgba(243,240,234,0.06)";
      bCtx.lineWidth = 1;
      bCtx.strokeRect(18, 18, w - 36, h - 36);

      const p = Math.max(0, Math.min(1, beatLocalP));

      if (activeBeat === 0) {
        const midY = h * 0.52;
        const splitX = w * (0.28 + p * 0.44);
        bCtx.fillStyle = "rgba(243,240,234,0.45)";
        bCtx.font = "500 11px Menlo, monospace";
        bCtx.fillText("PREVIOUS STREAM · ABORTED", w * 0.14, midY - 54);
        bCtx.fillStyle = "#8ED8EA";
        bCtx.fillText("NEW EDGE HOST · LOCKED", w * 0.62, midY - 54);

        bCtx.strokeStyle = `rgba(243,240,234,${(0.45 * (1 - p * 0.75)).toFixed(2)})`;
        bCtx.lineWidth = 1.5;
        bCtx.beginPath(); bCtx.moveTo(40, midY); bCtx.lineTo(splitX - 18, midY); bCtx.stroke();

        bCtx.strokeStyle = "#E9A84C";
        bCtx.beginPath(); bCtx.moveTo(splitX, midY - 38); bCtx.lineTo(splitX, midY + 38); bCtx.stroke();

        bCtx.strokeStyle = "#8ED8EA";
        bCtx.lineWidth = 2.2;
        bCtx.beginPath();
        for (let x = splitX + 12; x < w - 40; x += 4) {
          const y = midY + Math.sin(x * 0.05 - t * 4) * (18 * p);
          if (x === splitX + 12) bCtx.moveTo(x, y); else bCtx.lineTo(x, y);
        }
        bCtx.stroke();
      } else if (activeBeat === 1) {
        const midY = h * 0.52;
        const drift = (1 - p) * 2.2;
        const drawWave = (phase, color, lw) => {
          bCtx.beginPath();
          for (let x = 36; x <= w - 36; x += 4) {
            const u = ((x - 36) / (w - 72)) * Math.PI * 4 + t * 2 + phase;
            const env = Math.sin(((x - 36) / (w - 72)) * Math.PI);
            const y = midY + Math.sin(u) * 56 * env;
            if (x === 36) bCtx.moveTo(x, y); else bCtx.lineTo(x, y);
          }
          bCtx.strokeStyle = color; bCtx.lineWidth = lw; bCtx.stroke();
        };
        drawWave(0, "rgba(243,240,234,0.34)", 1.6);
        drawWave(drift, p > 0.8 ? "#E9A84C" : "#8ED8EA", 2.4);
        const ms = Math.round((1 - p) * -300 / 50) * 50;
        bCtx.fillStyle = ms === 0 ? "#E9A84C" : "#F3F0EA";
        bCtx.font = "600 13px Menlo, monospace";
        bCtx.fillText(ms === 0 ? "● 0MS PHASE LOCKED" : `OFFSET ${ms}MS → CALIBRATING`, 40, 48);
      } else if (activeBeat === 2) {
        const lx = w * 0.22, ly = h * 0.62, rx = w * 0.78, ry = h * 0.48;
        bCtx.strokeStyle = "rgba(243,240,234,0.6)"; bCtx.lineWidth = 1.6;
        bCtx.strokeRect(lx - 48, ly - 30, 96, 60);
        bCtx.strokeStyle = "#8ED8EA"; bCtx.lineWidth = 2;
        bCtx.strokeRect(rx - 74, ry - 44, 148, 88);

        bCtx.strokeStyle = "rgba(233,168,76,0.45)"; bCtx.setLineDash([5, 5]);
        bCtx.beginPath(); bCtx.moveTo(lx + 48, ly - 10); bCtx.quadraticCurveTo(w * 0.5, h * 0.16, rx - 74, ry); bCtx.stroke();
        bCtx.setLineDash([]);

        const u = (p * 0.85 + ((t * 0.25) % 0.15));
        const bx = (1 - u) * (1 - u) * (lx + 48) + 2 * (1 - u) * u * (w * 0.5) + u * u * (rx - 74);
        const by = (1 - u) * (1 - u) * (ly - 10) + 2 * (1 - u) * u * (h * 0.16) + u * u * ry;
        bCtx.beginPath(); bCtx.arc(bx, by, 6, 0, Math.PI * 2); bCtx.fillStyle = "#E9A84C"; bCtx.fill();

        bCtx.fillStyle = "#F3F0EA"; bCtx.font = "500 11px Menlo, monospace";
        bCtx.fillText("DESKTOP RELEASED", lx - 54, ly + 50);
        bCtx.fillStyle = "#8ED8EA";
        bCtx.fillText("AIRPLAY 2 / CAST / BEAM", rx - 74, ry + 64);
      } else {
        const cx = w * 0.5, cy = h * 0.5, qr = 84;
        bCtx.strokeStyle = "#E9A84C"; bCtx.lineWidth = 1.6;
        bCtx.strokeRect(cx - qr / 2, cy - qr / 2, qr, qr);
        bCtx.fillStyle = "#F3F0EA";
        [[cx - 32, cy - 32], [cx + 12, cy - 32], [cx - 32, cy + 12]].forEach(([x, y]) => bCtx.fillRect(x, y, 20, 20));
        const scanY = cy - qr / 2 + ((Math.sin(t * 2.2) * 0.5 + 0.5) * qr);
        bCtx.strokeStyle = "#8ED8EA"; bCtx.lineWidth = 2;
        bCtx.beginPath(); bCtx.moveTo(cx - qr / 2 - 14, scanY); bCtx.lineTo(cx + qr / 2 + 14, scanY); bCtx.stroke();
        bCtx.fillStyle = "#8ED8EA"; bCtx.font = "500 11px Menlo, monospace";
        bCtx.fillText("LAN :8090 TV MANAGER · ORGANIZE SOURCES & CATEGORIES LOCALLY", cx - 208, cy + 72);
      }
    }

    // Initial static frame for reduced-motion or immediate paint when visible
    drawBeatStage(performance.now());

    const topNav = document.getElementById("topNav");
    const navLinks = Array.from(document.querySelectorAll(".nav-pills a"));
    const navTargets = navLinks.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
    const cProgFill = document.getElementById("cProgFill");
    const cPct = document.getElementById("cPct");
    let sTick = false;

    function onScroll() {
      if (sTick) return;
      sTick = true;
      requestAnimationFrame(() => {
        topNav.classList.toggle("is-scrolled", window.scrollY > 32);
        const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        const r = Math.max(0, Math.min(1, window.scrollY / max));
        if (cProgFill) cProgFill.style.transform = `scaleX(${r.toFixed(4)})`;
        if (cPct) cPct.textContent = `${Math.round(r * 100)}%`;

        let activeNav = 0;
        navTargets.forEach((sec, i) => {
          if (sec.getBoundingClientRect().top <= window.innerHeight * 0.35) activeNav = i;
        });
        navLinks.forEach((a, i) => a.classList.toggle("active", i === activeNav));

        if (window.innerWidth > 960 && !prefersReduced && stickyTrack) {
          const rect = stickyTrack.getBoundingClientRect();
          const runway = Math.max(1, stickyTrack.offsetHeight - window.innerHeight);
          const p = Math.max(0, Math.min(1, -rect.top / runway));
          const idx = Math.min(3, Math.floor(p * 4));
          beatLocalP = Math.max(0, Math.min(1, p * 4 - idx));
          if (idx !== activeBeat) setBeatUI(idx);
          if (stageScrubFill) stageScrubFill.style.transform = `scaleX(${Math.max(0.08, p).toFixed(4)})`;
        }
        sTick = false;
      });
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  window.copyShort = function (btn, url) {
    const old = btn.textContent;
    btn.textContent = "Copied ✓";
    if (navigator.clipboard) navigator.clipboard.writeText("https://" + url).catch(() => {});
    const isFire = String(url).toLowerCase().includes("firetv");
    trackEvent("copy_short_url", {
      platform: isFire ? "firetv" : "androidtv",
      download_type: isFire ? "firetv_short_url" : "androidtv_short_url",
      short_url: "https://" + url,
      ui_section: "downloads",
      value: 1,
    });
    setTimeout(() => { btn.textContent = old; }, 1600);
  };

  document.addEventListener("DOMContentLoaded", () => {
    initGlobalClickTracking();
    document.querySelectorAll("[data-copy-short]").forEach((btn) => {
      btn.addEventListener("click", () => window.copyShort(btn, btn.getAttribute("data-copy-short")));
    });
    initLightbox();
    initCapturesFilter();
    initSpatialCinema();
    hydrateLanding();
    hydrateChangelog();
  });
})();
