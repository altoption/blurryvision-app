(function () {
  const REPO_URL = "https://github.com/altoption/blurryvision-app";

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
        if (inList) {
          out.push("</ul>");
          inList = false;
        }
        out.push(`<h4>${escapeHtml(line.slice(4))}</h4>`);
      } else if (line.startsWith("## ")) {
        if (inList) {
          out.push("</ul>");
          inList = false;
        }
        out.push(`<h3>${escapeHtml(line.slice(3))}</h3>`);
      } else if (line.startsWith("- ") || line.startsWith("* ")) {
        if (!inList) {
          out.push("<ul>");
          inList = true;
        }
        const item = escapeHtml(line.slice(2)).replace(
          /\*\*([^*]+)\*\*/g,
          "<strong>$1</strong>"
        );
        out.push(`<li>${item}</li>`);
      } else {
        if (inList) {
          out.push("</ul>");
          inList = false;
        }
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

  async function hydrateLanding() {
    const versionBadge = document.getElementById("latest-version-pill");
    const expiryPill = document.getElementById("expiry-window-pill");
    const metaBar = document.getElementById("release-meta-bar");
    if (!versionBadge) return;

    try {
      const resp = await fetch("./latest.json", { cache: "no-store" });
      if (!resp.ok) throw new Error("manifest fetch failed");
      const manifest = await resp.json();

      const hasRelease = Boolean(manifest.version);
      if (hasRelease) {
        versionBadge.textContent = `Latest Preview · v${manifest.version}`;
        const released = formatDate(manifest.releasedAt);
        const expires = formatDate(manifest.expiresAt);
        if (expiryPill && expires) {
          expiryPill.textContent = `30-Day Preview · Valid through ${expires}`;
        }
        if (metaBar) {
          const checksumUrl = `${REPO_URL}/releases/download/v${manifest.version}/checksums.txt`;
          metaBar.innerHTML = `
            <span><strong>v${escapeHtml(manifest.version)}</strong>${released ? ` · Released ${escapeHtml(released)}` : ""}${expires ? ` · Expires ${escapeHtml(expires)}` : ""}</span>
            <span>
              <a href="${REPO_URL}/releases/tag/v${encodeURIComponent(manifest.version)}">GitHub Release</a> ·
              <a href="${checksumUrl}">SHA-256 Checksums</a> ·
              <a href="./changelog.html">Full Changelog</a>
            </span>
          `;
        }
      } else {
        versionBadge.textContent = "Preview Channel · First Release Coming Soon";
        if (metaBar) {
          metaBar.innerHTML = `
            <span>First automated preview build (<strong>v0.4.0-beta.1</strong>) is being staged.</span>
            <span><a href="${REPO_URL}/releases">Watch GitHub Releases</a></span>
          `;
        }
      }

      const a = manifest.assets || {};
      bindButton(
        document.getElementById("dl-win-setup"),
        a.winX64Setup,
        "Download Windows Installer (.exe)",
        "Windows Installer — Coming Soon"
      );
      bindButton(
        document.getElementById("dl-win-portable"),
        a.winX64Portable,
        "Download Portable (.exe)",
        "Portable Build — Coming Soon"
      );
      bindButton(
        document.getElementById("dl-firetv"),
        a.fireTvApk,
        "Download Fire TV APK (GMS-Free)",
        "Fire TV APK — Coming Soon"
      );
      bindButton(
        document.getElementById("dl-androidtv"),
        a.androidTvApk,
        "Download Android TV APK",
        "Android TV APK — Coming Soon"
      );
      bindButton(
        document.getElementById("dl-mac"),
        a.macArm64,
        "Download macOS Apple Silicon (.dmg)",
        "macOS Signed DMG — Coming Soon"
      );
    } catch {
      versionBadge.textContent = "Preview Channel · See GitHub Releases";
    }
  }

  async function hydrateChangelog() {
    const container = document.getElementById("changelog-list");
    if (!container) return;

    try {
      const resp = await fetch("./data/releases.json", { cache: "no-store" });
      if (!resp.ok) throw new Error("releases fetch failed");
      const data = await resp.json();
      const releases = Array.isArray(data.releases) ? data.releases : [];

      if (releases.length === 0) {
        container.innerHTML = `
          <div class="release-entry">
            <div class="release-entry-head">
              <h2>First Preview Release Pending</h2>
              <span class="pill pill-amber">Staging v0.4.0-beta.1</span>
            </div>
            <p class="release-notes">
              Release notes, platform installers, and SHA-256 checksums appear here automatically as soon as each BlurryVision preview tag is published.
            </p>
            <div class="asset-chips">
              <a class="asset-chip" href="${REPO_URL}/releases">View GitHub Releases</a>
              <a class="asset-chip" href="./index.html#downloads">Back to Downloads</a>
            </div>
          </div>
        `;
        return;
      }

      container.innerHTML = releases
        .map((rel) => {
          const released = formatDate(rel.releasedAt) || "";
          const expires = formatDate(rel.expiresAt);
          const tag = rel.tag || `v${rel.version}`;
          const assets = rel.assets || {};
          const chips = [
            assets.winX64Setup && `<a class="asset-chip" href="${escapeHtml(assets.winX64Setup)}">Windows Setup</a>`,
            assets.winX64Portable && `<a class="asset-chip" href="${escapeHtml(assets.winX64Portable)}">Windows Portable</a>`,
            assets.fireTvApk && `<a class="asset-chip" href="${escapeHtml(assets.fireTvApk)}">Fire TV APK</a>`,
            assets.androidTvApk && `<a class="asset-chip" href="${escapeHtml(assets.androidTvApk)}">Android TV APK</a>`,
            assets.macArm64 && `<a class="asset-chip" href="${escapeHtml(assets.macArm64)}">macOS DMG</a>`,
            `<a class="asset-chip" href="${REPO_URL}/releases/download/${encodeURIComponent(tag)}/checksums.txt">SHA-256 Checksums</a>`,
          ]
            .filter(Boolean)
            .join("");

          return `
            <article class="release-entry" id="${escapeHtml(tag)}">
              <div class="release-entry-head">
                <div>
                  <h2>${escapeHtml(tag)} ${rel.prerelease ? '<span class="pill pill-amber">Preview</span>' : '<span class="pill pill-live">Release</span>'}</h2>
                </div>
                <div class="card-meta">
                  ${released ? `Released ${escapeHtml(released)}` : ""}${expires ? ` · Preview valid through ${escapeHtml(expires)}` : ""}
                </div>
              </div>
              <div class="release-notes">${renderMarkdownLite(rel.notes)}</div>
              <div class="asset-chips">${chips}</div>
            </article>
          `;
        })
        .join("");
    } catch {
      container.innerHTML = `<p class="card-meta">Unable to load changelog right now. See <a href="${REPO_URL}/releases">GitHub Releases</a>.</p>`;
    }
  }

  function initGalleryTabs() {
    const buttons = document.querySelectorAll("[data-gallery-tab]");
    const panels = document.querySelectorAll("[data-gallery-panel]");
    if (!buttons.length) return;

    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.getAttribute("data-gallery-tab");
        buttons.forEach((b) => b.classList.toggle("active", b === btn));
        panels.forEach((p) => {
          p.hidden = p.getAttribute("data-gallery-panel") !== target;
        });
      });
    });
  }

  function initLightbox() {
    const lightbox = document.getElementById("lightbox");
    if (!lightbox) return;
    const img = document.getElementById("lightbox-img");
    const cap = document.getElementById("lightbox-caption");

    document.querySelectorAll(".shot-card").forEach((card) => {
      card.addEventListener("click", () => {
        const cardImg = card.querySelector("img");
        const caption = card.querySelector("figcaption");
        if (!cardImg || !img) return;
        img.src = cardImg.src;
        img.alt = cardImg.alt;
        if (cap) cap.textContent = caption ? caption.innerText.replace(/\n+/g, " — ") : "";
        lightbox.classList.add("open");
      });
    });

    lightbox.addEventListener("click", () => lightbox.classList.remove("open"));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") lightbox.classList.remove("open");
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    hydrateLanding();
    hydrateChangelog();
    initGalleryTabs();
    initLightbox();
  });
})();
