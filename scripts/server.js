#!/usr/bin/env node
/**
 * 本地预览服务器（零依赖）。
 * 用法：node scripts/server.js [端口]
 * 默认 8124，绑定 0.0.0.0，手机上用 http://<电脑局域网IP>:8124 打开。
 * 启动时打印所有可用的局域网地址，直接照抄到手机浏览器即可。
 */
const http = require("http");
const fs = require("fs");
const path = require("path");
const os = require("os");

const ROOT = path.resolve(__dirname, "..");
const PORT = Number(process.argv[2] || process.env.PORT || 8124);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
};

function lanIPs() {
  const out = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const it of list || []) {
      if (it.family === "IPv4" && !it.internal) out.push(it.address);
    }
  }
  return out;
}

const server = http.createServer((req, res) => {
  try {
    const u = decodeURIComponent((req.url || "/").split("?")[0]);
    let rel = u === "/" ? "/index.html" : u;
    // 防目录穿越
    const full = path.join(ROOT, rel);
    if (!full.startsWith(ROOT)) { res.writeHead(403); return res.end("Forbidden"); }
    if (!fs.existsSync(full) || fs.statSync(full).isDirectory()) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      return res.end("404 Not Found: " + rel);
    }
    const ext = path.extname(full).toLowerCase();
    res.writeHead(200, {
      "Content-Type": MIME[ext] || "application/octet-stream",
      "Cache-Control": "no-cache",
    });
    fs.createReadStream(full).pipe(res);
  } catch (e) {
    res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("500 " + e.message);
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`\n算力冷线 本地预览已启动：`);
  console.log(`  本机          http://127.0.0.1:${PORT}/index.html`);
  for (const ip of lanIPs()) {
    console.log(`  手机（同WiFi） http://${ip}:${PORT}/index.html`);
  }
  console.log(`\n按 Ctrl+C 停止。\n`);
});
