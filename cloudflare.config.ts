import { defineConfig, bindings } from "cf/config";
import * as entrypoint from "./worker/index.ts" with { type: "cf-worker" };

export default defineConfig({
  accountId: "6c456e39baef90bc36ca609b3180fffe",
  worker: {
    name: "blurryvision-app",
    compatibilityDate: "2026-12-01",
    entrypoint,
    domains: ["blurryvision.app"],
    assets: {
      htmlHandling: "auto-trailing-slash",
      runWorkerFirst: [
        "/mcp",
        "/latest.json",
        "/data/releases.json",
        "/firetv",
        "/firetv/",
        "/androidtv",
        "/androidtv/",
      ],
    },
    env: {
      ASSETS: bindings.assets(),
    },
    observability: {
      enabled: true,
      logs: { enabled: true },
      traces: { enabled: true },
    },
  },
});
