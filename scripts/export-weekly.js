#!/usr/bin/env node
/**
 * 生成"每周四 七天产出总结"的 PPT 提纲文本（自动按本周数据汇总）。
 * 用法：node scripts/export-weekly.js [周一到周日中的任意一天 YYYY-MM-DD]
 * 输出：dist/weekly-<周一日期>.txt（可直接粘贴进 PPT）
 */
const fs = require("fs");
const path = require("path");
const ROOT = path.resolve(__dirname, "..");

function loadData() {
  const src = fs.readFileSync(path.join(ROOT, "data", "news.js"), "utf8");
  return new Function("window", src + "\nreturn window.NEWS_DATA;")({});
}
function isoDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function startOfWeek(d) {
  const x = new Date(d); x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
}
function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }

function collectWeek(data, from, to) {
  const out = [];
  for (const [date, issue] of Object.entries(data.issues || {})) {
    if (date < from || date > to) continue;
    for (const it of issue.items || []) out.push({ ...it, date });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.slot - b.slot);
}

function buildSlides(data, items, from, to) {
  const tags = [...new Set(items.map(x => x.tag))];
  const slides = [];
  slides.push({
    title: "封面 · 七天产出总览",
    points: [
      `周期：${from} ~ ${to}（周一至周日）`,
      `推送天数：${new Set(items.map(x => x.date)).size} 天`,
      `共产出：${items.length} 条新闻 · ${items.length * 3} 张封面`,
      `覆盖栏目：${tags.join(" / ") || "—"}`,
      `栏目定位：「${data.site.slogan || ""}」`,
    ],
  });
  slides.push({ title: "一、本周产出一览", points: items.map(it => `第${it.slot}条 · [${it.tag}] ${it.title}`) });
  const byTag = {};
  items.forEach(it => (byTag[it.tag] = byTag[it.tag] || []).push(it));
  slides.push({ title: "二、栏目结构（按条数）", points: Object.entries(byTag).map(([tag, arr]) => `${tag}：${arr.length} 条（${arr.map(a => a.date).join("、")}）`) });
  slides.push({
    title: "三、平台与封面",
    points: [
      `推送平台：${data.site.platforms.join(" / ")}`,
      "每条配备 3 套封面：公众号 16:9 / 小红书 3:4 / 抖音 9:16",
      `本周封面：${items.length * 3} 张，均在 assets/covers 下可直接取用`,
      `每日推送时间：${data.site.pushTime}`,
    ],
  });
  slides.push({ title: "四、内容亮点（本周金句）", points: items.map(it => it.signal).filter(Boolean).slice(0, 6).map(s => `「${s}」`) });
  slides.push({
    title: "五、下周计划",
    points: [
      "延续 12:00 每日 3 条推送，节奏不变",
      `栏目重心：${tags.slice(0, 3).join("、") || "芯片暗线、AI 生产链、机器人"}`,
      `备选题库：${(data.drafts || []).length} 条，按热度替换`,
      `目标：本周 ${items.length} 条 → 下周 ≥ ${Math.max(items.length, 3)} 条`,
    ],
  });
  return slides;
}

(function main() {
  const data = loadData();
  const arg = process.argv[2];
  const base = arg ? new Date(arg + "T12:00:00") : new Date();
  const mon = startOfWeek(base), sun = addDays(mon, 6);
  const from = isoDate(mon), to = isoDate(sun);
  const items = collectWeek(data, from, to);
  const slides = buildSlides(data, items, from, to);

  let text = `算力冷线 · 周报（${from} ~ ${to}）\n`;
  if (!items.length) text += "\n（本周暂无推送数据；如要周报有内容，把新闻写进 data/news.js 对应日期）\n";
  text += "\n" + slides.map((s, i) =>
    `[第${i + 1}页] ${s.title}\n` + (s.points.length ? s.points.map(p => `  · ${p}`).join("\n") : "  · （无）")
  ).join("\n\n");

  const outDir = path.join(ROOT, "dist");
  fs.mkdirSync(outDir, { recursive: true });
  const out = path.join(outDir, `weekly-${from}.txt`);
  fs.writeFileSync(out, text, "utf8");
  console.log(text);
  console.log("\n已写入:", path.relative(ROOT, out));
})();
