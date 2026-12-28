interface Env {
  ASSETS: Fetcher;
}

const SITE_ORIGIN = "https://blurryvision.app";
const UPSTREAM_PAGES = "https://altoption.github.io/blurryvision-app";
const REPO_URL = "https://github.com/altoption/blurryvision-app";
const MCP_PROTOCOL = "2025-03-26";

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, MCP-Protocol-Version, Mcp-Session-Id",
};

function stemToken(word: string): string {
  const w = String(word || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  if (w.length < 5) return w;
  if (w.endsWith("ing") && w.length >= 6) return w.slice(0, -3);
  if (w.endsWith("ed") && w.length >= 5) return w.slice(0, -2);
  if (w.endsWith("es") && w.length >= 5) return w.slice(0, -2);
  if (w.endsWith("s") && w.length >= 5) return w.slice(0, -1);
  return w;
}

function matchesQuery(haystack: string, query: string): boolean {
  const qTokens = String(query || "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map(stemToken);
  if (!qTokens.length) return true;
  const hRaw = String(haystack || "").toLowerCase();
  const hTokens = hRaw.split(/[^a-z0-9]+/).filter(Boolean).map(stemToken);
  return qTokens.every(
    (qt) => hRaw.includes(qt) || hTokens.some((ht) => ht.includes(qt) || qt.includes(ht))
  );
}

function normalizePlatform(input: string): string {
  const raw = String(input || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  if (["mac", "macos", "osx", "apple", "dmg"].includes(raw)) return "macos";
  if (["win", "windows", "win64", "exe"].includes(raw)) return "windows";
  if (["fire", "firetv", "fireos", "amazon"].includes(raw)) return "firetv";
  if (["android", "androidtv", "googletv", "shield", "bravia"].includes(raw)) return "androidtv";
  return raw;
}

async function fetchLiveJson<T>(env: Env, path: string, reqUrl: string): Promise<T> {
  try {
    const upstream = await fetch(`${UPSTREAM_PAGES}${path}`, {
      cf: { cacheTtl: 60, cacheEverything: true },
    });
    if (upstream.ok) {
      return (await upstream.json()) as T;
    }
  } catch {
    // Fall back to bundled static asset
  }
  const fallback = await env.ASSETS.fetch(new Request(new URL(path, reqUrl)));
  if (!fallback.ok) throw new Error(`Unable to load ${path}`);
  return (await fallback.json()) as T;
}

async function fetchAssetText(env: Env, path: string, reqUrl: string): Promise<string> {
  const resp = await env.ASSETS.fetch(new Request(new URL(path, reqUrl)));
  if (!resp.ok) throw new Error(`Resource not found: ${path}`);
  return resp.text();
}

const MCP_TOOLS = [
  {
    name: "get_latest_release",
    description:
      "Get the current BlurryVision preview version, release and 30-day expiry dates, and direct download URLs for macOS, Windows, Amazon Fire TV, and Android TV.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, idempotentHint: true, destructiveHint: false, openWorldHint: false },
  },
  {
    name: "get_platform_download",
    description:
      "Get exact BlurryVision download URLs, permanent short URLs, architecture specs, and highlights for macos, windows, firetv, or androidtv.",
    inputSchema: {
      type: "object",
      properties: {
        platform: { type: "string", enum: ["macos", "windows", "firetv", "androidtv"] },
      },
      required: ["platform"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, idempotentHint: true, destructiveHint: false, openWorldHint: false },
  },
  {
    name: "list_releases",
    description: "List BlurryVision preview releases and changelog notes with optional keyword filter.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string" },
        limit: { type: "integer", minimum: 1, maximum: 20 },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, idempotentHint: true, destructiveHint: false, openWorldHint: false },
  },
  {
    name: "list_features",
    description: "Filter BlurryVision features across desktop, web (:8090 TV Content Manager companion), and tv surfaces.",
    inputSchema: {
      type: "object",
      properties: {
        surface: { type: "string", enum: ["all", "desktop", "web", "tv"] },
        query: { type: "string" },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, idempotentHint: true, destructiveHint: false, openWorldHint: false },
  },
  {
    name: "get_tv_install_guide",
    description: "Return step-by-step installation and :8090 TV Content Manager setup instructions for firetv, androidtv, tv-manager (alias web-studio), or adb.",
    inputSchema: {
      type: "object",
      properties: {
        topic: { type: "string", enum: ["firetv", "androidtv", "tv-manager", "web-studio", "adb"] },
      },
      required: ["topic"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, idempotentHint: true, destructiveHint: false, openWorldHint: false },
  },
];

const MCP_RESOURCES = [
  { uri: `${SITE_ORIGIN}/llms.txt`, name: "BlurryVision LLM Index", mimeType: "text/markdown" },
  { uri: `${SITE_ORIGIN}/llms-full.txt`, name: "BlurryVision Full Site Markdown", mimeType: "text/markdown" },
  { uri: `${SITE_ORIGIN}/latest.json`, name: "Latest Release Manifest", mimeType: "application/json" },
  { uri: `${SITE_ORIGIN}/data/releases.json`, name: "Release History Feed", mimeType: "application/json" },
  { uri: `${SITE_ORIGIN}/agent-catalog.json`, name: "Structured Product Catalog", mimeType: "application/json" },
];

function rpcResult(id: unknown, result: unknown): Response {
  return new Response(JSON.stringify({ jsonrpc: "2.0", id, result }), {
    status: 200,
    headers: { "Content-Type": "application/json; charset=utf-8", ...CORS_HEADERS },
  });
}

function rpcError(id: unknown, code: number, message: string, status = 200): Response {
  return new Response(JSON.stringify({ jsonrpc: "2.0", id, error: { code, message } }), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...CORS_HEADERS },
  });
}

async function handleMcp(request: Request, env: Env): Promise<Response> {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (request.method === "GET") {
    return new Response(JSON.stringify({ error: "Method Not Allowed. Send JSON-RPC 2.0 POST requests to /mcp." }), {
      status: 405,
      headers: { Allow: "POST, OPTIONS", "Content-Type": "application/json; charset=utf-8", ...CORS_HEADERS },
    });
  }
  if (request.method !== "POST") {
    return new Response(null, { status: 405, headers: { Allow: "POST, OPTIONS", ...CORS_HEADERS } });
  }

  let body: { jsonrpc?: string; id?: unknown; method?: string; params?: Record<string, unknown> };
  try {
    body = await request.json();
  } catch {
    return rpcError(null, -32700, "Parse error", 400);
  }

  const { id = null, method, params = {} } = body || {};

  if (method === "notifications/initialized") {
    return new Response(null, { status: 202, headers: CORS_HEADERS });
  }
  if (method === "ping") {
    return rpcResult(id, {});
  }
  if (method === "initialize") {
    return rpcResult(id, {
      protocolVersion: MCP_PROTOCOL,
      serverInfo: { name: "blurryvision-mcp", version: "1.0.0" },
      capabilities: { tools: { listChanged: false }, resources: { listChanged: false } },
    });
  }
  if (method === "tools/list") {
    return rpcResult(id, { tools: MCP_TOOLS });
  }
  if (method === "resources/list") {
    return rpcResult(id, { resources: MCP_RESOURCES });
  }
  if (method === "resources/read") {
    const uri = String(params.uri || "");
    const match = MCP_RESOURCES.find((r) => r.uri === uri);
    if (!match) return rpcError(id, -32602, `Unknown resource URI: ${uri}`);
    const path = new URL(uri).pathname;
    const text =
      path === "/latest.json" || path === "/data/releases.json"
        ? JSON.stringify(await fetchLiveJson(env, path, request.url), null, 2)
        : await fetchAssetText(env, path, request.url);
    return rpcResult(id, { contents: [{ uri, mimeType: match.mimeType, text }] });
  }
  if (method === "tools/call") {
    const toolName = String(params.name || "");
    const args = (params.arguments || {}) as Record<string, unknown>;
    const catalog = JSON.parse(await fetchAssetText(env, "/agent-catalog.json", request.url));
    let payload: unknown;

    if (toolName === "get_latest_release") {
      const latest = await fetchLiveJson<Record<string, unknown>>(env, "/latest.json", request.url);
      payload = {
        ok: true,
        ...latest,
        downloadPageUrl: `${SITE_ORIGIN}/`,
        checksumsUrl: latest.version
          ? `${REPO_URL}/releases/download/v${encodeURIComponent(String(latest.version))}/checksums.txt`
          : `${REPO_URL}/releases`,
        shortUrls: {
          firetv: `${SITE_ORIGIN}/firetv/`,
          androidtv: `${SITE_ORIGIN}/androidtv/`,
        },
        policy: catalog.policy,
      };
    } else if (toolName === "get_platform_download") {
      const pid = normalizePlatform(String(args.platform || ""));
      const plat = (catalog.platforms || []).find((p: { id: string }) => p.id === pid);
      if (!plat) {
        payload = { ok: false, error: "Unknown platform. Choose one of: macos, windows, firetv, androidtv." };
      } else {
        const latest = await fetchLiveJson<{ version?: string; releasedAt?: string; expiresAt?: string; assets?: Record<string, string> }>(
          env,
          "/latest.json",
          request.url
        );
        const downloads: Record<string, string> = {};
        for (const k of plat.assetKeys || []) {
          if (latest.assets?.[k]) downloads[k] = latest.assets[k];
        }
        payload = {
          ok: true,
          version: latest.version || null,
          releasedAt: latest.releasedAt || null,
          expiresAt: latest.expiresAt || null,
          platform: plat.id,
          name: plat.name,
          architecture: plat.arch,
          credentialVault: plat.credentialVault,
          downloads,
          shortUrl: plat.shortUrl || null,
          installGuide: plat.installGuide || null,
          highlights: plat.highlights || [],
          policy: catalog.policy,
        };
      }
    } else if (toolName === "list_releases") {
      const q = String(args.query || "").trim();
      const limit = Number.isFinite(Number(args.limit)) ? Math.max(1, Math.min(20, Number(args.limit))) : 5;
      const data = await fetchLiveJson<{ releases?: Array<Record<string, unknown>> }>(env, "/data/releases.json", request.url);
      const filtered = (data.releases || [])
        .filter((r) => matchesQuery([r.tag, r.version, r.notes].join(" "), q))
        .slice(0, limit);
      payload = { ok: true, query: q || null, totalMatched: filtered.length, releases: filtered };
    } else if (toolName === "list_features") {
      const surface = String(args.surface || "all").toLowerCase();
      const q = String(args.query || "").trim();
      const items = (catalog.features || []).filter((f: { surface: string; title: string; summary: string; keywords?: string[] }) => {
        const sOk = surface === "all" || f.surface === "all" || f.surface === surface;
        return sOk && matchesQuery([f.title, f.summary, (f.keywords || []).join(" ")].join(" "), q);
      });
      payload = { ok: true, surface, query: q || null, count: items.length, features: items };
    } else if (toolName === "get_tv_install_guide") {
      const rawTopic = String(args.topic || "firetv").toLowerCase();
      const topic = rawTopic === "web-studio" ? "tv-manager" : rawTopic;
      const guide = catalog.tvInstallGuides?.[topic] || catalog.tvInstallGuides?.["web-studio"];
      payload = guide
        ? { ok: true, topic, ...guide }
        : { ok: false, error: "Unknown topic. Choose one of: firetv, androidtv, tv-manager, adb." };
    } else {
      return rpcError(id, -32601, `Unknown tool: ${toolName}`);
    }

    return rpcResult(id, {
      content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
      structuredContent: payload,
      isError: false,
    });
  }

  return rpcError(id, -32601, `Method not found: ${String(method || "")}`);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === "/mcp") {
      return handleMcp(request, env);
    }

    // Live release manifests synced automatically from altoption/blurryvision-app releases
    if (path === "/latest.json" || path === "/data/releases.json") {
      try {
        const data = await fetchLiveJson<Record<string, unknown>>(env, path, request.url);
        if (path === "/latest.json") {
          data.downloadPageUrl = `${SITE_ORIGIN}/`;
        }
        return new Response(JSON.stringify(data, null, 2), {
          status: 200,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "public, max-age=60",
            "Access-Control-Allow-Origin": "*",
          },
        });
      } catch {
        return env.ASSETS.fetch(request);
      }
    }

    // Direct 302 APK redirects for Fire TV Downloader & Android TV browsers
    if (path === "/firetv" || path === "/firetv/" || path === "/androidtv" || path === "/androidtv/") {
      const isFire = path.startsWith("/firetv");
      try {
        const latest = await fetchLiveJson<{ assets?: Record<string, string> }>(env, "/latest.json", request.url);
        const target = isFire ? latest.assets?.fireTvApk : latest.assets?.androidTvApk;
        if (target) {
          return Response.redirect(target, 302);
        }
      } catch {
        // Fall back to static HTML redirect page
      }
      return env.ASSETS.fetch(request);
    }

    return env.ASSETS.fetch(request);
  },
};
