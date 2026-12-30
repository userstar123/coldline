#!/usr/bin/env node
/**
 * 手机端检查：390×844 视口下量页面高度、卡片/hero 尺寸、是否横向溢出、小点击目标。
 * 用法：node scripts/check-mobile.js
 */
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const ROOT = path.resolve(__dirname, "..");
const BROWSER = ["C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe"].find(p => fs.existsSync(p));
const PORT = 9335;
const PAGES = ["index.html", "issue.html", "article.html?date=2026-12-30&slot=1", "covers.html", "publish.html", "about.html"];
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function send(ws, id, method, params = {}) {
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise(res => {
    const f = ev => { const m = JSON.parse(ev.data); if (m.id === id) { ws.removeEventListener("message", f); res(m); } };
    ws.addEventListener("message", f);
  });
}
(async () => {
  const child = spawn(BROWSER, ["--headless=new", "--disable-gpu", "--no-first-run",
    "--remote-debugging-port=" + PORT, "--user-data-dir=" + path.join(ROOT, ".chrome-mob"), "about:blank"], { stdio: "ignore" });
  try {
    let t = null;
    for (let i = 0; i < 40 && !t; i++) { await sleep(250); try { t = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); } catch {} }
    const page = t.find(x => x.type === "page");
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
    await send(ws, 1, "Page.enable"); await send(ws, 2, "Runtime.enable");
    await send(ws, 3, "Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await send(ws, 4, "Emulation.setTouchEmulationEnabled", { enabled: true });

    const probe = `(function(){
      var hero = document.querySelector('.hero');
      var nav = document.querySelector('.nav');
      var small = 0;
      var els = document.querySelectorAll('a,button');
      for (var i=0;i<els.length;i++){
        var r = els[i].getBoundingClientRect();
        if (r.width>0 && (r.height<38 || r.width<38)) small++;
      }
      return JSON.stringify({
        h: document.documentElement.scrollHeight,
        vh: window.innerHeight,
        cards: document.querySelectorAll('.news-card').length,
        heroH: hero ? Math.round(hero.getBoundingClientRect().height) : 0,
        navDisplay: nav ? getComputedStyle(nav).display : 'none',
        smallTargets: small,
        overflowX: document.documentElement.scrollWidth > window.innerWidth + 1
      });
    })()`;

    for (const p of PAGES) {
      const url = "file:///" + path.join(ROOT, p.split("?")[0]).replace(/\\/g, "/") + (p.includes("?") ? "?" + p.split("?")[1] : "");
      await send(ws, 5, "Page.navigate", { url });
      await sleep(1300);
      const r = await send(ws, 6, "Runtime.evaluate", { expression: probe, returnByValue: true });
      const v = JSON.parse(r.result.result.value || "{}");
      console.log(`${p.padEnd(44)} h=${v.h} (${(v.h / v.vh).toFixed(1)}屏) cards=${v.cards} heroH=${v.heroH} nav=${v.navDisplay} 小目标=${v.smallTargets} 横向溢出=${v.overflowX}`);
    }
    ws.close();
  } finally {
    child.kill(); await sleep(300);
    try { fs.rmSync(path.join(ROOT, ".chrome-mob"), { recursive: true, force: true }); } catch {}
  }
})();
