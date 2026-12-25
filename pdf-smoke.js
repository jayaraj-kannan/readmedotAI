import puppeteer from "puppeteer-core";
import assert from "node:assert/strict";
import fs from "node:fs";
const browser = await puppeteer.launch({
  executablePath:
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: true,
});
const p = await browser.newPage();
try {
  const fixture = await browser.newPage();
  await fixture.setContent(
    Array.from(
      { length: 12 },
      (_, i) =>
        '<h1 style="break-before:page">Page ' +
        (i + 1) +
        ". Reading builds memory. Practice a little every day.</h1>",
    ).join(""),
  );
  const pdf = Buffer.from(await fixture.pdf());
  const offset = pdf.lastIndexOf("startxref");
  const file = "/tmp/Reading lessons.pdf";
  fs.writeFileSync(
    file,
    Buffer.concat([
      pdf.subarray(0, offset),
      Buffer.alloc(21 * 1024 * 1024, 32),
      pdf.subarray(offset),
    ]),
  );
  await fixture.close();
  await p.setViewport({ width: 390, height: 845 });
  let calls = [];
  p.on("pageerror", (e) => console.log(e.message));
  p.on("request", (r) => {
    if (r.url().endsWith("/api/coach")) {
      const data = JSON.parse(r.postData());
      if (!data.enabled) {
        calls.push(
          data.speak
            ? "tts"
            : data.image
              ? "ocr"
              : data.language?.startsWith("Tanglish") || data.translate
                ? "translate"
                : "chat",
        );
        console.log("Request", calls.at(-1));
      }
    }
  });
  if (!process.env.LIVE_SARVAM) {
    await p.setRequestInterception(true);
    p.on("request", (request) => {
      if (!request.url().endsWith("/api/coach")) return request.continue();
      const data = JSON.parse(request.postData());
      const wav = Buffer.alloc(32044);
      wav.write("RIFF");
      wav.writeUInt32LE(32036, 4);
      wav.write("WAVEfmt ", 8);
      wav.writeUInt32LE(16, 16);
      wav.writeUInt16LE(1, 20);
      wav.writeUInt16LE(1, 22);
      wav.writeUInt32LE(8000, 24);
      wav.writeUInt32LE(16000, 28);
      wav.writeUInt16LE(2, 32);
      wav.writeUInt16LE(16, 34);
      wav.write("data", 36);
      wav.writeUInt32LE(32000, 40);
      const reply = data.enabled
        ? { enabled: true }
        : data.speak
          ? { audio: wav.toString("base64") }
          : data.image
            ? { ocr: "Reading builds memory." }
            : data.language?.startsWith("Tanglish")
              ? {
                  answer: JSON.stringify({
                    caption: "Padichaa memory improve aagum.",
                    speech: "படிச்சா memory improve ஆகும்.",
                  }),
                }
              : data.translate
                ? { answer: "படிப்பது நினைவாற்றலை வளர்க்கிறது." }
                : {
                    answer: JSON.stringify({
                      q: "What builds memory?",
                      a: "Reading.",
                    }),
                  };
      return request.respond({
        contentType: "application/json",
        body: JSON.stringify(reply),
      });
    });
  }
  await p.goto("http://localhost:5173", { waitUntil: "networkidle0" });
  const click = async (name) =>
    p
      .locator("::-p-text(" + name + ")")
      .setTimeout(5000)
      .click();
  const ready = async () => {
    await p.waitForFunction(
      () =>
        (document.querySelector("article")?.innerText &&
          !document.querySelector("[role=status]")) ||
        document.querySelector("[role=alert]"),
      { timeout: 150000 },
    );
    assert.equal(await p.$("[role=alert]"), null);
  };
  await p.setViewport({ width: 1280, height: 850 });
  await click("Read now");
  await p.click('button[aria-label="Next page"]');
  assert.equal(await p.$eval("input[name=jump]", (el) => el.value), "2");
  await p.click('button[aria-label="Previous page"]');
  assert.equal(await p.$eval("input[name=jump]", (el) => el.value), "1");
  await p.screenshot({ path: "/tmp/read-desktop.png" });
  await p.setViewport({ width: 390, height: 845 });
  await click("Scan");
  await (await p.$("input[multiple]")).uploadFile(file);
  await p.waitForFunction(() => document.body.innerText.includes("12 pages"), {
    timeout: 10000,
  });
  assert.equal(calls.length, 0);
  await click("Save and read");
  await p.waitForSelector(".picture img");
  await p.click('button[aria-label="Zoom in"]');
  await p.waitForSelector(".sheet.zoom");
  await p.click('button[aria-label="Fit page"]');
  await p.screenshot({ path: "/tmp/read-page.png" });
  await ready();
  assert.equal(calls.filter((c) => c === "ocr").length, 1);
  await p.reload({ waitUntil: "networkidle0" });
  await click("Read now");
  await ready();
  await p.$eval("input[name=jump]", (el) => (el.value = "12"));
  await click("Go");
  await ready();
  assert.equal(calls.filter((c) => c === "ocr").length, 2);
  const listen = async () => {
    await click("Listen");
    await p.waitForFunction(() => document.body.innerText.includes("Pause"), {
      timeout: 40000,
    });
    await p.waitForSelector(".spoken");
    await p.screenshot({ path: "/tmp/read-sound.png" });
    await click("Pause");
    await click("Resume");
    await p.click("button[aria-label=Stop]");
  };
  await p.waitForSelector(".picture img");
  await p.click('button[aria-label="Zoom in"]');
  const original = await p.$(".picture img");
  await click("Translate");
  await p.waitForSelector(".translation", { timeout: 45000 });
  assert.ok(
    await original.evaluate(
      (el) => el === document.querySelector(".picture img"),
    ),
  );
  await p.waitForSelector(".sheet.zoom img", { timeout: 2000 });
  assert.match(await p.$eval(".translation", (el) => el.innerText), /Tanglish/);
  await listen();
  assert.equal(calls.filter((c) => c === "tts").length, 1);
  calls = [];
  await p.reload({ waitUntil: "networkidle0" });
  await click("Read now");
  await ready();
  assert.equal(await p.$eval("input[name=jump]", (el) => el.value), "12");
  await click("Translate");
  await p.waitForSelector(".translation");
  await listen();
  assert.deepEqual(calls, []);
  const keys = () =>
    p.evaluate(
      () =>
        new Promise((resolve) => {
          const db = indexedDB.open("readme-library");
          db.onsuccess = () => {
            const r = db.result
              .transaction("library")
              .objectStore("library")
              .getAllKeys();
            r.onsuccess = () => resolve(r.result.filter(Array.isArray));
          };
        }),
    );
  const stored = await keys();
  assert.ok(stored.some((k) => k[1] === "pdf"));
  assert.ok(stored.some((k) => k[2] === "audio" && k[1].endsWith(":12")));
  await click("Manage book");
  p.once("dialog", (dialog) => dialog.accept());
  await click("Delete book");
  await p.waitForSelector("input[type=search]");
  assert.deepEqual(await keys(), []);
  console.log("Deletion passed");
  console.log(
    "Passed: saved PDF, lazy pages, translation, audio replay after reload without Sarvam",
  );
} catch (e) {
  console.log(await p.evaluate(() => document.body.innerText.slice(0, 400)));
  throw e;
} finally {
  await browser.close();
}
