import { blobReports } from "../server/blobReports.mjs";
import { reportHandler } from "../server/reports.mjs";
import categories from "../src/categories.json" with { type: "json" };
import samples from "../src/samples.json" with { type: "json" };
import stages from "../src/stages.json" with { type: "json" };

const handle = reportHandler({
  store: blobReports(samples),
  samples,
  categories,
  stages,
  officerKey: process.env.JANDRISHTI_OFFICER_KEY,
});

export default function handler(req, res) {
  const url = new URL(req.url, "http://localhost");
  const prefix = "/api/reports";
  const path = url.pathname === prefix || url.pathname.startsWith(prefix + "/")
    ? url.pathname.slice(prefix.length)
    : "/" + (url.searchParams.get("reportPath") || "");
  return handle(req, res, path);
}
