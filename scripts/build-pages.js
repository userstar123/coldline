#!/usr/bin/env node
/**
 * 为 GitHub Pages 准备静态产物：
 *   - 复制所有 .html、assets/、data/ 到 dist-pages/
 *   - 重新生成指向 Pages 地址的 phone.html（二维码指向公网站点）
 * 用法：node scripts/build-pages.js [站点URL]
 *   站点URL 例：https://<user>.github.io/<repo>/
 *   不给则读环境变量 SITE_URL；再没有就用被部署后的推断。
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "dist-pages");

const SITE_URL = (process.argv[2] || process.env.SITE_URL || "").replace(/\/+$/, "");

const COPY_FILES = ["index.html", "issue.html", "article.html", "covers.html", "publish.html", "about.html", "weekly.html"];
const COPY_DIRS = ["assets", "data"];

function rimraf(dir) {
  if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
}
function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    if (e.isDirectory()) copyDir(s, d);
    else if (e.isFile()) fs.copyFileSync(s, d);
  }
}

/* 生成指向 Pages 地址的 phone.html：不写死隧道，改用可配置 URL */
function buildPhoneHtml(siteUrl) {
  const QRCode = require("qrcode");
  const target = (siteUrl ? siteUrl + "/index.html" : "index.html");
  const q = QRCode.create(siteUrl ? target : target, { errorCorrectionLevel: "M" });
  const n = q.modules.size, data = q.modules.data;
  const margin = 2, cell = 8;
  const dim = (n + margin * 2) * cell;
  let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++)
    if (data[r * n + c]) d += `M${(c + margin) * cell} ${(r + margin) * cell}h${cell}v${cell}h-${cell}z`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${dim}" height="${dim}" viewBox="0 0 ${dim} ${dim}" shape-rendering="crispEdges">\n    <rect width="100%" height="100%" fill="#ffffff"/>\n    <path d="${d}" fill="#000000"/>\n  </svg>`;

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<meta name="theme-color" content="#070B10">
<title>用手机打开 · 算力冷线</title>
<link rel="stylesheet" href="assets/css/site.css">
<style>
  .phone-wrap{max-width:520px;margin:0 auto;padding:44px 20px 80px;text-align:center}
  .phone-wrap h1{font-family:var(--serif);font-size:30px;margin:0 0 8px}
  .phone-wrap p.sub{color:var(--ink-2);font-size:14px;margin:0 0 26px;line-height:1.7}
  .qr-box{background:#fff;border-radius:20px;padding:18px;display:inline-block;box-shadow:var(--shadow)}
  .qr-box svg{display:block;width:min(70vw,300px);height:min(70vw,300px)}
  .url-list{list-style:none;padding:0;margin:24px 0 0;display:grid;gap:10px}
  .url-list li{border:1px solid var(--line);border-radius:14px;background:var(--panel);padding:12px 14px;font-family:var(--mono);font-size:13px;color:var(--ink);word-break:break-all}
  .steps{text-align:left;margin:26px auto 0;max-width:420px;font-size:13.5px;color:var(--ink-2);line-height:1.9}
  .warn{margin-top:22px;font-size:12.5px;color:var(--ink-3);line-height:1.7}
</style>
</head>
<body>
  <main>
    <div class="phone-wrap">
      <h1>用手机打开</h1>
      <p class="sub">扫这个码，或把地址发到手机。任何网络都能打开，电脑不用开着。</p>
      <div class="qr-box">${svg}</div>
      <ul class="url-list">
        ${siteUrl ? `<li><b>站点地址</b>${siteUrl}/index.html</li>` : ""}
        <li><b>在电脑上</b>直接打开本目录的 index.html</li>
      </ul>
      <div class="steps">
        <b>步骤</b><br>
        1. 手机扫上面的二维码<br>
        2. 或把地址复制到手机浏览器<br>
        3. 想加桌面：浏览器菜单里选“添加到主屏幕”
      </div>
      <p class="warn">本站已部署在 GitHub Pages 上，每天 12:00 自动更新，不需要电脑保持开机。</p>
      <p style="margin-top:26px"><a class="btn primary" href="index.html">进入网站 →</a></p>
    </div>
  </main>
</body>
</html>`;
}

(function main() {
  rimraf(OUT);
  fs.mkdirSync(OUT, { recursive: true });
  for (const f of COPY_FILES) {
    const s = path.join(ROOT, f);
    if (fs.existsSync(s)) fs.copyFileSync(s, path.join(OUT, f));
    else console.log("跳过（不存在）:", f);
  }
  for (const d of COPY_DIRS) {
    const s = path.join(ROOT, d);
    if (fs.existsSync(s)) copyDir(s, path.join(OUT, d));
    else console.log("跳过（不存在）:", d);
  }
  // 覆盖 phone.html 为 Pages 版
  fs.writeFileSync(path.join(OUT, "phone.html"), buildPhoneHtml(SITE_URL), "utf8");
  // 保留一份 build 信息
  fs.writeFileSync(path.join(OUT, "build-info.json"), JSON.stringify({
    siteUrl: SITE_URL || null,
    builtAt: new Date().toISOString(),
  }, null, 2), "utf8");
  console.log("dist-pages 已生成（" + (SITE_URL || "未提供 SITE_URL") + "）");
  console.log("文件:", fs.readdirSync(OUT).join(", "));
})();
