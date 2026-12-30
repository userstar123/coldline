#!/usr/bin/env node
/**
 * 从 data/news.js 读取所有推送条目，用 Edge 无头模式渲染封面 PNG。
 * 用法：node scripts/make-covers.js
 * 输出：
 *   assets/covers/wechat/<date>-<slot>-<tag>.png  16:9 公众号
 *   assets/covers/red/<date>-<slot>-<tag>.png     3:4  小红书
 *   assets/covers/douyin/<date>-<slot>-<tag>.png  9:16 抖音
 */
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const TEMPLATE = path.join(ROOT, "templates", "cover.html");

const CANDIDATES = [
  process.env.CHROME_PATH,
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
].filter(Boolean);
function findBrowser() {
  for (const p of CANDIDATES) if (fs.existsSync(p)) return p;
  throw new Error("找不到 Chrome / Edge，请设置环境变量 CHROME_PATH");
}

const RATIOS = [
  { dir: "wechat", ratio: "16:9", w: 1080, h: 608 },
  { dir: "red", ratio: "3:4", w: 900, h: 1200 },
  { dir: "douyin", ratio: "9:16", w: 720, h: 1280 },
];

function loadData() {
  const src = fs.readFileSync(path.join(ROOT, "data", "news.js"), "utf8");
  const sandbox = { window: {} };
  const fn = new Function("window", src + "\nreturn window.NEWS_DATA;");
  return fn(sandbox.window);
}

function render(browser, { date, slot, tag, slug }, r) {
  const outDir = path.join(ROOT, "assets", "covers", r.dir);
  fs.mkdirSync(outDir, { recursive: true });
  const out = path.join(outDir, `${date}-${slot}-${slug || "item"}.png`);
  const url = "file:///" + TEMPLATE.replace(/\\/g, "/") +
    `?date=${encodeURIComponent(date)}&slot=${slot}&ratio=${encodeURIComponent(r.ratio)}`;
  execFileSync(browser, [
    "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
    "--no-first-run", "--no-default-browser-check", "--disable-extensions",
    "--user-data-dir=" + path.join(ROOT, ".chrome-tmp"),
    "--window-size=" + r.w + "," + r.h,
    "--screenshot=" + out,
    url,
  ], { stdio: "ignore", timeout: 120000 });
  console.log("  ✓", path.relative(ROOT, out), `${r.w}x${r.h}`);
}

(function main() {
  const browser = findBrowser();
  const data = loadData();
  const jobs = [];
  for (const [date, issue] of Object.entries(data.issues || {})) {
    for (const it of issue.items || []) jobs.push({ date, slot: it.slot, tag: it.tag, slug: it.slug });
  }
  console.log(`浏览器: ${browser}`);
  console.log(`共 ${jobs.length} 条 × 3 比例 = ${jobs.length * 3} 张封面`);
  for (const job of jobs) {
    console.log(`\n${job.date} 第${job.slot}条 ${job.tag}`);
    for (const r of RATIOS) render(browser, job, r);
  }
  // 清理临时 profile
  try { fs.rmSync(path.join(ROOT, ".chrome-tmp"), { recursive: true, force: true }); } catch {}
  console.log("\n完成。");
})();
