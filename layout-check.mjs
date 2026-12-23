import { launchBrowser } from "./browser-test.mjs";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const b = await launchBrowser();
const issues = [];
try {
  const p = await b.newPage({
    viewport: { width: 320, height: 568 },
    isMobile: true,
    hasTouch: true,
  });
  await p.goto(
    (process.argv[2] || pathToFileURL("docs/index.html").href) +
      "#round=6&score=10",
  );
  for (const mode of ["home", "round", "lesson", "plate"]) {
    if (mode === "round") await p.tap("#play");
    if (mode === "lesson") {
      await p.tap("#pause");
      await p.locator("#panel .row button").last().click();
      await p.tap("#learn");
    }
    if (mode === "plate") {
      await p.tap("#toPlate");
    }
    for (const [width, height] of [
      [320, 568],
      [360, 640],
      [390, 750],
      [393, 852],
      [412, 915],
      [740, 340],
      [568, 320],
      [667, 375],
      [844, 390],
      [1024, 768],
      [768, 1024],
      [1280, 720],
      [800, 600],
      [700, 750],
      [640, 480],
      [375, 540],
    ]) {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(190);
      const result = await p.evaluate(() => {
        let issues = [];
        const els = [
          ...document.querySelectorAll(
            "#home button,nav button,#steamDate,#brand,#hud>*,.label,#action,#view,#hint,#pad,#lesson button,#objective,#readout,#assist,#cameraTip,#plateTrack,#explain96,#match96",
          ),
        ].filter((el) => el.clientWidth && el.clientHeight);
        const id = (e) => e.id || e.textContent || e.dataset.key;
        els.forEach((e, i) => {
          const r = e.getBoundingClientRect();
          if (
            r.top < -1 ||
            r.left < -1 ||
            r.bottom > innerHeight + 1 ||
            r.right > innerWidth + 1
          )
            issues.push(id(e) + " overflow");
          for (const j of els.slice(i + 1)) {
            const s = j.getBoundingClientRect();
            if (
              Math.min(r.right, s.right) - Math.max(r.left, s.left) > 2 &&
              Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top) > 2
            )
              issues.push(id(e) + "/" + id(j));
          }
        });
        return issues;
      });
      if (result.length) issues.push({ mode, width, height, result });
    }
  }
  assert.deepEqual(issues, []);
  console.log("All 16 layouts passed across four screens");
} finally {
  await b.close();
}
