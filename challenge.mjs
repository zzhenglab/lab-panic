import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (let level of [2, 3, 6]) {
    const p = await b.newPage({
      viewport:
        level === 2 ? { width: 844, height: 390 } : { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(String(e)));
    await p.goto(
      (process.argv[2] || pathToFileURL("docs/index.html").href) +
        "#round=" +
        level +
        "&score=120",
    );
    p.setDefaultTimeout(9000);
    assert.match(await p.innerText("#play"), /120/);
    await p.tap("#play");
    let seen = false;
    for (let k = 0; k < 60; k++) {
      await p.waitForFunction(() =>
        document.querySelector(".stars,.bonus,.hot:not(.busy)"),
      );
      if (await p.isVisible(".stars")) break;
      if (await p.isVisible(".bonus")) {
        console.log("Bonus", level, await p.innerText("h1"));
        seen = true;
        await p.tap('[data-answer="0"]');
        continue;
      }
      const t = await p.innerText("#task");
      await p.tap(".hot");
      await p.waitForFunction(
        (t) =>
          document.querySelector(".stars,.bonus") ||
          document.querySelector("#task").innerText !== t,
        t,
      );
    }
    console.log(level, await p.innerText("#panel"), errors);
    assert(seen);
    assert.equal(errors.length, 0);
    assert.match(await p.innerText("#panel h1"), /Challenge won/);
    await p.close();
  }
} finally {
  await b.close();
}
