# -*- coding: utf-8 -*-
"""每周四 七天产出总结 → .pptx（一页一张幻灯片，16:9）。
用法：python make-weekly-ppt.py [周内任意一天 YYYY-MM-DD]
输出：dist/weekly-<周一日期>.pptx
"""
import datetime as dt
import json
import os
import re
import sys

from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data", "news.js")

BG = RGBColor(0x0B, 0x14, 0x1C)
INK = RGBColor(0xE6, 0xF1, 0xF5)
DIM = RGBColor(0x9F, 0xB4, 0xC2)
ACCENT = RGBColor(0x5C, 0xF2, 0xD6)
WARM = RGBColor(0xFF, 0xD1, 0x66)


def load_data():
    src = open(DATA, encoding="utf-8").read()
    # node 里取数更稳，这里用 node 输出 JSON
    import subprocess
    node = os.environ.get("NODE_EXE")
    if not node:
        # 兜底：DSH 运行时自带的 node，或 PATH 里的 node
        for cand in (
            "C:/Users/DELL/.dsh/dsh-runtimes/dsh-primary-runtime/dependencies/node/bin/node.exe",
            "node",
        ):
            try:
                subprocess.run([cand, "-v"], capture_output=True, timeout=10)
                node = cand
                break
            except Exception:
                continue
    if not node:
        raise SystemExit("找不到 node，请设置环境变量 NODE_EXE")
    js = (
        "const s=require('fs').readFileSync(%r,'utf8');"
        "const w={};new Function('window',s+';return window.NEWS_DATA;')(w);"
        "process.stdout.write(JSON.stringify(w.NEWS_DATA));" % DATA
    )
    out = subprocess.run([node, "-e", js], capture_output=True, text=True, encoding="utf-8")
    if out.returncode != 0:
        raise SystemExit("读取 data/news.js 失败: " + out.stderr[:400])
    return json.loads(out.stdout)


def start_of_week(d):
    return d - dt.timedelta(days=d.weekday())


def collect(data, from_s, to_s):
    items = []
    for date, issue in (data.get("issues") or {}).items():
        if date < from_s or date > to_s:
            continue
        for it in issue.get("items") or []:
            it = dict(it)
            it["date"] = date
            items.append(it)
    items.sort(key=lambda x: (x["date"], x.get("slot", 0)))
    return items


def build_slides(data, items, frm, to):
    tags = []
    for it in items:
        if it["tag"] not in tags:
            tags.append(it["tag"])
    slides = [
        {
            "title": "封面 · 七天产出总览",
            "points": [
                f"周期：{frm} ~ {to}（周一至周日）",
                f"推送天数：{len(set(x['date'] for x in items))} 天",
                f"共产出：{len(items)} 条新闻 · {len(items) * 3} 张封面",
                f"覆盖栏目：{' / '.join(tags) or '—'}",
                f"栏目定位：「{data.get('site', {}).get('slogan', '')}」",
            ],
        },
        {
            "title": "一、本周产出一览",
            "points": [f"第{it.get('slot')}条 · [{it['tag']}] {it['title']}" for it in items],
        },
        {
            "title": "二、栏目结构（按条数）",
            "points": [f"{t}：{sum(1 for x in items if x['tag'] == t)} 条" for t in tags],
        },
        {
            "title": "三、平台与封面",
            "points": [
                f"推送平台：{' / '.join(data.get('site', {}).get('platforms', []))}",
                "每条配备 3 套封面：公众号 16:9 / 小红书 3:4 / 抖音 9:16",
                f"本周封面：{len(items) * 3} 张，均在 assets/covers 下可直接取用",
                f"每日推送时间：{data.get('site', {}).get('pushTime', '12:00')}",
            ],
        },
        {
            "title": "四、内容亮点（本周金句）",
            "points": [f"「{it['signal']}」" for it in items if it.get("signal")][:6],
        },
        {
            "title": "五、下周计划",
            "points": [
                "延续 12:00 每日 3 条推送，节奏不变",
                f"栏目重心：{'、'.join(tags[:3]) or '芯片暗线、AI 生产链、机器人'}",
                f"备选题库：{len(data.get('drafts') or [])} 条，按热度替换",
                f"目标：本周 {len(items)} 条 → 下周 ≥ {max(len(items), 3)} 条",
            ],
        },
    ]
    return slides


def set_bg(slide, color):
    fill = slide.background.fill
    fill.solid()
    fill.fore_color.rgb = color


def add_text(slide, left, top, width, height, text, size=18, color=INK, bold=False, align=PP_ALIGN.LEFT):
    box = slide.shapes.add_textbox(left, top, width, height)
    tf = box.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.alignment = align
    r = p.add_run()
    r.text = text
    r.font.size = Pt(size)
    r.font.color.rgb = color
    r.font.bold = bold
    r.font.name = "Microsoft YaHei"
    return box


def add_bullets(slide, left, top, width, height, points, size=16):
    box = slide.shapes.add_textbox(left, top, width, height)
    tf = box.text_frame
    tf.word_wrap = True
    for i, pt in enumerate(points):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.space_after = Pt(8)
        r = p.add_run()
        r.text = "· " + pt
        r.font.size = Pt(size)
        r.font.color.rgb = INK
        r.font.name = "Microsoft YaHei"
    return box


def main():
    data = load_data()
    base = dt.date.today()
    if len(sys.argv) > 1:
        base = dt.datetime.strptime(sys.argv[1], "%Y-%m-%d").date()
    mon = start_of_week(base)
    sun = mon + dt.timedelta(days=6)
    frm, to = mon.isoformat(), sun.isoformat()
    items = collect(data, frm, to)
    slides_data = build_slides(data, items, frm, to)

    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank = prs.slide_layouts[6]

    for i, sd in enumerate(slides_data):
        slide = prs.slides.add_slide(blank)
        set_bg(slide, BG)
        # 顶部小标签
        add_text(slide, Inches(0.7), Inches(0.45), Inches(9), Inches(0.5),
                 f"算力冷线 · 周报 · {frm} ~ {to}", 12, DIM)
        # 标题
        add_text(slide, Inches(0.7), Inches(0.95), Inches(12), Inches(0.9),
                 sd["title"], 30, ACCENT, bold=True)
        # 分隔线
        line = slide.shapes.add_shape(1, Inches(0.7), Inches(1.85), Inches(11.9), Emu(12700))
        line.fill.solid(); line.fill.fore_color.rgb = ACCENT
        line.line.fill.background()
        # 正文
        add_bullets(slide, Inches(0.75), Inches(2.15), Inches(11.8), Inches(4.6), sd["points"], 16)
        # 页码
        add_text(slide, Inches(11.6), Inches(6.95), Inches(1.0), Inches(0.4),
                 f"{i + 1}/{len(slides_data)}", 11, DIM, align=PP_ALIGN.RIGHT)

    out_dir = os.path.join(ROOT, "dist")
    os.makedirs(out_dir, exist_ok=True)
    out = os.path.join(out_dir, f"weekly-{frm}.pptx")
    prs.save(out)
    print("已生成:", os.path.relpath(out, ROOT))
    print(f"共 {len(slides_data)} 页 · {len(items)} 条新闻 · {frm} ~ {to}")


if __name__ == "__main__":
    main()
