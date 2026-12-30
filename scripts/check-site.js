#!/usr/bin/env node
/**
 * 站点自检：用 Edge 无头模式加载每个页面，dump DOM 到临时文件，检查关键内容是否存在。
 * 用法：node scripts/check-site.js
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

const PAGES = [
  { file: "index.html", must: ["今日三条", "2026-12-30", "下一次推送还有"] },
  { file: "issue.html", must: ["往期推送", "热管理"] },
  { file: "article.html?date=2026-12-30&slot=1", out: "article.html", must: ["所有人都在抢 GPU", "40%", "复制公众号版文案"] },
  { file: "covers.html", must: ["封面库", "2026-12-30"] },
  { file: "publish.html", must: ["发布中心", "复制文案", "微信公众号"] },
  { file: "about.html", must: ["订阅", "订阅每日推送"] },
];

if (!BROWSER) { console.error("找不到浏览器"); process.exit(1); }
const tmp = path.join(ROOT, ".dom-tmp");
fs.mkdirSync(tmp, { recursive: true });

let fail = 0;
for (const p of PAGES) {
  const url = "file:///" + path.join(ROOT, p.file).replace(/\\/g, "/");
  const dump = path.join(tmp, (p.out || p.file).replace(/[^\w.-]/g, "_") + ".dump.html");
  try {
    execFileSync(BROWSER, [
      "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
      "--user-data-dir=" + path.join(ROOT, ".chrome-tmp"), "--virtual-time-budget=5000",
      "--dump-dom", url,
    ], { stdio: ["ignore", fs.openSync(dump, "w"), "ignore"], timeout: 120000 });
  } catch (e) { console.log("加载失败", p.file, e.message); fail++; continue; }
  const html = fs.readFileSync(dump, "utf8");
  const missing = p.must.filter(s => !html.includes(s));
  if (missing.length) { console.log("✗", p.file, "缺少:", missing.join(" / ")); fail++; }
  else console.log("✓", p.file, `(${Math.round(html.length / 1024)}KB DOM)`);
}
try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {}
try { fs.rmSync(path.join(ROOT, ".chrome-tmp"), { recursive: true, force: true }); } catch {}
console.log(fail ? `\n${fail} 个页面需要修复` : "\n全部页面通过");
process.exit(fail ? 1 : 0);
