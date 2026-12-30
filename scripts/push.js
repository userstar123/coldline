#!/usr/bin/env node
/**
 * 每日 12:00 推送：生成当日 3 条新闻的三平台文案，并渲染对应封面。
 * 用法：node scripts/push.js
 * 流程：
 *   1. 读取 data/news.js 中今天日期的条目（没有则跳过，不编造新闻）
 *   2. 为每条生成 公众号 / 小红书 / 抖音 三份文案，写入 dist/YYYY-MM-DD/
 *   3. 调 make-covers.js 渲染 16:9 / 3:4 / 9:16 封面
 *   4. 如需自动发布：配置 .env（WECHAT_APPID 等）后可接入 wechaty/官方 API，此处只落盘
 */
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const DATA = path.join(ROOT, "data", "news.js");

function loadData() {
  const src = fs.readFileSync(DATA, "utf8");
  const sandbox = { window: {} };
  return new Function("window", src + "\nreturn window.NEWS_DATA;")(sandbox.window);
}
function today() {
  const d = new Date();
  if (process.env.PUSH_DATE) return process.env.PUSH_DATE;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
const esc = s => String(s ?? "");

function wechatCopy(it, d) {
  return [
    `【${it.tag}】${it.title}`,
    "",
    it.hook || "",
    "",
    ...(it.paragraphs || []).map(p => p + "\n"),
    "— 关键数字 —",
    ...(it.facts || []).map(f => `${f.k}｜${f.v}`),
    "",
    `「${it.signal || ""}」`,
    "",
    `每天 12:00，我们推送 3 条别人还没写透的冷线。`,
    `#${d.site.name} #信息产业 #芯片 #AI`,
  ].join("\n");
}
function xhsCopy(it) {
  return [
    `🔥${it.tag}｜${it.title}`,
    "",
    it.hook || "",
    "",
    ...(it.paragraphs || []).slice(0, 2).join("\n\n").split("\n").map(l => l),
    "",
    "📌 " + (it.facts || []).map(f => `${f.k} ${f.v}`).join("\n📌 "),
    "",
    it.signal || "",
    "",
    "#信息产业 #芯片 #AI #机器人 #冷门新闻 #科技资讯 #算力 #工业",
  ].join("\n");
}
function douyinCopy(it) {
  return [
    it.title,
    (it.paragraphs || [])[0] || "",
    it.signal || "",
    `#芯片 #AI #机器人 #冷门科技 #算力 #${it.tag}`,
  ].join("\n");
}

function main() {
  const d = loadData();
  const date = today();
  const issue = d.issues[date];
  console.log(`[push] ${date} ${issue ? "找到当期，" + issue.items.length + " 条" : "没有当期条目，跳过生成"}`);
  if (!issue) return;

  const outDir = path.join(ROOT, "dist", date);
  fs.mkdirSync(outDir, { recursive: true });
  const manifest = [];
  for (const it of issue.items) {
    const tag = `${it.slot}-${it.slug || "item"}`;
    const files = {
      wechat: path.join(outDir, `${tag}-公众号.txt`),
      red: path.join(outDir, `${tag}-小红书.txt`),
      douyin: path.join(outDir, `${tag}-抖音.txt`),
    };
    fs.writeFileSync(files.wechat, wechatCopy(it, d), "utf8");
    fs.writeFileSync(files.red, xhsCopy(it), "utf8");
    fs.writeFileSync(files.douyin, douyinCopy(it), "utf8");
    manifest.push({
      slot: it.slot, tag: it.tag, title: it.title,
      wechat: path.relative(ROOT, files.wechat),
      red: path.relative(ROOT, files.red),
      douyin: path.relative(ROOT, files.douyin),
      cover: {
        wechat: `assets/covers/wechat/${date}-${it.slot}-${it.slug || "item"}.png`,
        red: `assets/covers/red/${date}-${it.slot}-${it.slug || "item"}.png`,
        douyin: `assets/covers/douyin/${date}-${it.slot}-${it.slug || "item"}.png`,
      },
    });
  }
  fs.writeFileSync(path.join(outDir, "manifest.json"), JSON.stringify({ date, period: issue.period, items: manifest }, null, 2), "utf8");
  console.log(`[push] 文案已生成：${path.relative(ROOT, outDir)}`);
  execFileSync(process.execPath, [path.join(ROOT, "scripts", "make-covers.js")], { stdio: "inherit" });
  console.log("[push] 完成：三平台文案 + 封面已就绪。发布平台：公众号 / 小红书 / 抖音 / 网站");
}

main();
