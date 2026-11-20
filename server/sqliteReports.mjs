import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { reportHandler } from "./reports.mjs";

export function reportService({filename, samples, ...options}) {
  mkdirSync(dirname(filename), {recursive:true});
  const db = new DatabaseSync(filename);
  db.exec(`PRAGMA busy_timeout=5000;
    PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS reports (
      number INTEGER PRIMARY KEY, request_id TEXT UNIQUE, record TEXT NOT NULL, evidence BLOB
    );`);
  const seed = db.prepare("INSERT OR IGNORE INTO reports(number,record) VALUES(?,?)");
  for (const issue of samples) seed.run(Number(issue.id.slice(3)), JSON.stringify({...issue, sample:true, version:1}));
  const get = db.prepare("SELECT record FROM reports WHERE number=?");
  const save = db.prepare("UPDATE reports SET record=? WHERE number=?");
  function transaction(fn) {
    db.exec("BEGIN IMMEDIATE");
    try { const result = fn(); db.exec("COMMIT"); return result; }
    catch (err) { db.exec("ROLLBACK"); throw err; }
  }
  const store = {
    list: () => db.prepare("SELECT record FROM reports ORDER BY number DESC").all().map(row => JSON.parse(row.record)),
    photo: number => db.prepare("SELECT evidence FROM reports WHERE number=?").get(number)?.evidence,
    create: (requestId, submit) => transaction(() => {
      const prior = db.prepare("SELECT record FROM reports WHERE request_id=?").get(requestId);
      if (prior) return JSON.parse(prior.record);
      const number = db.prepare("INSERT INTO reports(request_id,record) VALUES(?,'{}')").run(requestId).lastInsertRowid;
      const {issue, evidence} = submit("JD-" + number);
      db.prepare("UPDATE reports SET record=?,evidence=? WHERE number=?").run(JSON.stringify(issue), evidence, number);
      return issue;
    }),
    update: (number, edit) => transaction(() => {
      const row = get.get(number);
      const issue = edit(row && JSON.parse(row.record));
      save.run(JSON.stringify(issue), number);
      return issue;
    }),
  };
  return {handle:reportHandler({store, samples, allowLocalOfficer:true, ...options}), close:() => db.close()};
}
