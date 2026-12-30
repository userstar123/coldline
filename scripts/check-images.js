#!/usr/bin/env node
/** 验证页面动态渲染出的 <img> 路径全部真实存在（无 404 / 无 onerror 回退） */
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const ROOT = path.resolve(__dirname, "..");
const BROWSER = ["C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe"].find(p => fs.existsSync(p));
const PORT = 9334;
const PAGES = ["index.html", "issue.html", "article.html?date=2026-12-30&slot=1", "covers.html", "publish.html"];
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
    "--remote-debugging-port=" + PORT, "--user-data-dir=" + path.join(ROOT, ".chrome-img"), "about:blank"], { stdio: "ignore" });
  try {
    let t = null;
    for (let i = 0; i < 40 && !t; i++) { await sleep(250); try { t = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); } catch {} }
    const page = t.find(x => x.type === "page");
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
    await send(ws, 1, "Page.enable"); await send(ws, 2, "Runtime.enable");
    let fail = 0;
    for (const p of PAGES) {
      const url = "file:///" + path.join(ROOT, p.split("?")[0]).replace(/\\/g, "/") + (p.includes("?") ? "?" + p.split("?")[1] : "");
      await send(ws, 3, "Page.navigate", { url });
      await sleep(1500);
      // 触发 lazy-load：滚到底再回顶
      await send(ws, 6, "Runtime.evaluate", { expression: `window.scrollTo(0, document.body.scrollHeight)` });
      await sleep(700);
      // 等所有图片 finish（含 lazy loading）
      for (let k = 0; k < 10; k++) {
        const rr = await send(ws, 5, "Runtime.evaluate", {
          expression: `JSON.stringify([...document.images].map(i => i.complete && i.naturalWidth>0))`, returnByValue: true,
        });
        const arr = JSON.parse(rr.result.result.value || "[]");
        if (arr.length && arr.every(Boolean)) break;
        await sleep(400);
      }
      const r = await send(ws, 4, "Runtime.evaluate", {
        expression: `JSON.stringify([...document.images].map(i => ({src: i.getAttribute('src'), ok: i.complete && i.naturalWidth>0, nw: i.naturalWidth, fallback: i.dataset.fallback||''})))`,
        returnByValue: true,
      });
      const imgs = JSON.parse(r.result.result.value || "[]");
      const bad = imgs.filter(i => !i.ok || i.fallback || !fs.existsSync(path.join(ROOT, decodeURIComponent(i.src))));
      console.log((bad.length ? "✗" : "✓"), p, `| images=${imgs.length}`, bad.length ? "| BAD: " + JSON.stringify(bad) : "");
      if (bad.length) fail++;
    }
    ws.close();
    console.log(fail ? `${fail} 页有坏图` : "所有图片路径可加载");
  } finally {
    child.kill(); await sleep(300);
    try { fs.rmSync(path.join(ROOT, ".chrome-img"), { recursive: true, force: true }); } catch {}
  }
})();
