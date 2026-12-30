# 算力冷线 · 每日 12:00 三条冷门新闻

**线上地址（手机随时打开，电脑不用常开）：**
👉 https://userstar123.github.io/coldline/

关于信息产业、AI 生产链、芯片开发、AI+机器人、热管理与电力，外加一点硅谷八卦。
每天中午 12:00 推送 3 条，并自动生成对应的 公众号 / 小红书 / 抖音 封面。

## 线上部署（GitHub Pages）

站点已部署在 GitHub Pages 上：
- 仓库：https://github.com/userstar123/coldline
- 每天 12:00（北京时间）由 GitHub Actions 自动重新构建部署
- 电脑关机、换 WiFi 都不影响，手机随时打开

**日常更新只需三步**：改 `data/news.js`（加当天 3 条）→ `git add -A && git commit -m "日期" && git push` → Pages 立刻更新。
详细步骤见 [DEPLOY.md](DEPLOY.md)。

## 快速开始（本地开发）

```bash
# 1. 本地预览（电脑 + 手机都能开）
node scripts/server.js 8125     # 或双击 start-server.bat
#   → 电脑: http://127.0.0.1:8125/index.html
#   → 手机: http://<电脑局域网IP>:8125/index.html （启动时会打印）

# 2. 生成"手机打开"引导页（含二维码）
node scripts/make-qr.js 8125

# 3. 渲染全部封面（16:9 / 3:4 / 9:16）
node scripts/make-covers.js

# 4. 每日 12:00 推送：生成三平台文案 + 渲染当日封面
node scripts/push.js

# 5. 自检
node scripts/check-site.js      # DOM 内容
node scripts/check-render.js    # JS 错误 / 横向溢出 / 手机底部导航（可传宽度，如 390）
node scripts/check-images.js    # 封面图片可加载
node scripts/check-mobile.js    # 手机端布局体检
node scripts/check-qr.js        # 二维码矩阵校验
```

> 封面渲染依赖本机 Chrome 或 Edge（脚本自动查找，也可设环境变量 `CHROME_PATH`）。

## 手机怎么打开

### ✅ 永久公网地址（推荐，电脑不用开）

👉 **https://userstar123.github.io/coldline/**

- 手机任何网络（WiFi / 4G / 5G）都能打开
- 每天 12:00 由 GitHub Actions 自动更新
- **电脑关机不影响**
- 可以加书签，或浏览器菜单「添加到主屏幕」

### 本地预览（开发用，改完先看效果）

- 电脑：`node scripts/server.js 8125` → http://127.0.0.1:8125/index.html
- 手机同 WiFi：http://<电脑局域网IP>:8125/index.html（启动时会打印）
- 临时公网：`node scripts/tunnel.js` → 打印 serveo 地址（电脑关掉就失效，仅临时演示用）
- 打不开时：以管理员身份运行 `scripts/open-firewall.bat` 放行 8125 端口

## 页面

| 页面 | 作用 |
| --- | --- |
| `index.html` | 今日头条：今日 3 条 + 倒计时 + 栏目入口 |
| `issue.html` | 往期：按日期归档，可按栏目筛选 |
| `article.html?date=2026-12-30&slot=1` | 单篇阅读页，含数字卡、金句、八卦角 |
| `covers.html` | 封面库：每期 3 张 × 3 平台比例，直接下载 |
| `publish.html` | 发布中心：选条目 → 选平台 → 复制文案 + 打开封面；**含每周四 · 七天产出总结（PPT 提纲）** |
| `weekly.html` | 周报页：周四汇报用，七天产出汇总 + PPT 提纲文字 |
| `about.html` | 栏目说明与订阅 |

## 每日工作流

1. **选题**：按「反常识 / 有现场 / 有链条 / 留一点八卦」四条标准，写 3 条进 `data/news.js`（格式见文件头注释）。
2. **12:00 推送**：`node scripts/push.js` 生成 `dist/YYYY-MM-DD/` 下每条的 公众号 / 小红书 / 抖音 文案与 `manifest.json`，并重渲染封面。
3. **发布**：打开 `publish.html` 复制文案、`covers.html` 下载封面，四端（网站 / 公众号 / 小红书 / 抖音）同步。
4. **20:00 复盘**：表现最好的一条，留作次日备选。

## 每周四 · 七天产出总结（PPT 提纲）

发布中心底部和 `weekly.html` 都会**自动汇总本周（周一~周日）**的推送条目，生成可直接粘进 PPT 的 6 页提纲：
封面总览 / 本周产出一览 / 栏目结构 / 平台与封面 / 本周金句 / 下周计划。

```bash
node scripts/export-weekly.js                 # 生成 dist/weekly-<周一日期>.txt
node scripts/export-weekly.js 2026-12-30      # 指定周内任意一天
node scripts/make-weekly-ppt.js               # 直接生成 dist/weekly-<周一日期>.pptx（6 页）
node scripts/make-weekly-ppt.js 2026-12-30    # 指定周内任意一天
```

也可以直接点发布中心里的「复制 PPT 文字」。想在 `data/news.js` 里手写周报内容，填 `weekly[周一起始日] = { slides:[{title, points:[]}] }` 即可覆盖自动版。

## 如何加一天

在 `data/news.js` 的 `issues` 里加一个日期 key（与下面同样的 `items` 结构），然后：

```bash
node scripts/make-covers.js    # 新条目的封面
node scripts/push.js           # 新当天的文案
```

## 定时任务（Windows）

```powershell
# 每天 12:00 运行
schtasks /Create /TN "算力冷线-每日推送" /TR "node D:\Users\DELL\Desktop\冷门新闻推送\scripts\push.js" /SC DAILY /ST 12:00
```

脚本只在「当天 = `data/news.js` 里某个期次日期」时才生成，缺当期会跳过并提示，不会编造新闻。

## 数据字段（`data/news.js`）

```js
"2026-12-31": {
  period: "第 002 期", date: "2026-12-31", weekday: "周四",
  items: [
    {
      slot: 1,                            // 当日第几条（1-3，对应封面 A/B/C）
      slug: "packaging",                  // ASCII 短名，用于封面文件名（避免中文/空格在 CDN 上出问题）
      tag: "芯片暗线",                    // 栏目
      kicker: "封面 A · 冷门视角",
      title: "标题（反常识钩子 + 具体细节）",
      hook: "一句话钩子",
      paragraphs: ["正文段落..."],
      facts: [{ k: "40%", v: "说明" }],
      signal: "尾部金句",
      gossip: "八卦角（可选）",
      cover: ["#0B1D26", "#5CF2D6"],      // 封面主题色 [背景, 强调色]
    }
  ]
}
```

## 目录结构

```
index.html / issue.html / article.html / covers.html / publish.html / about.html / phone.html
assets/
  css/site.css
  js/app.js
  covers/{wechat,red,douyin}/<date>-<slot>-<slug>.png
data/news.js
templates/cover.html
scripts/
  server.js  tunnel.js  make-qr.js  check-qr.js
  make-covers.js  push.js  export-weekly.js  make-weekly-ppt.js  make-weekly-ppt.py
  check-site.js  check-render.js  check-images.js  check-mobile.js  check-covers.py
start-server.bat
start-tunnel.bat
scripts/open-firewall.bat
tunnel.txt            # 当前公网地址（tunnel.js 写入）
dist/<date>/
```
