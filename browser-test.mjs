import { chromium, webkit } from "playwright-core";
export function launchBrowser() {
  return process.env.LP_ENGINE === "webkit"
    ? webkit.launch()
    : chromium.launch({
        channel: process.env.LP_ENGINE || "chrome",
        args: ["--enable-unsafe-swiftshader"],
      });
}
