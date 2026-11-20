import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

const source = readFileSync(new URL("../src/quality.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText;
const { assessQuality } = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);

function image(value, width = 768, height = 512) {
  const pixels = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 4;
    const v = typeof value === "function" ? value(x, y) : value;
    pixels.set([v, v, v, 255], i);
  }
  return { pixels, width, height };
}
function check(input, originalWidth, originalHeight) {
  return assessQuality(input.pixels, input.width, input.height, originalWidth, originalHeight);
}
const has = (result, code) => result.issues.some((issue) => issue.code === code);

test("accepts sharp, evenly exposed evidence", () => {
  assert.equal(check(image((x, y) => ((x >> 3) + (y >> 3)) % 2 ? 90 : 170)).accepted, true);
});
test("rejects a flat/indistinct image", () => assert.ok(has(check(image(128)), "blur")));
test("rejects darkness", () => assert.ok(has(check(image(15)), "dark")));
test("rejects washed-out exposure", () => assert.ok(has(check(image(250)), "exposure")));
test("rejects strong light/shadow imbalance", () => {
  assert.ok(has(check(image((x) => x < 480 ? 20 : 235)), "uneven"));
});
test("rejects clipped highlights over a substantial area", () => {
  assert.ok(has(check(image((x, y) => x < 260 ? 255 : (x + y) % 2 ? 90 : 170)), "exposure"));
});
test("does not reject a small bright patch alone", () => {
  assert.equal(check(image((x, y) => x < 35 ? 255 : ((x >> 3) + (y >> 3)) % 2 ? 90 : 170)).accepted, true);
});
test("uses original dimensions for resolution", () => {
  assert.ok(has(check(image(128), 200, 200), "resolution"));
  assert.equal(has(check(image(128), 600, 300), "resolution"), false);
  assert.equal(has(check(image(128), 300, 600), "resolution"), false);
});
test("transparent evidence cannot pass as dark texture", () => {
  const input = image((x, y) => (x + y) % 2 ? 0 : 120);
  for (let i = 3; i < input.pixels.length; i += 4) input.pixels[i] = 0;
  assert.ok(has(check(input), "exposure"));
});
test("invalid pixel buffers fail closed", () => {
  assert.throws(() => assessQuality(new Uint8ClampedArray(4), 768, 512));
});

test("every photo exposes all five metrics with bounded scores matching the decision", () => {
  for (const input of [image(0), image(128), image(255), image((x, y) => ((x >> 3) + (y >> 3)) % 2 ? 90 : 170)]) {
    const result = check(input);
    assert.deepEqual(result.metrics.map(m => m.code), ["blur", "dark", "exposure", "uneven", "resolution"]);
    assert.equal(result.accepted, result.metrics.every(m => m.passed));
    for (const metric of result.metrics) {
      assert.ok(Number.isInteger(metric.score) && metric.score >= 0 && metric.score <= 100);
      assert.equal(metric.passed, metric.score >= 60);
      assert.equal(!metric.passed, has(result, metric.code));
      assert.ok(metric.measurement.length && metric.requirement.length);
    }
  }
});

test("lighting score decreases as a photo becomes darker", () => {
  const scores = [100, 60, 48, 40, 20].map(value => check(image(value)).metrics.find(m => m.code === "dark").score);
  for (let i = 1; i < scores.length; i++) assert.ok(scores[i] <= scores[i - 1]);
  assert.equal(scores[2], 60);
  assert.ok(scores[3] < 60);
});

test("resolution score preserves exact acceptance boundary in both orientations", () => {
  for (const [width, height] of [[600, 300], [300, 600], [599, 300], [600, 299]]) {
    const metric = check(image(128), width, height).metrics.find(m => m.code === "resolution");
    const passed = Math.max(width, height) >= 600 && Math.min(width, height) >= 300;
    assert.equal(metric.passed, passed);
    assert.equal(metric.score, passed ? 60 : 59);
  }
});
