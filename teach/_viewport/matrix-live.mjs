/**
 * Emulated viewport matrix for lovense-emu redirect stub (live URL).
 * Blocks auto-bounce so each slot can judge the stub face itself.
 */
import { chromium } from "../../../Just-The-Tip/node_modules/playwright/index.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dir = dirname(fileURLToPath(import.meta.url));
const URL = "https://ihelpmaybe.github.io/lovense-emu/?stay=1";
const slots = [
  ["phone-narrow", 360, 800],
  ["phone-tall", 390, 844],
  ["phone-wide", 430, 932],
  ["fold-cover", 280, 653],
  ["fold-inner", 717, 512],
  ["tablet", 768, 1024],
  ["tablet-land", 1024, 768],
];

const results = [];
const browser = await chromium.launch({
  headless: true,
  channel: "chrome",
});
try {
  for (const [name, w, h] of slots) {
    const context = await browser.newContext({
      viewport: { width: w, height: h },
      colorScheme: "dark",
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();
    const resp = await page.goto(URL, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.waitForTimeout(700);
    const bg = await page.evaluate(() => {
      const cs = getComputedStyle(document.body);
      return { bg: cs.backgroundColor, color: cs.color, text: document.body.innerText.slice(0, 240) };
    });
    const path = join(__dir, `live-${name}.png`);
    await page.screenshot({ path, fullPage: false });
    const dark =
      /rgb\(\s*0,\s*0,\s*0\s*\)|#000|rgba\(\s*0,\s*0,\s*0/.test(bg.bg) ||
      bg.bg === "rgb(0, 0, 0)";
    const nfa = /not financial advice/i.test(bg.text);
    const stub = /redirect stub/i.test(bg.text);
    const footer = !!(await page.$("#ihmb-footer"));
    const pass = resp && resp.ok() && dark && nfa && stub;
    results.push({
      slot: name,
      w,
      h,
      status: resp ? resp.status() : null,
      dark,
      nfa,
      stub,
      footer,
      pass,
      shot: path,
    });
    await context.close();
  }
} finally {
  await browser.close();
}

writeFileSync(join(__dir, "matrix-live.json"), JSON.stringify({ url: URL, results }, null, 2));
const failed = results.filter((r) => !r.pass);
console.log(JSON.stringify({ total: results.length, pass: results.filter((r) => r.pass).length, failed }, null, 2));
process.exit(failed.length ? 1 : 0);
