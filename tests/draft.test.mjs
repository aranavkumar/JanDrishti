import test from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { draftEndpoint } from "../server/draft.mjs";

async function classify(result, status = 200) {
  const req = Readable.from([Buffer.from([255, 216, 255])]);
  req.method = "POST";
  req.headers = { "content-type": "image/jpeg" };
  const reply = {};
  await draftEndpoint({ GEMINI_API_KEY: "test" }, ["Lighting"], async () =>
    Response.json({ candidates: [{ finishReason: "STOP", content: {
      parts: [{ text: JSON.stringify(result) }],
    } }] }, { status })
  )(req, {
    writeHead(code) { reply.status = code; },
    end(data) { reply.body = JSON.parse(data); },
  });
  return reply;
}

const light = { identified: true, title: "Broken lamp cover", category: "Lighting", description: "The streetlamp cover is cracked." };
test("returns an editable lighting draft", async () => {
  assert.deepEqual(await classify(light), { status: 200, body: light });
});
test("discards invented details when no issue is visible", async () => {
  assert.deepEqual(await classify({ ...light, identified: false }), { status: 200, body: { identified: false } });
});
test("rejects a category outside the report form", async () => {
  assert.equal((await classify({ ...light, category: "Other" })).status, 502);
});
test("handles exhausted quota without a fabricated draft", async () => {
  assert.deepEqual(await classify(null, 429), { status: 429, body: {} });
});
