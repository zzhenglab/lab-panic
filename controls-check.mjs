import { launchBrowser } from "./browser-test.mjs";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const browser = await launchBrowser();
try {
  const url = process.argv[2] || pathToFileURL("docs/index.html").href;
  const errors = [];
  for (const mobile of [true, false]) {
    const page = await browser.newPage({
      viewport: mobile
        ? { width: 320, height: 568 }
        : { width: 1280, height: 720 },
      isMobile: mobile,
      hasTouch: mobile,
      locale: "zh-CN",
    });
    page.setDefaultTimeout(12000);
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem("lp-web-1-lang", "zh"));
    await page.goto(url);
    assert.equal(await page.locator("#lang").count(), 0);
    assert.equal(await page.innerText("#play"), "Play now");
    const task = async (name) =>
      page.waitForFunction(
        (v) => document.querySelector("#task").innerText.includes(v),
        name,
      );
    const press = async () =>
      mobile ? page.tap(".hot") : page.keyboard.press("Enter");
    if (mobile) await page.tap("#play");
    else await page.keyboard.press("Enter");
    await task("Pick up");
    await press();
    if (mobile) await page.setViewportSize({ width: 568, height: 320 });
    await task("Load");
    await press();
    await task("Wait");
    if (mobile) await page.setViewportSize({ width: 360, height: 640 });
    await task("Collect");
    if (mobile) await page.tap("#action");
    else await page.keyboard.press("Space");
    await task("Deliver");
    await press();
    await task("1/2");
    if (mobile && process.env.LP_ENGINE !== "webkit") {
      await page.tap("#view");
      const input = await page.context().newCDPSession(page);
      const pad = await page.locator("#pad").boundingBox();
      await input.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [
          { x: pad.x + pad.width / 2, y: pad.y + pad.height * 0.15 },
        ],
      });
      await page.waitForSelector("#action.available");
      await input.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      await page.waitForFunction(
        () => !document.querySelector("#knob").style.transform,
      );
      await page.tap("#action");
      await task("Load");
      await page.tap("#view");
      console.log("Touch joystick, release and first-person pickup passed");
    }
    await page.keyboard.press("Escape");
    await page.locator("#panel .row button").last().click();
    if (mobile) await page.tap("#learn");
    else await page.click("#learn");
    await page.waitForSelector("#cameraTip");
    assert(
      (await page.innerText("#cameraTip")).includes(mobile ? "Tap" : "Press"),
    );
    await page.click("#toPlate");
    assert.match(await page.innerText("#plateTitle"), /Train/);
    await page.keyboard.press("Escape");
    await page.waitForSelector("#play:visible");
    await page.close();
    console.log(
      mobile
        ? "Phone rotation, pickup and delivery passed"
        : "Keyboard station selection and delivery passed",
    );
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
