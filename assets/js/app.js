/* 今日头条（算力冷线）—— 静态站点逻辑 */
(function () {
  const D = window.NEWS_DATA;
  if (!D) { console.error("[site] 缺少 data/news.js"); return; }

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s = "") => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* 夯实数据：把 issues 展开成扁平列表 */
  function flatten() {
    const out = [];
    Object.entries(D.issues || {}).forEach(([date, issue]) => {
      (issue.items || []).forEach(item => out.push({ ...item, date: item.date || date, period: issue.period, weekday: issue.weekday }));
    });
    return out.sort((a, b) => (b.date + b.slot).localeCompare(a.date + a.slot));
  }
  const ALL = flatten();
  const latestDate = ALL.length ? ALL.reduce((m, x) => (x.date > m ? x.date : m), ALL[0].date) : null;
  const latestItems = ALL.filter(x => x.date === latestDate).sort((a, b) => a.slot - b.slot);
  const isLatest = it => it.date === latestDate;

  /* 封面路径：文件名用 ascii slug，避免中文/空格在 CDN 或静态托管上出问题 */
  const coverBase = it => `${it.date}-${it.slot}-${it.slug || "item"}`;
  const coverPath = (it, w) => `assets/covers/${w}/${coverBase(it)}.png`;

  /* 当前视图 */
  const page = document.body.dataset.page || "issue";
  const params = new URLSearchParams(location.search);

  /* ---------- 主题 ---------- */
  function initTheme() {
    const saved = localStorage.getItem("cl-theme");
    if (saved) document.documentElement.dataset.theme = saved;
    const btn = $("#themeBtn");
    if (btn) btn.addEventListener("click", () => {
      const cur = document.documentElement.dataset.theme === "light" ? "dark" : "light";
      document.documentElement.dataset.theme = cur;
      localStorage.setItem("cl-theme", cur);
      updateThemeBtn();
    });
    updateThemeBtn();
  }
  function updateThemeBtn() {
    const btn = $("#themeBtn"); if (!btn) return;
    const light = document.documentElement.dataset.theme === "light";
    btn.setAttribute("aria-label", light ? "切换到暗色主题" : "切换到浅色主题");
    btn.innerHTML = light
      ? '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>'
      : '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  }

  /* ---------- 进度条 ---------- */
  function initProgress() {
    const bar = $("#progress"); if (!bar) return;
    const onScroll = () => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      bar.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + "%";
    };
    document.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ---------- 顶部时钟 & 倒计时 ---------- */
  function nextPush() {
    const now = new Date();
    const t = new Date(now); t.setHours(12, 0, 0, 0);
    if (now >= t) t.setDate(t.getDate() + 1);
    return t;
  }
  function fmtLeft(ms) {
    if (ms < 0) ms = 0;
    const h = Math.floor(ms / 3600000), m = Math.floor(ms % 3600000 / 60000), s = Math.floor(ms % 60000 / 1000);
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  function initClock() {
    const el = $("#clockText"); if (!el) return;
    const tick = () => {
      const n = new Date();
      el.textContent = `${String(n.getHours()).padStart(2, "0")}:${String(n.getMinutes()).padStart(2, "0")}:${String(n.getSeconds()).padStart(2, "0")}`;
      const cd = $("#countdownText");
      if (cd) cd.textContent = fmtLeft(nextPush() - n);
    };
    tick(); setInterval(tick, 1000);
  }

  /* ---------- 封面 img ---------- */
  function coverImg(it, w, cls = "") {
    return `<img class="${cls}" src="${esc(coverPath(it, w))}" alt="${esc(it.title)} 封面" loading="lazy">`;
  }

  /* ---------- 首页：今日三条 ---------- */
  function initIssue() {
    const hero = $("#heroLead"); if (!hero) return;
    const lead = latestItems[0];
    if (!lead) { hero.innerHTML = "<p>暂无数据</p>"; return; }

    hero.innerHTML = `
      <div class="badge"><span>●</span> ${esc(lead.date)} · ${esc(lead.weekday)} · 第 ${esc(lead.period.replace(/^第\s*/, ""))} 期</div>
      <h1>所有人都在抢 GPU，<br>今天真正值得看的，是这条<em>「冷线」</em>。</h1>
      <p class="lead">AI 产业链的钱，正在从“算得快”往“散得掉”的方向挪。下面是今天 12:00 推送的 3 条，按冷门程度排序。</p>
      <div class="meta">
        <span>推送时间 <b>每天 ${esc(D.site.pushTime)}</b></span>
        <span>本期 <b>3 条</b></span>
        <span>栏目 <b>芯片 · 算力 · 机器人 · 八卦</b></span>
      </div>
      <div class="countdown" style="margin-top:18px">下一次推送还有 <b id="countdownText">--:--:--</b></div>
    `;

    /* 侧栏：另外两条 */
    const side = $("#heroSide");
    if (side) {
      side.innerHTML = latestItems.slice(1).map((it, i) => `
        <a class="side-card" href="article.html?date=${esc(it.date)}&slot=${esc(it.slot)}">
          <span class="idx">0${it.slot}</span>
          <div>
            <div class="tagline">${esc(it.tag)}</div>
            <h3>${esc(it.title)}</h3>
            <p>${esc(it.hook || "")}</p>
          </div>
        </a>
      `).join("") + `<a class="side-card" href="issue.html" style="border-style:dashed">
          <span class="idx">→</span><div><div class="tagline">往期</div><h3>查看全部推送</h3><p>每天 12:00，3 条，按日期归档</p></div></a>`;
    }
    initClock();
    renderArchive("#archiveGrid", ALL, 0);
    renderPicker();
  }

  /* ---------- 卡片 ---------- */
  function cardHTML(it) {
    return `
      <article class="news-card">
        ${isLatest(it) ? '<span class="latest-flag">今日推送</span>' : ""}
        <a class="cover-wrap" href="article.html?date=${esc(it.date)}&slot=${esc(it.slot)}">
          ${coverImg(it, "wechat")}
        </a>
        <div class="body">
          <div class="eyebrow"><span class="tag">${esc(it.tag)}</span><span>${esc(it.date)}</span></div>
          <a href="article.html?date=${esc(it.date)}&slot=${esc(it.slot)}"><h3>${esc(it.title)}</h3></a>
          <p class="hook">${esc(it.hook || "")}</p>
          <div class="signal">${esc(it.signal || "")}</div>
        </div>
      </article>`;
  }

  /* ---------- 归档（往期页 + 首页） ---------- */
  const state = { filter: "全部", limit: 3 };
  function renderArchive(sel, list, limit) {
    const root = $(sel); if (!root) return;
    let filtered = list;
    if (state.filter !== "全部") filtered = list.filter(x => x.tag === state.filter);
    const groups = {};
    filtered.forEach(it => { (groups[it.date] = groups[it.date] || []).push(it); });
    const dates = Object.keys(groups).sort((a, b) => b.localeCompare(a));
    let shown = 0, html = "";
    for (const d of dates) {
      const items = groups[d].sort((a, b) => a.slot - b.slot);
      const part = items.slice(0, Math.max(0, limit - shown));
      shown += part.length;
      html += `<div class="issue-group">
        <div class="issue-label"><b>${esc(d)}</b><span>${esc(items[0].weekday || "")} · ${esc(items[0].period || "")}${isLatest(items[0]) ? " · 最新" : ""}</span></div>
        <div class="card-grid">${part.map(cardHTML).join("")}</div>
      </div>`;
      if (shown >= limit) break;
    }
    root.innerHTML = html || `<p style="color:var(--ink-3)">这个栏目还没有推送。</p>`;
    const more = $("#loadMore");
    if (more) more.style.display = filtered.length > shown ? "" : "none";
  }

  /* 栏目过滤 */
  function renderPicker() {
    const picker = $("#tagPicker"); if (!picker) return;
    const tags = ["全部", ...Array.from(new Set(ALL.map(x => x.tag)))];
    picker.innerHTML = tags.map(t => `<button class="pill" aria-pressed="${t === state.filter}" data-tag="${esc(t)}">${esc(t)}</button>`).join("");
    picker.addEventListener("click", e => {
      const b = e.target.closest(".pill"); if (!b) return;
      state.filter = b.dataset.tag;
      $$(".pill", picker).forEach(p => p.setAttribute("aria-pressed", p === b ? "true" : "false"));
      renderArchive("#archiveGrid", ALL, state.limit);
    });
    const more = $("#loadMore");
    if (more) more.addEventListener("click", () => { state.limit += 3; renderArchive("#archiveGrid", ALL, state.limit); });
  }

  /* ---------- 往期页 ---------- */
  function initArchivePage() {
    if (!$("#archiveGrid")) return;
    state.limit = 99; // 往期页默认全展开
    renderPicker();
    renderArchive("#archiveGrid", ALL, 999);
    const more = $("#loadMore"); if (more) more.style.display = "none";
  }

  /* ---------- 阅读页 ---------- */
  function initArticle() {
    const root = $("#reader"); if (!root) return;
    const date = params.get("date"), slot = params.get("slot");
    let it = ALL.find(x => x.date === date && String(x.slot) === String(slot));
    if (!it) it = latestItems[0];
    if (!it) { root.innerHTML = "<p>没有找到这篇文章。</p>"; return; }
    document.title = `${it.title} · ${D.site.name}`;

    const idx = ALL.indexOf(it);
    const next = ALL[idx + 1];
    const prev = ALL[idx - 1];

    root.innerHTML = `
      <div class="reader-top"><a class="back" href="issue.html#${esc(it.date)}">← 返回往期</a></div>
      <header class="article-head">
        <div class="eyebrow">${esc(it.tag)} · ${esc(it.date)} · ${esc(it.weekday || "")} · 第 ${esc(String(it.period || "").replace(/^第\s*/, ""))} 期</div>
        <h1>${esc(it.title)}</h1>
        <p class="hook">${esc(it.hook || "")}</p>
        <div class="article-meta">
          <span>每日 12:00 推送</span><span>第 ${esc(it.slot)}/3 条</span><span>来源：${esc(D.site.name)}</span>
        </div>
      </header>
      <div class="article-cover">${coverImg(it, "wechat")}</div>
      <div class="article-body">
        ${(it.paragraphs || []).map(p => `<p>${esc(p)}</p>`).join("")}
      </div>
      <div class="fact-row">
        ${(it.facts || []).map(f => `<div class="fact"><b>${esc(f.k)}</b><span>${esc(f.v)}</span></div>`).join("")}
      </div>
      ${it.signal ? `<div class="signal-block">「${esc(it.signal)}」</div>` : ""}
      ${it.gossip ? `<div class="gossip-block"><b style="color:var(--violet)">八卦角 / 彩蛋：</b>${esc(it.gossip)}</div>` : ""}
      <div class="article-end">
        <button class="btn primary" id="copyWechat">复制公众号版文案</button>
        <a class="btn" href="publish.html">去看发布中心（三平台文案 + 封面）</a>
      </div>
      <div class="next-issue">
        <div class="kicker" style="font-family:var(--mono);font-size:11px;letter-spacing:.2em;color:var(--accent)">接下来</div>
        <div class="next-grid">
          ${prev ? `<a class="next-card" href="article.html?date=${esc(prev.date)}&slot=${esc(prev.slot)}"><b>← 上一条</b><span>${esc(prev.title)}</span></a>` : ""}
          ${next ? `<a class="next-card" href="article.html?date=${esc(next.date)}&slot=${esc(next.slot)}"><b>下一条 →</b><span>${esc(next.title)}</span></a>` : ""}
        </div>
      </div>
    `;
    const btn = $("#copyWechat");
    if (btn) btn.addEventListener("click", async () => {
      await copyText(wechatCopy(it)); toast("已复制公众号版文案");
    });
  }

  /* ---------- 发布中心 ---------- */
  function wechatCopy(it) {
    return `【${it.tag}】${it.title}\n\n${it.hook || ""}\n\n${(it.paragraphs || []).join("\n\n")}\n\n${(it.facts || []).map(f => `${f.k}｜${f.v}`).join("\n")}\n\n「${it.signal || ""}」\n\n每天 12:00，我们推送 3 条别人没在聊的冷线。\n#${D.site.name}`;
  }
  function xhsCopy(it) {
    return `🔥${it.tag}｜${it.title}\n\n${it.hook || ""}\n\n${(it.paragraphs || []).slice(0, 2).join("\n\n")}\n\n📌 ${(it.facts || []).map(f => `${f.k} ${f.v}`).join("\n📌 ")}\n\n${it.signal || ""}\n\n#信息产业 #芯片 #AI #机器人 #冷门新闻 #科技资讯 #算力`;
  }
  function douyinCopy(it) {
    return `${it.title}\n${(it.paragraphs || [])[0] || ""}\n${it.signal || ""}\n#芯片 #AI #机器人 #冷门科技 #算力`;
  }
  const PLATFORMS = {
    wechat: { label: "微信公众号", coverLabel: "公众号 16:9 封面", text: wechatCopy },
    red: { label: "小红书", coverLabel: "小红书 3:4 封面", text: xhsCopy },
    douyin: { label: "抖音", coverLabel: "抖音 9:16 封面", text: douyinCopy },
  };
  function publishHTML(it, platform) {
    const pf = PLATFORMS[platform] || PLATFORMS.wechat;
    const cover = coverPath(it, platform);
    const extra = platform === "wechat" ? "" :
      `<div class="thumb"><a href="${esc(coverPath(it, "wechat"))}" target="_blank" rel="noopener">${coverImg(it, "wechat")}</a><div class="name">公众号 16:9 封面</div></div>`;
    return `
      <div class="panel">
        <h3>${esc(pf.label)} · 文案</h3>
        <p class="sub">${esc(it.tag)} · ${esc(it.date || "备选稿")} · 第 ${esc(it.slot)}/3 条</p>
        <div class="copy-box" id="copyBox">${esc(pf.text(it))}</div>
        <div class="copy-actions">
          <button class="btn primary" id="copyMain">复制文案</button>
          <a class="btn" href="${esc(cover)}" target="_blank" rel="noopener">打开封面图 ↗</a>
        </div>
        <div class="cover-thumbs" style="grid-template-columns:1fr 1fr">
          <div class="thumb"><a href="${esc(cover)}" target="_blank" rel="noopener">${coverImg(it, platform)}</a><div class="name">${esc(pf.coverLabel)}</div></div>
          ${extra}
        </div>
      </div>`;
  }
  function initPublish() {
    const root = $("#publishRoot"); if (!root) return;
    let cur = 0, platform = "wechat";
    const options = [...latestItems, ...(D.drafts || [])];
    const render = () => {
      const it = options[cur];
      root.innerHTML = `
        <div class="panel" style="margin-bottom:18px">
          <h3>选择推送条目</h3>
          <p class="sub">本期 ${latestItems.length} 条已排期，备选稿在推送后替换</p>
          <div class="pill-row" id="itemPicker">
            ${options.map((o, i) => `<button class="pill" aria-pressed="${i === cur}" data-i="${i}">${o.date ? esc(o.date) : "备选"} · 第${o.slot}条</button>`).join("")}
          </div>
          <div style="font-size:13px;color:var(--ink-3)">当前条目：<b style="color:var(--ink)">${esc(it.title)}</b></div>
        </div>
        <div class="platform-tabs" id="platPicker">
          <button class="pill W" aria-pressed="${platform === "wechat"}" data-p="wechat">微信公众号</button>
          <button class="pill red" aria-pressed="${platform === "red"}" data-p="red">小红书</button>
          <button class="pill douyin" aria-pressed="${platform === "douyin"}" data-p="douyin">抖音</button>
        </div>
        <div id="pubPanel"></div>
      `;
      $("#pubPanel").innerHTML = publishHTML(it, platform);
      const copyBtn = $("#copyMain");
      if (copyBtn) copyBtn.addEventListener("click", async () => {
        await copyText($("#copyBox").textContent); toast("已复制文案");
      });
      $("#itemPicker").onclick = e => { const b = e.target.closest("[data-i]"); if (b) { cur = +b.dataset.i; render(); } };
      $("#platPicker").onclick = e => { const b = e.target.closest("[data-p]"); if (b) { platform = b.dataset.p; render(); } };
    };
    render();
  }

  /* ---------- 周报（每周四的七天产出总结 · PPT 提纲） ---------- */
  function startOfWeek(d) {
    // 周一为一周的开始
    const x = new Date(d); x.setHours(0, 0, 0, 0);
    const dow = (x.getDay() + 6) % 7; // Mon=0
    x.setDate(x.getDate() - dow);
    return x;
  }
  function isoDate(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }
  function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }

  function weekKeyOf(dateStr) { return isoDate(startOfWeek(new Date(dateStr + "T12:00:00"))); }

  /* 自动汇总：本周（周一~周日）已推送的条目 */
  function weekSummary() {
    const now = new Date();
    const mon = startOfWeek(now);
    const sun = addDays(mon, 6);
    const from = isoDate(mon), to = isoDate(sun);
    const items = ALL.filter(it => it.date >= from && it.date <= to)
      .sort((a, b) => a.date.localeCompare(b.date) || a.slot - b.slot);
    const tags = [...new Set(items.map(it => it.tag))];
    const dataCount = items.filter(it => (it.facts || []).length).length;
    const coverCount = items.length * 3;
    const signals = items.map(it => it.signal).filter(Boolean);
    return { from, to, items, tags, dataCount, coverCount, signals };
  }

  /* 生成 PPT 每页的 {title, points} 结构（自动版） */
  function buildWeeklySlides() {
    const sum = weekSummary();
    const D2 = D;
    const slides = [];

    slides.push({
      title: "封面 · 七天产出总览",
      points: [
        `周期：${sum.from} ~ ${sum.to}（周一至周日）`,
        `推送天数：${new Set(sum.items.map(x => x.date)).size} 天`,
        `共产出：${sum.items.length} 条新闻 · ${sum.coverCount} 张封面`,
        `覆盖栏目：${sum.tags.join(" / ") || "—"}`,
        `栏目定位：「${D2.site.slogan || ""}」`,
      ],
    });

    slides.push({
      title: "一、本周产出一览",
      points: [
        ...sum.items.map(it => `第${it.slot}条 · [${it.tag}] ${it.title}`),
        sum.items.length ? `共 ${sum.items.length} 条，覆盖 ${sum.tags.length} 个栏目` : "本周暂无推送数据",
      ],
    });

    const byTag = {};
    sum.items.forEach(it => { (byTag[it.tag] = byTag[it.tag] || []).push(it); });
    slides.push({
      title: "二、栏目结构（按条数）",
      points: Object.entries(byTag).map(([tag, arr]) => `${tag}：${arr.length} 条（${arr.map(a => a.date).join("、")}）`),
    });

    slides.push({
      title: "三、平台与封面",
      points: [
        `推送平台：${D2.site.platforms.join(" / ")}`,
        `每条配备 3 套封面：公众号 16:9（1080×608）/ 小红书 3:4（900×1200）/ 抖音 9:16（720×1280）`,
        `本周封面：${sum.coverCount} 张，均在 assets/covers 下可直接取用`,
        `每日推送时间：${D2.site.pushTime}`,
      ],
    });

    slides.push({
      title: "四、内容亮点（本周金句）",
      points: sum.signals.slice(0, 6).map(s => `「${s}」`),
    });

    slides.push({
      title: "五、下周计划",
      points: [
        `延续 12:00 每日 3 条推送，节奏不变`,
        `栏目重心：${sum.tags.slice(0, 3).join("、") || "芯片暗线、AI 生产链、机器人"}`,
        `备选题库：Git 备用稿 ${(D2.drafts || []).length} 条，按热度替换`,
        `目标：本周 ${sum.items.length} 条 → 下周 ≥ ${Math.max(sum.items.length, 3)} 条`,
      ],
    });

    return { sum, slides };
  }

  /* 拼成可直接粘进 PPT 的纯文本 */
  function weeklyOutlineText() {
    const { sum, slides } = buildWeeklySlides();
    const head = `算力冷线 · 周报（${sum.from} ~ ${sum.to}）\n`;
    const body = slides.map((s, i) => `[第${i + 1}页] ${s.title}\n` + s.points.map(p => `  · ${p}`).join("\n")).join("\n\n");
    return head + "\n" + body;
  }

  function initWeekly() {
    const root = $("#weeklyRoot"); if (!root) return;
    const { sum, slides } = buildWeeklySlides();
    const tagColors = ["var(--accent)", "var(--warm)", "var(--violet)", "var(--hot)"];
    const tagChips = sum.tags.map((t, i) => `<span class="tag-chip" style="background:color-mix(in srgb,${tagColors[i % 4]} 16%,transparent);color:${tagColors[i % 4]};border-color:color-mix(in srgb,${tagColors[i % 4]} 35%,transparent)">${esc(t)}</span>`).join("");
    const cards = slides.map((s, i) => `
      <div class="weekly-slide">
        <div class="weekly-slide-head"><span class="weekly-no">P${i + 1}</span><b>${esc(s.title)}</b></div>
        <ul class="weekly-points">${(s.points || []).map(p => `<li>${esc(p)}</li>`).join("")}</ul>
      </div>`).join("");

    root.innerHTML = `
      <div class="panel">
        <div class="weekly-top">
          <div>
            <h3>每周四 · 七天产出总结</h3>
            <p class="sub">${esc(sum.from)} ~ ${esc(sum.to)} · PPT 提纲已生成，可直接复制进 PowerPoint</p>
          </div>
          <div class="weekly-kpi">
            <div><b>${sum.items.length}</b><span>条新闻</span></div>
            <div><b>${sum.coverCount}</b><span>张封面</span></div>
            <div><b>${sum.tags.length}</b><span>个栏目</span></div>
          </div>
        </div>
        <div class="weekly-tags">${tagChips || '<span style="color:var(--ink-3);font-size:13px">本周暂无推送</span>'}</div>
        <div class="copy-actions" style="margin-top:4px">
          <button class="btn primary" id="copyWeekly">复制 PPT 文字（纯文本）</button>
          <a class="btn" href="weekly.html">打开周报页 ↗</a>
        </div>
      </div>
      <div class="weekly-slides">${cards}</div>
    `;
    const btn = $("#copyWeekly");
    if (btn) btn.addEventListener("click", async () => { await copyText(weeklyOutlineText()); toast("已复制周报 PPT 文字"); });
  }
  window.weeklyOutlineText = weeklyOutlineText;

  /* ---------- 复制 & toast ---------- */
  async function copyText(t) {
    try { await navigator.clipboard.writeText(t); }
    catch { const ta = document.createElement("textarea"); ta.value = t; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove(); }
  }
  function toast(msg) {
    const t = $("#toast"); if (!t) return;
    t.textContent = msg; t.classList.add("show");
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 1800);
  }
  window.copyText = copyText; window.toast = toast;

  /* ---------- 订阅 ---------- */
  function initSubscribe() {
    const form = $("#subscribeForm"); if (!form) return;
    form.addEventListener("submit", e => {
      e.preventDefault();
      const email = $("#subEmail").value.trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { toast("请输入有效的邮箱地址"); return; }
      const list = JSON.parse(localStorage.getItem("cl-subs") || "[]");
      if (!list.includes(email)) { list.push(email); localStorage.setItem("cl-subs", JSON.stringify(list)); }
      e.target.reset(); toast("已订阅，每天 12:00 见（本地演示，不会真的发邮件）");
    });
  }

  /* 启动 */
  initTheme(); initProgress(); initClock(); initIssue(); initArchivePage(); initArticle(); initPublish(); initWeekly(); initSubscribe();
  // 全局时钟兜底（倒计时元素在首页异步出现）
  setTimeout(() => { if ($("#countdownText")) { const n = new Date(); $("#countdownText").textContent = fmtLeft(nextPush() - n); } }, 0);
})();
