import test from "node:test";
import assert from "node:assert/strict";
import { grade, recall } from "./study.js";
test("interval ladder and reset", () => {
  let p = {};
  for (const n of [1, 3, 7, 14, 30, 30]) {
    p = grade(p, 2, 0);
    assert.equal(p.due, n * 86400000);
  }
  assert.equal(grade(p, 0, 0).due, 600000);
  assert.equal(grade({}, 3, 0).due, 3 * 86400000);
});
test("insufficient practice and weighted score", () => {
  assert.equal(recall([]), "—");
  const rows = ["Quiz", "Review", "Teach", "Delayed"].map((kind, id) => ({
    kind,
    id,
    score: [80, 90, 85, 70][id],
  }));
  assert.equal(recall(rows), "82%");
  assert.equal(recall(rows.slice(0, 2)), "—");
});
import { segments } from "./speech.js";
test("long Sarvam passages retain every word and respect the chunk limit", () => {
  const text = "தமிழில் படிப்போம். Read and remember! ".repeat(250).trim();
  const chunks = segments(text);
  assert.ok(chunks.length > 1 && chunks.every((s) => s.length <= 1800));
  assert.equal(chunks.join(" "), text);
  assert.equal(segments("🙂".repeat(1300)).join(""), "🙂".repeat(1300));
});
