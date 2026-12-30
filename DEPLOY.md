# 部署到 GitHub Pages（手机随时打开，电脑不用常开）

## ✅ 当前部署状态（已完成）

- 站点地址：**https://userstar123.github.io/coldline/**
- 仓库：https://github.com/userstar123/coldline
- Pages 已开启（Source: GitHub Actions）✅
- 首次部署成功，Actions 里 `Deploy to GitHub Pages` 已变绿 ✅
- 每天 12:00（北京时间）自动重新构建部署

**以后更新内容**：改 `data/news.js` → `git add -A && git commit -m "日期" && git push` → 等 2 分钟，Pages 自动更新。

---

以下是**首次搭建**的完整步骤（已完成，留作参考）。

完成后你会得到一个永久公网地址，形如：

```
https://<你的用户名>.github.io/<仓库名>/
```

手机随时打开，**电脑关机也不影响**——因为网站文件在 GitHub 上，每天 12:00 由 GitHub Actions 自动重新部署。

---

## 一、在 GitHub 建一个空仓库

1. 打开 https://github.com/new
2. Repository name 填一个英文名，比如 `coldline`
3. 选 **Public**（私有仓库的 Pages 需要付费）
4. **不要**勾选 "Add a README file"（否则和本地冲突）
5. 点 Create repository

建好后，仓库地址是：

```
https://github.com/<你的用户名>/<仓库名>.git
```

---

## 二、把代码推上去

在项目目录下执行（把地址换成你自己的）：

```bash
git init
git add -A
git commit -m "init 算力冷线"
git branch -M main
git remote add origin https://github.com/<你的用户名>/<仓库名>.git
git push -u origin main
```

> 第一次 push 会让你登录 GitHub：浏览器会弹出授权窗口，或者输入用户名 + **Personal Access Token**（不是密码）。
> 如果提示需要凭据，去 https://github.com/settings/tokens 生成一个带 `repo` 权限的经典 token，把 token 当密码用。

---

## 三、开启 Pages（关键一步）

1. 打开仓库 → **Settings** → 左侧 **Pages**
2. "Build and deployment" → **Source** 选 **GitHub Actions**
3. 不用选分支，因为我们的 workflow 用的是 `actions/deploy-pages`

保存后，每次 push 到 `main` 都会自动部署；`schedule` 每天 12:00（北京时间）也会自动跑一次。

---

## 四、验证

推送后打开 **Actions** 标签页，看到 `Deploy to GitHub Pages` 变绿就成功了。

站点地址：

```
https://<你的用户名>.github.io/<仓库名>/
```

第一次部署通常 1~3 分钟。可以在浏览器打开确认。

---

## 五、每天 12:00 自动更新是怎么实现的

`.github/workflows/deploy.yml` 里：

```yaml
schedule:
  - cron: "0 4 * * *"   # 每天 04:00 UTC = 北京时间 12:00
```

也就是说：**只要仓库里 `data/news.js` 有当天日期的新闻，到点 GitHub 就会自动重新构建并部署**。

你平时只需要：

1. 在 `data/news.js` 里加当天 3 条（格式见 README）
2. `git add -A && git commit -m "2026-12-31" && git push`

推送后 Pages 立刻更新，不用等 12:00。

> ⚠️ 注意：**GitHub Actions 的定时任务不保证精确到秒**，高峰期可能延迟几分钟到几十分钟，正常现象。
> 另外，公开仓库的定时任务 60 天内如果仓库无任何活动，GitHub 可能会暂停 schedule。保持偶尔 push 即可。

---

## 六、不用电脑也能更新（可选）

如果你不想开电脑改文件，可以直接在 GitHub 网页上编辑：

1. 打开仓库 → `data/news.js` → 右上角铅笔图标（Edit）
2. 按格式加当天的 3 条
3. 页面下方选 "Commit changes" → 提交

提交后自动部署，手机上刷新就能看到。

---

## 七、常见问题

**Q: 部署失败？**
A: 看 Actions 里的日志。常见原因：
- 没有在 Settings → Pages 里选 `GitHub Actions`
- 仓库是 Private，但免费账号的 Pages 需要 Public

**Q: 封面图 404？**
A: workflow 里会先跑 `node scripts/make-covers.js` 渲染封面，确认 Actions 日志里 "Render covers" 是绿的。
如果 Chromium 装不上，可手动把本地 `assets/covers/` 提交上去（它们本来就是静态文件）。

**Q: 想换域名 / 自定义域名？**
A: Settings → Pages → Custom domain。

**Q: 本地怎么预览部署效果？**
A: `node scripts/build-pages.js https://x.github.io/coldline` 然后看 `dist-pages/`。
