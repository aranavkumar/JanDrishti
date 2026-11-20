import test from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { reportService } from "../server/sqliteReports.mjs";
import samples from "../src/samples.json" with {type:"json"};
import stages from "../src/stages.json" with {type:"json"};
import categories from "../src/categories.json" with {type:"json"};

async function call(service, url, method="GET", body, headers={}) {
  const req = Readable.from(body ? [Buffer.from(JSON.stringify(body))] : []);
  Object.assign(req, {url, method, headers:{host:"localhost","content-type":"application/json", ...headers}, socket:{remoteAddress:"127.0.0.1"}});
  const result = {};
  await service.handle(req,{
    writeHead(status,headers){Object.assign(result,{status,headers});},
    end(value){result.body = result.headers["Content-Type"]==="application/json" ? JSON.parse(value) : value;},
  });
  return result;
}
test("reports, pin precision, evidence and officer changes survive restart", async t => {
  const dir = mkdtempSync(join(tmpdir(),"jd-reports-test-"));
  const options = {filename:join(dir,"db.sqlite"), officerKey:"test-key", samples, stages, categories};
  let service = reportService(options);
  t.after(()=>{service.close();rmSync(dir,{recursive:true,force:true});});
  const location = {source:"gps",latitude:0,longitude:-77.2091234567,accuracy:5.2};
  const submission = {requestId:crypto.randomUUID().replaceAll("-",""),location,category:"Roads",title:"Broken pavement",description:"Uneven paving.",impact:"Trips pedestrians.",photo:"data:image/jpeg;base64,/9j/2Q=="};
  const {body:issue,status} = await call(service,"/","POST",submission);
  assert.equal(status,201); assert.deepEqual(issue.location,location);
  assert.equal(issue.area,"GPS pin"); assert.equal(issue.status,"Recorded");
  assert.equal((await call(service,"/","POST",submission)).body.id, issue.id);
  assert.equal((await call(service,"/")).body.length,samples.length+1);
  const edit = {version:issue.version,team:"Road maintenance",status:"Assigned",officerNote:"Inspection scheduled."};
  assert.equal((await call(service,"/"+issue.id,"PATCH",edit)).status,403);
  const auth = {authorization:"Bearer test-key"};
  assert.equal((await call(service,"/"+issue.id,"PATCH",edit,auth)).status,200);
  assert.equal((await call(service,"/"+issue.id,"PATCH",edit,auth)).status,409);
  service.close(); service=reportService(options);
  const saved = (await call(service,"/")).body[0];
  assert.equal(saved.team,edit.team); assert.equal(saved.officerNote,edit.officerNote); assert.equal(saved.status,edit.status);
  assert.deepEqual(saved.location,location);
  assert.deepEqual(Buffer.from((await call(service,"/"+issue.id+"/photo")).body),Buffer.from([255,216,255,217]));
  const invalid = {...submission,requestId:crypto.randomUUID().replaceAll("-",""),location:{...location,latitude:91}};
  assert.equal((await call(service,"/","POST",invalid)).status,400);
  const manual = {...submission,requestId:crypto.randomUUID().replaceAll("-",""),photo:undefined,location:{source:"manual"},area:"Gate 3, Gole Market"};
  assert.equal((await call(service,"/","POST",manual)).body.area,manual.area);
  assert.equal((await call(service,"/access")).body.officer,false);
  assert.equal((await call(service,"/access","GET",undefined,auth)).body.officer,true);
});
