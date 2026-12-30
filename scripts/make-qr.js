#!/usr/bin/env node
/**
 * 生成"手机打开"引导页 phone.html：显示局域网地址 + 二维码（纯 SVG 绘制，无第三方依赖）。
 * 用法：node scripts/make-qr.js [port]
 */
const fs = require("fs");
const path = require("path");
const os = require("os");
const ROOT = path.resolve(__dirname, "..");
const PORT = Number(process.argv[2] || process.env.PORT || 8125);

function lanIPs() {
  const out = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const it of list || []) {
      if (it.family === "IPv4" && !it.internal) out.push(it.address);
    }
  }
  return out;
}

/* ---- QR 编码：使用 qrcode 库（已随站点安装到 node_modules） ---- */
const QRCode = require("qrcode");

// qrcode 1.5 的 toString 返回 Promise，这里用同步版 create 手工拼 SVG，避免 async 传染
function qrSVG(text) {
  const q = QRCode.create(text, { errorCorrectionLevel: "M" });
  const n = q.modules.size;
  const data = q.modules.data;
  const margin = 2;
  const cell = 8;
  const dim = (n + margin * 2) * cell;
  let path = "";
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (data[r * n + c]) {
        path += `M${(c + margin) * cell} ${(r + margin) * cell}h${cell}v${cell}h-${cell}z`;
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${dim}" height="${dim}" viewBox="0 0 ${dim} ${dim}" shape-rendering="crispEdges">
    <rect width="100%" height="100%" fill="#ffffff"/>
    <path d="${path}" fill="#000000"/>
  </svg>`;
}

/* 当前公网地址：由 scripts/tunnel.js 写入 tunnel.txt */
function publicUrl() {
  try {
    const t = fs.readFileSync(path.join(ROOT, "tunnel.txt"), "utf8").trim();
    if (/^https?:\/\//.test(t)) return t;
  } catch {}
  return null;
}

function main() {
  const pub = publicUrl();
  const ips = lanIPs();
  const lanUrls = ips.map(ip => `http://${ip}:${PORT}/index.html`);
  const urls = [...(pub ? [pub + "/index.html"] : []), ...lanUrls];
  const url = pub ? pub + "/index.html" : (urls[0] || `http://127.0.0.1:${PORT}/index.html`);
  const qr = qrSVG(url);

  const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<meta name="theme-color" content="#070B10">
<title>手机打开 · 算力冷线</title>
<link rel="stylesheet" href="assets/css/site.css">
<style>
  .phone-wrap{max-width:520px;margin:0 auto;padding:44px 20px 80px;text-align:center}
  .phone-wrap h1{font-family:var(--serif);font-size:30px;margin:0 0 8px;letter-spacing:-.01em}
  .phone-wrap p.sub{color:var(--ink-2);font-size:14px;margin:0 0 26px;line-height:1.7}
  .qr-box{background:#fff;border-radius:20px;padding:18px;display:inline-block;box-shadow:var(--shadow)}
  .qr-box svg{display:block;width:min(70vw,300px);height:min(70vw,300px)}
  .url-list{list-style:none;padding:0;margin:24px 0 0;display:grid;gap:10px}
  .url-list li{border:1px solid var(--line);border-radius:14px;background:var(--panel);padding:12px 14px;font-family:var(--mono);font-size:13px;color:var(--ink);word-break:break-all}
  .url-list li b{display:block;font-family:var(--sans);font-size:11.5px;color:var(--ink-3);font-weight:500;margin-bottom:4px;letter-spacing:.04em}
  .steps{text-align:left;margin:26px auto 0;max-width:420px;font-size:13.5px;color:var(--ink-2);line-height:1.9}
  .steps b{color:var(--ink)}
  .warn{margin-top:22px;font-size:12.5px;color:var(--ink-3);line-height:1.7}
</style>
</head>
<body>
  <main>
    <div class="phone-wrap">
      <h1>用手机打开</h1>
      <p class="sub">${pub ? "任何网络都能打开：扫这个码，或把下面的公网地址发到手机" : "手机和电脑连同一个 WiFi，扫这个码或直接输入下面的地址。"}</p>
      <div class="qr-box">${qr}</div>
      <ul class="url-list">
        ${(pub ? `<li><b>公网地址（任意网络）</b>${pub}/index.html</li>` : "") +
          lanUrls.map(u => `<li><b>局域网（同一 WiFi）</b>${u}</li>`).join("")}
      </ul>
      <div class="steps">
        <b>步骤</b><br>
        ${pub ? "1. 手机用任何网络（WiFi/4G/5G）扫上面的二维码<br>2. 或把公网地址复制到手机浏览器" :
          `1. 手机连同一个 WiFi（现在电脑连的是「204」）<br>2. 扫上面的二维码，或把地址复制到手机浏览器<br>3. 想换 WiFi 也能打开：先运行 <code>node scripts/tunnel.js</code> 生成公网地址`}
      </div>
      <p class="warn">${pub ? "公网地址由 serveo 隧道提供，电脑关掉脚本后地址失效；重启隧道会拿到一个新地址，重新生成本页即可。" : "这个地址只在电脑开着「本地预览」服务时有效；电脑休眠或换 WiFi 后 IP 可能变化，重新运行 <code>start-server.bat</code> 会显示新地址。"}</p>
      <p style="margin-top:26px"><a class="btn primary" href="index.html">在电脑上继续看网站 →</a></p>
    </div>
  </main>
</body>
</html>`;

  fs.writeFileSync(path.join(ROOT, "phone.html"), html, "utf8");
  console.log("已生成 phone.html");
  urls.forEach(u => console.log("  手机地址:", u));
  if (!urls.length) console.log("  未找到局域网 IP，使用:", url);
}
main();
