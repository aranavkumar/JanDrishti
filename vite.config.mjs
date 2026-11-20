import { defineConfig, loadEnv } from "vite";
import { resolve } from "node:path";
import { liveToken } from "./server/live.mjs";
import { reportService } from "./server/sqliteReports.mjs";
import categories from "./src/categories.json";
import samples from "./src/samples.json";
import stages from "./src/stages.json";
import { draftEndpoint } from "./server/draft.mjs";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ["GEMINI_", "JANDRISHTI_"]);
  const configure = (server) => {
    const reports = reportService({
      filename: env.JANDRISHTI_REPORT_DB || resolve(".jandrishti/reports.sqlite"),
      officerKey: env.JANDRISHTI_OFFICER_KEY, samples, categories, stages,
    });
    server.httpServer?.once("close", reports.close);
    server.middlewares.use("/api/reports", reports.handle);
    server.middlewares.use("/api/live-token", liveToken(env));
    server.middlewares.use("/api/report-draft", draftEndpoint(env, categories));
  };
  return {
    build: { rollupOptions: { input: { citizen: resolve("index.html"), officer: resolve("officer/index.html") } } },
    server: { fs: { deny: [".env", ".env.*", "*.{crt,pem}", "**/.git/**", "**/.jandrishti/**", "**/*.sqlite*"] } },
    plugins: [{ name: "jandrishti-api", configureServer: configure, configurePreviewServer: configure }],
  };
});
