#!/usr/bin/env node
/**
 * 渲染各页面为整页截图（PNG）。输出到 scripts/_shots/。
 * 用法：node scripts/shot-pages.js [width]
 */
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const BROWSER = [
  process.env.CHROME_PATH,
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
].filter(Boolean).find(p => fs.existsSync(p));

const OUT = path.join(ROOT, "scripts", "_shots");
fs.mkdirSync(OUT, { recursive: true });
const WIDTH = Number(process.argv[2] || 1280);
const PAGES = [
  ["index", "index.html"],
  ["issue", "issue.html"],
  ["article", "article.html?date=2026-12-30&slot=1"],
  ["covers", "covers.html"],
  ["publish", "publish.html"],
  ["about", "about.html"],
];

for (const [name, rel] of PAGES) {
  const url = "file:///" + path.join(ROOT, rel.split("?")[0]).replace(/\\/g, "/") + (rel.includes("?") ? "?" + rel.split("?")[1] : "");
  const out = path.join(OUT, `${name}-${WIDTH}.png`);
  try {
    execFileSync(BROWSER, [
      "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
      "--no-first-run", "--no-default-browser-check",
      "--user-data-dir=" + path.join(ROOT, ".chrome-shot"), "--virtual-time-budget=4000",
      `--window-size=${WIDTH},2400`, "--screenshot=" + out, url,
    ], { stdio: "ignore", timeout: 120000 });
    console.log("✓", path.relative(ROOT, out));
  } catch (e) { console.log("✗", rel, e.message); }
}
try { fs.rmSync(path.join(ROOT, ".chrome-shot"), { recursive: true, force: true }); } catch {}
