import assert from "node:assert/strict";
const base = "http://localhost:5173";
async function call(data) {
  const r = await fetch(base + "/api/coach", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: base },
    body: JSON.stringify({ language: "English", ...data }),
  });
  const json = await r.json();
  if (!r.ok) throw Error(json.error);
  return json;
}
const { audio } = await call({
  speak: "Reading builds memory.",
  code: "en-IN",
});
assert.ok(audio?.length > 500);
const { transcript } = await call({ clip: audio, mime: "audio/wav" });
console.log("Speech round trip", transcript);
assert.ok(transcript?.trim());
const { answer } = await call({
  source: "Reading builds memory.",
  task: "Summarize in five words.",
});
assert.ok(answer?.trim());
console.log("Chat passed");
