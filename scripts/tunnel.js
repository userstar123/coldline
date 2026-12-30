#!/usr/bin/env node
/**
 * 把本地预览服务暴露成公网地址（换 WiFi / 4G 也能打开）。
 * 用法：node scripts/tunnel.js [本地端口]
 * 依赖：Windows 自带 OpenSSH（ssh.exe）
 *
 * 实现：ssh -R 反向隧道到 serveo.net，无需注册账号。
 * 输出：https://<随机>.serveousercontent.com 之类公网地址，打印在控制台，
 *       同时写入 tunnel.txt，并可选自动更新 phone.html 的二维码。
 */
const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");
const http = require("http");

const ROOT = path.resolve(__dirname, "..");
const PORT = Number(process.argv[2] || process.env.PORT || 8125);
const SSH = process.env.SSH_EXE || "ssh";

const child = spawn(SSH, [
  "-T",
  "-o", "StrictHostKeyChecking=no",
  "-o", "UserKnownHostsFile=NUL",
  "-o", "ServerAliveInterval=30",
  "-o", "ServerAliveCountMax=3",
  "-R", `80:127.0.0.1:${PORT}`,
  "serveo.net",
], { stdio: ["ignore", "pipe", "pipe"] });

let url = null;

function handle(text) {
  const m = text.match(/https:\/\/[a-z0-9-]+\.serveousercontent\.com/i);
  if (!m || url) return;
  url = m[0];
  // 清理 ANSI 颜色码后打印
  console.log("\n══ 公网地址（换 WiFi 也能打开）══");
  console.log("  " + url + "/index.html");
  console.log("════════════════════════════════\n");
  console.log("提示：把这个地址发给手机，任何网络都能打开。");
  console.log("按 Ctrl+C 停止（停止后地址失效）。\n");

  fs.writeFileSync(path.join(ROOT, "tunnel.txt"), url + "\n", "utf8");

  // 自检：验证公网可达
  setTimeout(() => {
    http.get(url + "/index.html", (res) => {
      console.log("[自检] 公网地址返回", res.statusCode);
      res.resume();
    }).on("error", (e) => console.log("[自检] 公网探测失败:", e.message));
  }, 1500);
}

child.stdout.on("data", (b) => { handle(b.toString()); });
child.stderr.on("data", (b) => { handle(b.toString()); });
child.on("exit", (code) => { console.log("\n[隧道关闭] code=" + code); process.exit(code || 0); });
process.on("SIGINT", () => { child.kill(); process.exit(0); });
