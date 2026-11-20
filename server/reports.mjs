import { timingSafeEqual, createHash } from "node:crypto";

class RequestError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
function requiredText(value, limit, label) {
  if (typeof value !== "string" || !value.trim() || value.length > limit)
    throw new RequestError(400, `Enter a valid ${label} (up to ${limit} characters).`);
  return value.trim();
}
function readLocation(location) {
  if (location?.source === "manual") return { source: "manual" };
  if (location?.source !== "gps" || !Number.isFinite(location.latitude) || Math.abs(location.latitude) > 90 ||
      !Number.isFinite(location.longitude) || Math.abs(location.longitude) > 180 ||
      !Number.isFinite(location.accuracy) || location.accuracy < 0)
    throw new RequestError(400, "Capture a valid GPS pin or enter the location manually.");
  return {source:"gps", latitude:location.latitude, longitude:location.longitude, accuracy:location.accuracy};
}
async function readBody(req) {
  if (req.headers["content-type"]?.split(";")[0] !== "application/json")
    throw new RequestError(415, "Send a JSON report.");
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 4_000_000) throw new RequestError(413, "The report photo is too large.");
    chunks.push(chunk);
  }
  try {
    const body = JSON.parse(Buffer.concat(chunks).toString());
    if (body && typeof body === "object" && !Array.isArray(body)) return body;
  } catch {}
  throw new RequestError(400, "Invalid report data.");
}
function localOfficer(req) {
  return ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(req.socket.remoteAddress) &&
    /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host || "");
}
function officerAllowed(req, key) {
  if (!key) return localOfficer(req);
  const digest = value => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(req.headers.authorization || ""), digest("Bearer " + key));
}

export function reportHandler({store, samples, stages, categories, officerKey, allowLocalOfficer = false}) {
  const canEdit = req => officerKey ? officerAllowed(req, officerKey) : allowLocalOfficer && localOfficer(req);
  function send(res, status, body) {
    res.writeHead(status, {"Content-Type":"application/json","Cache-Control":"no-store"});
    res.end(JSON.stringify(body));
  }
  function create(id, body) {
    if (!categories.includes(body.category)) throw new RequestError(400, "Choose a report category.");
    const location = readLocation(body.location);
    const now = new Date().toISOString();
    const issue = {
      id, title:requiredText(body.title,90,"title"), description:requiredText(body.description,4000,"description"),
      impact:requiredText(body.impact,4000,"community impact"), category:body.category, location,
      area:location.source === "gps" ? "GPS pin" : requiredText(body.area,300,"location"),
      status:stages[0], team:"Ward intake", supporters:1, version:1, createdAt:now, updatedAt:now,
    };
    let evidence = null;
    if (body.photo === "/art/road.jpg") issue.photo = body.photo;
    else if (body.photo != null) {
      if (typeof body.photo !== "string" || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(body.photo))
        throw new RequestError(400, "Choose a valid photo.");
      evidence = Buffer.from(body.photo.split(",")[1],"base64");
      if (evidence[0] !== 255 || evidence[1] !== 216) throw new RequestError(400, "Invalid JPEG photo.");
    }
    if (evidence) issue.photo = "/api/reports/" + id + "/photo";
    if (location.source === "manual") issue.point = samples.find(item => item.area === issue.area)?.point;
    return {issue, evidence};
  }
  function update(issue, body) {
    if (!issue) throw new RequestError(404, "Report not found.");
    if (issue.version !== body.version) throw new RequestError(409, "Another officer updated this report. Reopen it to review the latest changes.");
    if (!stages.includes(body.status)) throw new RequestError(400, "Choose a valid stage.");
    issue.team = requiredText(body.team,100,"responsible team");
    if (typeof body.officerNote !== "string" || body.officerNote.length > 1000) throw new RequestError(400, "Use up to 1,000 characters for the citizen update.");
    Object.assign(issue, {status:body.status, officerNote:body.officerNote.trim(), version:issue.version+1, updatedAt:new Date().toISOString()});
    return issue;
  }
  return async function handle(req, res, pathname = req.url.split("?")[0]) {
    try {
      const path = pathname || "/";
      if (req.headers.origin && !["http://"+req.headers.host,"https://"+req.headers.host].includes(req.headers.origin))
        throw new RequestError(403, "Open JanDrishti to access reports.");
      if (path === "/access" && req.method === "GET")
        return send(res,200,{officer:canEdit(req),configured:!!officerKey});
      if (path === "/" && req.method === "GET") {
        return send(res,200,await store.list());
      }
      if (path === "/" && req.method === "POST") {
        const body = await readBody(req);
        if (typeof body.requestId !== "string" || !/^[a-f0-9]{32}$/i.test(body.requestId))
          throw new RequestError(400, "Invalid submission reference.");
        return send(res,201,await store.create(body.requestId, id => create(id, body)));
      }
      const match = /^\/JD-(\d+)(\/photo)?$/.exec(path);
      if (match && match[2] && req.method === "GET") {
        const evidence = await store.photo(Number(match[1]));
        if (!evidence) throw new RequestError(404,"Photo not found.");
        res.writeHead(200, {"Content-Type":"image/jpeg","X-Content-Type-Options":"nosniff","Cache-Control":"private, max-age=86400"});
        return res.end(evidence);
      }
      if (match && !match[2] && req.method === "PATCH") {
        if (!canEdit(req)) throw new RequestError(403,"Officer access is required.");
        const body = await readBody(req);
        return send(res,200,await store.update(Number(match[1]), issue => update(issue, body)));
      }
      throw new RequestError(404,"Unknown report endpoint.");
    } catch (err) { send(res,err.status || 500,{error:err.status ? err.message : "The report service is unavailable. Try again."}); }
  };
}
