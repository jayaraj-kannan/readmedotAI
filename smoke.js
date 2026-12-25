import puppeteer from "puppeteer-core";
import assert from "node:assert/strict";
const browser = await puppeteer.launch({
  executablePath:
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: true,
});
try {
  const p = await browser.newPage();
  p.on("pageerror", (e) => console.log(e.message));
  p.on("response", (r) => {
    if (r.url().endsWith("/api/coach")) console.log("Sarvam", r.status());
  });
  await p.goto("http://localhost:5173", { waitUntil: "networkidle0" });
  for (const width of [1280, 390, 320]) {
    await p.setViewport({ width, height: 900 });
    await p.screenshot({ path: "/tmp/read" + width + ".png" });
    console.log(width, await p.evaluate(() => document.body.scrollWidth));
  }
  const click = async (label) => {
    await p
      .locator("::-p-text(" + label + ")")
      .setTimeout(3000)
      .click();
  };
  await click("Read now");
  await click("Translate");
  await p.waitForSelector("article:not(:empty)");
  await click("Original");
  await p.click('button[aria-label="Next page"]');
  await click("Home");
  await click("Flashcards");
  await click("Tap to reveal");
  await click("Good");
  await click("Scan");
  await p.type('input[placeholder="Book title"]', "Test Book");
  await click("Paste text");
  await p.type("textarea", "A short test passage.");
  await p.$eval("fieldset button.primary", (b) =>
    b.scrollIntoView({ block: "center" }),
  );
  await click("Save and read");
  await p.waitForSelector("article, [role=alert]", { timeout: 45000 });
  console.log(
    await p.evaluate(
      () => document.querySelector("[role=alert]")?.innerText || "Saved",
    ),
  );
  await p.reload({ waitUntil: "networkidle0" });
  assert.ok(
    (await p.evaluate(() => document.body.innerText)).includes("Test Book"),
  );
  console.log("Workflow passed");
  await click("Scan");
  const fixture = await browser.newPage();
  await fixture.setContent("<h1>Reading builds memory.</h1>");
  await fixture.pdf({ path: "/tmp/readme-test.pdf" });
  await fixture.screenshot({ path: "/tmp/readme-test.png" });
  await fixture.close();
  await p.bringToFront();
  p.on("console", (m) => console.log(m.text().slice(0, 150)));
  const picker = await p.$("input[multiple]");
  for (const type of ["png"]) {
    await picker.uploadFile("/tmp/readme-test." + type);
    await p.waitForFunction(
      (n) =>
        document.querySelectorAll("textarea").length === n ||
        document.querySelector("[role=alert]") !== null,
      { timeout: 145000, polling: 200 },
      1,
    );
    console.log(
      await p.evaluate(
        () =>
          document.querySelector("[role=alert]")?.innerText ||
          document.querySelector("textarea:last-of-type")?.value,
      ),
    );
  }
  assert.ok(
    (await p.$$eval("textarea", (els) => els.map((el) => el.value))).every(
      (s) => s.includes("Reading"),
    ),
  );
  assert.equal((await p.$$("textarea")).length, 1);
} finally {
  await browser.close();
}
