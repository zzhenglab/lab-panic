import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    locale: "en-US",
  });
  p.setDefaultTimeout(50000);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e);
    console.log(e.message);
  });
  await p.goto(process.argv[2] || pathToFileURL("docs/index.html").href);
  await p.tap("#play");
  await p.waitForSelector("#stats strong");
  await p.keyboard.down("w");
  const snap = async (label) => {
    if (process.env.LP_SHOTS)
      await p.screenshot({
        path: process.env.LP_SHOTS + label + ".jpg",
        quality: 91,
      });
  };
  await p.waitForSelector("#stats.half .clockCall");
  console.log(await p.innerText("#stats"));
  await snap("half");
  await p.tap("#pause");
  const t = await p.innerText("#stats");
  await p.waitForTimeout(1300);
  assert.equal(await p.innerText("#stats"), t);
  await p.getByText("Resume", { exact: true }).click();
  for (const cue of ["10 seconds!", "5", "4", "3", "2", "1"]) {
    await p.waitForFunction(
      (v) => document.querySelector("#game.rush .clockCall")?.textContent === v,
      cue,
    );
    console.log(cue);
    if (cue === "5") await snap("five");
  }
  await p.waitForSelector(".stars");
  await p.getByText("Try again", { exact: true }).click();
  await p.waitForSelector("#stats:not(.half) strong");
  assert.equal(await p.locator(".clockCall").count(), 0);
  assert.equal(errors.length, 0);
  console.log("Timer and reset passed");
} finally {
  await b.close();
}
