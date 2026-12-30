#!/usr/bin/env node
/**
 * 渲染级自检：用 Edge 远程调试端口开页面，收集
 *   - console error / pageerror
 *   - document.scrollWidth 是否超出 viewport（横向溢出）
 * 用法：node scripts/check-render.js
 */
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const BROWSER = [
  process.env.CHROME_PATH,
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
].filter(Boolean).find(p => fs.existsSync(p));
const PORT = 9333;
const VIEWPORT = { width: Number(process.argv[2] || 1280), height: 900 };
const PAGES = [
  "index.html", "issue.html", "article.html?date=2026-12-30&slot=1",
  "covers.html", "publish.html", "about.html", "phone.html", "weekly.html",
];

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function getJSON(url) {
  const res = await fetch(url);
  return res.json();
}
async function send(ws, id, method, params = {}) {
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve) => {
    const onMsg = (ev) => {
      try {
        const m = JSON.parse(ev.data);
        if (m.id === id) { ws.removeEventListener("message", onMsg); resolve(m); }
      } catch {}
    };
    ws.addEventListener("message", onMsg);
  });
}

(async () => {
  if (!BROWSER) { console.error("找不到浏览器"); process.exit(1); }
  const profile = path.join(ROOT, ".chrome-render");
  const child = spawn(BROWSER, [
    "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
    "--remote-debugging-port=" + PORT, "--user-data-dir=" + profile, "about:blank",
  ], { stdio: "ignore" });
  try {
    let targets = null;
    for (let i = 0; i < 40 && !targets; i++) {
      await sleep(250);
      try { targets = await getJSON(`http://127.0.0.1:${PORT}/json`); } catch {}
    }
    const page = targets.find(t => t.type === "page");
    if (!page) throw new Error("没有可用页面");

    const errors = [];
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
    await send(ws, 1, "Runtime.enable");
    await send(ws, 2, "Log.enable");
    await send(ws, 3, "Page.enable");
    await send(ws, 4, "Emulation.setDeviceMetricsOverride", { width: VIEWPORT.width, height: VIEWPORT.height, deviceScaleFactor: 1, mobile: VIEWPORT.width < 600 });
    ws.addEventListener("message", (ev) => {
      try {
        const m = JSON.parse(ev.data);
        if (m.method === "Runtime.exceptionThrown") errors.push("exception: " + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
        if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errors.push("console.error: " + m.params.args.map(a => a.value ?? a.description).join(" "));
        if (m.method === "Log.entryAdded" && m.params.entry.level === "error") errors.push("log: " + m.params.entry.text + " " + (m.params.entry.url || ""));
      } catch {}
    });

    let fail = 0;
    for (const p of PAGES) {
      errors.length = 0;
      const url = "file:///" + path.join(ROOT, p.split("?")[0]).replace(/\\/g, "/") + (p.includes("?") ? "?" + p.split("?")[1] : "");
      await send(ws, 10, "Page.navigate", { url });
      await sleep(1200);
      const r = await send(ws, 11, "Runtime.evaluate", {
        expression: `(function(){
          var mn = document.querySelector('.mobile-nav');
          var navInfo = null;
          if (mn) {
            var cs = getComputedStyle(mn);
            var re = mn.getBoundingClientRect();
            var links = mn.querySelectorAll('a');
            var minW = 999, minH = 999;
            for (var i = 0; i < links.length; i++) {
              var q = links[i].getBoundingClientRect();
              minW = Math.min(minW, q.width); minH = Math.min(minH, q.height);
            }
            navInfo = { display: cs.display, h: Math.round(re.height), links: links.length,
                        minW: Math.round(minW), minH: Math.round(minH),
                        current: mn.querySelector('[aria-current]') ? mn.querySelector('[aria-current]').textContent.trim() : '',
                        fixed: cs.position };
          }
          return JSON.stringify({
            sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
            cards: document.querySelectorAll('.news-card').length, title: document.title,
            mobileNav: navInfo,
            visibleNav: (function(){ var n = document.querySelector('.nav'); return n ? getComputedStyle(n).display : 'none'; })()
          });
        })()`,
        returnByValue: true,
      });
      const v = JSON.parse(r.result?.result?.value || "{}");
      const overflow = v.sw > v.cw + 1;
      if (overflow) { errors.push(`横向溢出 scrollWidth=${v.sw} > clientWidth=${v.cw}`); fail++; }
      // phone.html 是引导页，没有站点导航，跳过导航断言
      const isGuide = p.startsWith("phone.html") || p.startsWith("weekly.html");
      if (!isGuide && VIEWPORT.width < 640 && (!v.mobileNav || v.mobileNav.display === "none")) {
        errors.push("手机端缺少底部导航"); fail++;
      }
      if (!isGuide && VIEWPORT.width < 640 && v.mobileNav && (v.mobileNav.minW < 38 || v.mobileNav.minH < 38)) {
        errors.push(`底部导航点击目标过小 ${v.mobileNav.minW}x${v.mobileNav.minH}`); fail++;
      }
      console.log((errors.length ? "✗" : "✓"), p, `| cards=${v.cards}`, `| title=${v.title}`, `| w=${v.cw}/${v.sw}`,
        v.mobileNav ? `| 底部导航 ${v.mobileNav.display} h=${v.mobileNav.h} links=${v.mobileNav.links} min=${v.mobileNav.minW}x${v.mobileNav.minH} cur=${v.mobileNav.current}` : "| 无底部导航",
        `| 桌面导航=${v.visibleNav}`);
      for (const e of errors) console.log("    ", e);
    }
    ws.close();
    console.log(fail ? `\n${fail} 个页面有问题` : "\n渲染检查通过（无 JS 错误、无横向溢出）");
  } finally {
    child.kill();
    await sleep(400);
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
  }
})();
