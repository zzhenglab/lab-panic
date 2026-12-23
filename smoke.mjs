import { launchBrowser } from "./browser-test.mjs";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const browser = await launchBrowser();
try {
  for (const [width, height, touch] of [
    [1280, 720, false],
    [390, 844, true],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: touch,
      isMobile: touch,
      locale: touch ? "zh-CN" : "en-US",
    });
    page.setDefaultTimeout(12000);
    let errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.status() + " " + r.url());
    });
    const open = process.argv[2] || pathToFileURL("docs/index.html").href;
    await page.goto(open, { waitUntil: "networkidle" });
    const click = async (selector) =>
      page.locator(selector)[touch ? "tap" : "click"]();
    assert.equal(await page.getAttribute("html", "lang"), "en");
    assert.equal(await page.innerText("#learn"), "Learn Robotic Synthesis");
    await click("#help");
    await click("#panel .row button");
    await click("#play");
    await page.waitForSelector(".hot");
    if (touch) {
      await click("#view");
      await page.waitForTimeout(280);
      await click("#view");
      await click("#pause");
      await click("#panel .gold");
    } else {
      await page.keyboard.press("v");
      await page.keyboard.down("w");
      await page.waitForTimeout(1700);
      await page.keyboard.up("w");
      await page.keyboard.press("Space");
      await page.keyboard.press("v");
      await page.keyboard.press("Escape");
      await click("#panel .gold");
    }
    for (let n = 0; n < 13; n++) {
      if (await page.isVisible("#panel .stars")) break;
      await page.waitForFunction(
        () =>
          document.querySelector(".stars") ||
          document.querySelector(".hot:not(.busy)"),
      );
      if (await page.isVisible("#panel .stars")) break;
      const prev = await page.locator("#task").innerText();
      console.log(width, prev.split("\n").join(" "));
      await click(".hot");
      await page.waitForFunction(
        (t) =>
          document.querySelector(".stars") ||
          document.querySelector("#task").innerText !== t,
        prev,
      );
    }
    const result = await page.locator("#panel h2").innerText();
    console.log("Finished", width, result, errors);
    assert.match(await page.locator("#panel small").innerText(), /2\/2/);
    assert.equal(errors.length, 0);
    await click("#panel .gold");
    await page.waitForFunction(() =>
      document.querySelector("#task").innerText.startsWith("02"),
    );
    await page.reload();
    await click("#levels");
    assert.ok(
      (await page.locator('[data-level="0"]').innerText()).includes("★"),
    );
    await page.close();
  }
} finally {
  await browser.close();
}
