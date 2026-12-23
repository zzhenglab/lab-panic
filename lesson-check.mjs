import { launchBrowser } from "./browser-test.mjs";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const browser = await launchBrowser();
try {
  for (const [width, height, touch] of [
    [1200, 630, false],
    [390, 844, true],
    [844, 390, true],
  ]) {
    const p = await browser.newPage({
      viewport: { width, height },
      isMobile: touch,
      hasTouch: touch,
    });
    p.setDefaultTimeout(6500);
    let errors = [];
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.log(e.message);
    });
    const snap = async (n) => {
      await p.waitForTimeout(400);
      if (process.env.LP_SHOTS)
        await p.screenshot({
          path: process.env.LP_SHOTS + width + n + ".jpg",
          quality: 92,
        });
    };
    await p.goto(process.argv[2] || pathToFileURL("docs/index.html").href);
    await snap("title");
    await p.click("#learn");
    await snap("sim");
    assert.equal(await p.isVisible("#cameraTip"), true);
    if (touch) await p.tap("#cameraTip");
    else await p.keyboard.press("v");
    await p.waitForSelector("#cameraTip", { state: "hidden" });
    await p.waitForFunction(() =>
      document.querySelector("#nextCamera").textContent.includes("Wrist"),
    );
    await snap("wrist");
    console.log(width, await p.innerText("#objective"));
    await p.click("#mini");
    const use = async (sel, key) =>
      touch ? p.tap(sel) : p.keyboard.press(key);
    const check = async (text) =>
      p.waitForFunction(
        (t) => document.querySelector("#objective").innerText.includes(t),
        text,
      );
    const device =
      touch && !process.env.LP_ENGINE
        ? await p.context().newCDPSession(p)
        : null;
    const hold = async (key, expected) => {
      const box = await p.locator('[data-key="' + key + '"]').boundingBox();
      if (device) {
        await device.send("Input.dispatchTouchEvent", {
          type: "touchStart",
          touchPoints: [
            { x: box.x + box.width / 2, y: box.y + box.height / 2 },
          ],
        });
      } else if (touch) {
        await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await p.mouse.down();
      } else await p.keyboard.down(key.toLowerCase());
      await check(expected);
      if (device)
        await device.send("Input.dispatchTouchEvent", {
          type: "touchEnd",
          touchPoints: [],
        });
      else if (touch) await p.mouse.up();
      else await p.keyboard.up(key.toLowerCase());
    };
    for (let round of [1, 2]) {
      if (round === 2) {
        await use("#grip", "Space");
        await check("Align");
        await use("#align", "g");
      }
      await check("Lower");
      await use("#grip", "Space");
      await check("Lower");
      await hold("F", "Close");
      await use("#grip", "Space");
      await check("Lift");
      await use("#grip", "Space");
      await check("Lift");
      await hold("R", "Align");
      await use("#align", "g");
      await check("Lower");
      await hold("F", "Release");
      await use("#grip", "Space");
      await check("Lift clear of the mixer");
      await hold("R", "Mixing");
      await check("complete");
      console.log(width, round, await p.innerText("#objective"));
    }
    await p.click("#exitLab");
    assert.equal(errors.length, 0);
    await p.close();
  }
} finally {
  await browser.close();
}
