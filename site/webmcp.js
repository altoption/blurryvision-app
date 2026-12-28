(function (global) {
  "use strict";

  var REPO_URL = "https://github.com/altoption/blurryvision-app";
  var catalogCache = null;
  var latestCache = null;
  var releasesCache = null;

  function stemToken(word) {
    var w = String(word || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    if (w.length < 5) return w;
    if (w.endsWith("ing") && w.length >= 6) return w.slice(0, -3);
    if (w.endsWith("ed") && w.length >= 5) return w.slice(0, -2);
    if (w.endsWith("es") && w.length >= 5) return w.slice(0, -2);
    if (w.endsWith("s") && w.length >= 5) return w.slice(0, -1);
    return w;
  }

  function tokenize(text) {
    return String(text || "")
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter(Boolean)
      .map(stemToken);
  }

  function matchesQuery(haystack, query) {
    var qTokens = tokenize(query);
    if (!qTokens.length) return true;
    var hTokens = tokenize(haystack);
    var hRaw = String(haystack || "").toLowerCase();
    return qTokens.every(function (qt) {
      return hRaw.indexOf(qt) !== -1 || hTokens.some(function (ht) {
        return ht.indexOf(qt) !== -1 || qt.indexOf(ht) !== -1;
      });
    });
  }

  function fetchJson(path) {
    return fetch(path, { cache: "no-cache" }).then(function (res) {
      if (!res.ok) throw new Error("Failed to load " + path + " (HTTP " + res.status + ")");
      return res.json();
    });
  }

  function getCatalog() {
    if (catalogCache) return Promise.resolve(catalogCache);
    return fetchJson("./agent-catalog.json").then(function (data) {
      catalogCache = data;
      return data;
    });
  }

  function getLatestManifest() {
    if (latestCache) return Promise.resolve(latestCache);
    return fetchJson("./latest.json").then(function (data) {
      latestCache = data;
      return data;
    });
  }

  function getReleasesHistory() {
    if (releasesCache) return Promise.resolve(releasesCache);
    return fetchJson("./data/releases.json").then(function (data) {
      releasesCache = data;
      return data;
    });
  }

  function normalizePlatformId(input) {
    var raw = String(input || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    if (raw === "mac" || raw === "macos" || raw === "osx" || raw === "apple" || raw === "dmg") return "macos";
    if (raw === "win" || raw === "windows" || raw === "win64" || raw === "exe") return "windows";
    if (raw === "fire" || raw === "firetv" || raw === "fireos" || raw === "amazon") return "firetv";
    if (raw === "android" || raw === "androidtv" || raw === "googletv" || raw === "shield" || raw === "bravia") return "androidtv";
    return raw;
  }

  function resolvePlatformDownload(platformInput, needQuery) {
    var pid = normalizePlatformId(platformInput);
    return Promise.all([getCatalog(), getLatestManifest()]).then(function (pair) {
      var catalog = pair[0];
      var latest = pair[1];
      var plat = (catalog.platforms || []).find(function (p) { return p.id === pid; });
      if (!plat) {
        return {
          ok: false,
          error: "Unknown platform. Choose one of: macos, windows, firetv, androidtv.",
          supportedPlatforms: ["macos", "windows", "firetv", "androidtv"]
        };
      }
      var assets = latest.assets || {};
      var downloads = {};
      (plat.assetKeys || []).forEach(function (k) {
        if (assets[k]) downloads[k] = assets[k];
      });
      var matchedFeatures = (catalog.features || []).filter(function (f) {
        var surfaceMatch = f.surface === "all" ||
          (plat.room === "The Desk" && f.surface === "desktop") ||
          (plat.room === "The Couch" && (f.surface === "tv" || f.surface === "web"));
        if (!surfaceMatch) return false;
        if (!needQuery) return true;
        return matchesQuery([f.title, f.summary, (f.keywords || []).join(" ")].join(" "), needQuery);
      });

      return {
        ok: true,
        version: latest.version || null,
        releasedAt: latest.releasedAt || null,
        expiresAt: latest.expiresAt || null,
        platform: plat.id,
        name: plat.name,
        architecture: plat.arch,
        credentialVault: plat.credentialVault,
        downloads: downloads,
        checksumsUrl: latest.version
          ? REPO_URL + "/releases/download/v" + encodeURIComponent(latest.version) + "/checksums.txt"
          : REPO_URL + "/releases",
        shortUrl: plat.shortUrl || null,
        installGuide: plat.installGuide || null,
        highlights: plat.highlights || [],
        matchedFeatures: matchedFeatures.map(function (f) {
          return { id: f.id, title: f.title, summary: f.summary };
        }),
        policy: catalog.policy
      };
    });
  }

  function buildImperativeTools() {
    return [
      {
        name: "get_latest_release",
        description: "Get the current BlurryVision preview version, release and 30-day expiry dates, and direct download URLs for macOS, Windows, Amazon Fire TV, and Android TV.",
        inputSchema: { type: "object", properties: {}, additionalProperties: false },
        annotations: { readOnlyHint: true, idempotentHint: true, destructiveHint: false, openWorldHint: false },
        execute: function () {
          return Promise.all([getLatestManifest(), getCatalog()]).then(function (pair) {
            var latest = pair[0];
            var catalog = pair[1];
            return {
              ok: true,
              version: latest.version,
              releasedAt: latest.releasedAt,
              expiresAt: latest.expiresAt,
              downloadPageUrl: latest.downloadPageUrl,
              checksumsUrl: latest.version
                ? REPO_URL + "/releases/download/v" + encodeURIComponent(latest.version) + "/checksums.txt"
                : REPO_URL + "/releases",
              assets: latest.assets || {},
              shortUrls: {
                firetv: catalog.endpoints.fireTvShortUrl,
                androidtv: catalog.endpoints.androidTvShortUrl
              },
              policy: catalog.policy
            };
          });
        }
      },
      {
        name: "get_platform_download",
        description: "Get exact BlurryVision download URLs, permanent short URLs, architecture specs, and highlights for a specific platform (macos, windows, firetv, or androidtv).",
        inputSchema: {
          type: "object",
          properties: {
            platform: {
              type: "string",
              enum: ["macos", "windows", "firetv", "androidtv"],
              description: "Target platform identifier: macos, windows, firetv, or androidtv."
            }
          },
          required: ["platform"],
          additionalProperties: false
        },
        annotations: { readOnlyHint: true, idempotentHint: true, destructiveHint: false, openWorldHint: false },
        execute: function (args) {
          return resolvePlatformDownload(args && args.platform, "");
        }
      },
      {
        name: "list_releases",
        description: "List BlurryVision preview releases and changelog notes, optionally filtered by keyword (for example: audio, spotlight, firetv, mkv, curation).",
        inputSchema: {
          type: "object",
          properties: {
            query: { type: "string", description: "Optional keyword filter matched against release tag and changelog notes." },
            limit: { type: "integer", minimum: 1, maximum: 20, description: "Maximum number of releases to return (default 5)." }
          },
          additionalProperties: false
        },
        annotations: { readOnlyHint: true, idempotentHint: true, destructiveHint: false, openWorldHint: false },
        execute: function (args) {
          var q = (args && args.query) ? String(args.query).trim() : "";
          var limit = (args && Number.isFinite(Number(args.limit))) ? Math.max(1, Math.min(20, Number(args.limit))) : 5;
          return getReleasesHistory().then(function (data) {
            var all = Array.isArray(data.releases) ? data.releases : [];
            var filtered = all.filter(function (rel) {
              return matchesQuery([rel.tag, rel.version, rel.notes].join(" "), q);
            }).slice(0, limit);
            return {
              ok: true,
              query: q || null,
              totalMatched: filtered.length,
              releases: filtered.map(function (rel) {
                return {
                  tag: rel.tag || ("v" + rel.version),
                  version: rel.version,
                  prerelease: Boolean(rel.prerelease),
                  releasedAt: rel.releasedAt || null,
                  expiresAt: rel.expiresAt || null,
                  notes: rel.notes || "",
                  assets: rel.assets || {}
                };
              })
            };
          });
        }
      },
      {
        name: "list_features",
        description: "List BlurryVision capabilities across Desktop, :8090 TV Content Manager (browser companion for managing TV playlists/categories, not a web video player), and TV surfaces, optionally filtered by surface or keyword.",
        inputSchema: {
          type: "object",
          properties: {
            surface: {
              type: "string",
              enum: ["all", "desktop", "web", "tv"],
              description: "Optional surface filter: all, desktop, web, or tv."
            },
            query: { type: "string", description: "Optional keyword filter (e.g. searching, casting, syncing, firetv, categories)." }
          },
          additionalProperties: false
        },
        annotations: { readOnlyHint: true, idempotentHint: true, destructiveHint: false, openWorldHint: false },
        execute: function (args) {
          var surface = (args && args.surface) ? String(args.surface).toLowerCase() : "all";
          var q = (args && args.query) ? String(args.query).trim() : "";
          return getCatalog().then(function (catalog) {
            var items = (catalog.features || []).filter(function (f) {
              var sOk = surface === "all" || f.surface === "all" || f.surface === surface;
              if (!sOk) return false;
              return matchesQuery([f.title, f.summary, (f.keywords || []).join(" ")].join(" "), q);
            });
            return { ok: true, surface: surface, query: q || null, count: items.length, features: items };
          });
        }
      },
      {
        name: "get_tv_install_guide",
        description: "Get step-by-step installation, sideloading, :8090 TV Content Manager (companion for managing TV playlists and categories), or Wi-Fi ADB upgrade instructions for BlurryVision TV.",
        inputSchema: {
          type: "object",
          properties: {
            topic: {
              type: "string",
              enum: ["firetv", "androidtv", "tv-manager", "web-studio", "adb"],
              description: "Guide topic: firetv, androidtv, tv-manager (or legacy alias web-studio), or adb."
            }
          },
          required: ["topic"],
          additionalProperties: false
        },
        annotations: { readOnlyHint: true, idempotentHint: true, destructiveHint: false, openWorldHint: false },
        execute: function (args) {
          var rawTopic = (args && args.topic) ? String(args.topic).toLowerCase() : "firetv";
          var topic = rawTopic === "web-studio" ? "tv-manager" : rawTopic;
          return getCatalog().then(function (catalog) {
            var guide = catalog.tvInstallGuides && (catalog.tvInstallGuides[topic] || catalog.tvInstallGuides["web-studio"]);
            if (!guide) {
              return { ok: false, error: "Unknown topic. Choose one of: firetv, androidtv, tv-manager, adb." };
            }
            return { ok: true, topic: topic, title: guide.title, shortUrl: guide.shortUrl || null, steps: guide.steps };
          });
        }
      },
      {
        name: "select_device_preview",
        description: "Interactively switch the page's 5-surface BlurryVision hardware preview to mac, win, web, firetv, or androidtv and optionally pick a sub-view tab.",
        inputSchema: {
          type: "object",
          properties: {
            surface: {
              type: "string",
              enum: ["mac", "win", "web", "firetv", "androidtv"],
              description: "Surface tab to display: mac, win, web, firetv, or androidtv."
            },
            viewIndex: {
              type: "integer",
              minimum: 0,
              maximum: 3,
              description: "Optional 0-based sub-view index inside the selected surface."
            },
            scrollIntoView: {
              type: "boolean",
              description: "Whether to smoothly scroll the Device Showcase section into view (default true)."
            }
          },
          required: ["surface"],
          additionalProperties: false
        },
        annotations: { readOnlyHint: false, idempotentHint: true, destructiveHint: false, openWorldHint: false },
        execute: function (args) {
          var surface = args && args.surface;
          var viewIndex = (args && typeof args.viewIndex === "number") ? args.viewIndex : 0;
          var shouldScroll = !args || args.scrollIntoView !== false;
          if (typeof global.__bvSelectSurface === "function") {
            return Promise.resolve(global.__bvSelectSurface(surface, viewIndex, shouldScroll));
          }
          return Promise.resolve({
            ok: false,
            error: "Device Showcase preview is available on the home page (./index.html#devices)."
          });
        }
      }
    ];
  }

  function registerWebMcpTools() {
    var mc = (typeof document !== "undefined" && document.modelContext) ||
      (typeof navigator !== "undefined" && navigator.modelContext);
    if (!mc || typeof mc.registerTool !== "function") {
      return { registered: false, count: 0 };
    }

    var controller = typeof AbortController === "function" ? new AbortController() : null;
    var tools = buildImperativeTools();
    var registeredNames = [];

    tools.forEach(function (tool) {
      try {
        if (controller) {
          mc.registerTool(tool, { signal: controller.signal });
        } else {
          mc.registerTool(tool);
        }
        registeredNames.push(tool.name);
      } catch (_err) {
        try {
          mc.registerTool(tool);
          registeredNames.push(tool.name);
        } catch (_fallbackErr) {
          // Ignore incompatible early preview runtime errors gracefully
        }
      }
    });

    if (typeof window !== "undefined") {
      window.addEventListener("pagehide", function () {
        if (controller) {
          controller.abort();
        } else if (typeof mc.unregisterTool === "function") {
          registeredNames.forEach(function (name) {
            try { mc.unregisterTool(name); } catch (_e) {}
          });
        }
      }, { once: true });
    }

    return { registered: true, count: registeredNames.length, names: registeredNames };
  }

  function wireDeclarativeFinderForm() {
    if (typeof document === "undefined") return;
    var form = document.getElementById("build-finder-form");
    var output = document.getElementById("build-finder-output");
    if (!form) return;

    function highlightRow(platformId) {
      document.querySelectorAll(".platform-row[data-platform]").forEach(function (row) {
        row.classList.toggle("is-highlighted", row.getAttribute("data-platform") === platformId);
      });
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var fd = new FormData(form);
      var platform = String(fd.get("platform") || "macos");
      var need = String(fd.get("need") || "").trim();

      var task = resolvePlatformDownload(platform, need).then(function (result) {
        if (output) {
          if (!result.ok) {
            output.textContent = result.error;
          } else {
            highlightRow(result.platform);
            var urls = Object.keys(result.downloads).map(function (k) {
              return result.downloads[k];
            });
            var firstUrl = urls[0] || (REPO_URL + "/releases");
            var label = result.name + (result.version ? " · v" + result.version : "");
            output.textContent = "";
            var strong = document.createElement("strong");
            strong.textContent = label + " (" + result.architecture + ") — ";
            var link = document.createElement("a");
            link.href = firstUrl;
            link.textContent = "Direct Download ↗";
            link.setAttribute("data-download-platform", result.platform);
            link.setAttribute("data-ui-section", "build_finder");
            output.appendChild(strong);
            output.appendChild(link);
            if (result.shortUrl) {
              var sep = document.createTextNode(" · TV Downloader URL: " + result.shortUrl);
              output.appendChild(sep);
            }
          }
        }
        if (typeof global.__bvTrack === "function") {
          global.__bvTrack("build_finder_submit", {
            platform: result.ok ? result.platform : platform,
            need_query: need || "(none)",
            app_version: result.version || "",
            agent_invoked: event.agentInvoked ? "true" : "false",
            ui_section: "build_finder",
            value: 1
          });
        }
        return result;
      });

      if (event.agentInvoked && typeof event.respondWith === "function") {
        event.respondWith(task);
      }
    });
  }

  // Expose testable helpers without polluting global namespace excessively
  global.__bvWebMcp = {
    register: registerWebMcpTools,
    resolvePlatformDownload: resolvePlatformDownload,
    matchesQuery: matchesQuery,
    stemToken: stemToken
  };

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", function () {
        registerWebMcpTools();
        wireDeclarativeFinderForm();
      });
    } else {
      registerWebMcpTools();
      wireDeclarativeFinderForm();
    }
  }
})(typeof window !== "undefined" ? window : globalThis);
