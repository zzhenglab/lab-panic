import { launchBrowser } from "./browser-test.mjs";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const b = await launchBrowser();
try {
  for (const w of [1200, 390, 844]) {
    const mobile = w < 1000;
    const p = await b.newPage({
      viewport: { width: w, height: w === 1200 ? 700 : w === 390 ? 844 : 390 },
      isMobile: mobile,
      hasTouch: mobile,
      locale: w === 844 ? "zh-CN" : "en-US",
    });
    p.setDefaultTimeout(7000);
    const errors = [];
    p.on("pageerror", (e) => {
      console.log(e);
      errors.push(e);
    });
    const click = (sel) => (mobile ? p.tap(sel) : p.click(sel));
    const snap = async (label) => {
      if (process.env.LP_SHOTS)
        await p.screenshot({
          path: process.env.LP_SHOTS + w + label + ".jpg",
          quality: 92,
        });
    };
    await p.goto(
      (process.argv[2] || pathToFileURL("docs/index.html").href) +
        (w === 390 ? "#plate" : "#learn"),
    );
    if (w !== 390) {
      await click("#toPlate");
    }
    await p.waitForTimeout(400);
    assert.match(await p.innerText("#plateTitle"),/Train/);
    await snap("start");
    await click("#run96");
    await p.waitForTimeout(1500);
    await snap("load");
    await p.waitForSelector("#yes96:enabled");
    await snap("rate");
    await click("#cam96");
    await snap("eye");
    await click("#cam96");
    await snap("close");
    const colors = await p
      .locator(".swatch")
      .evaluateAll((els) => els.map((e) => e.textContent));
    await click(colors[0] === colors[1] ? "#yes96" : "#no96");
    await click("#auto96");
    await p.waitForSelector("#run96:visible", { timeout: 30000 });
    await p.waitForTimeout(500);
    console.log(w, await p.innerText("#match96"));
    await snap("report");
    await click("#run96");
    await p.waitForSelector("#run96:visible", { timeout: 25000 });
    await p.waitForTimeout(500);
    console.log(w, await p.innerText("#match96"));
    assert.match(await p.innerText("#match96"), /96 \/ 96/);
    await snap("done");
    await click("#vials");
    await click("#exitLab");
    await p.waitForSelector("#play:visible");
    assert.equal(errors.length, 0);
    await p.close();
  }
} finally {
  await b.close();
}
