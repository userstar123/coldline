# -*- coding: utf-8 -*-
"""封面客观质检：尺寸 + 内容覆盖率 + 边缘裁切检查。"""
import sys, glob, os
from PIL import Image, ImageStat

def analyze(p):
    im = Image.open(p).convert("RGB")
    w, h = im.size
    st = ImageStat.Stat(im)
    var = max(st.var)
    # 内容覆盖率：与四角背景色差异明显的像素比例
    bg = im.getpixel((2, 2))
    px = im.load()
    sample = 6
    diff = 0; total = 0
    for yy in range(0, h, sample):
        for xx in range(0, w, sample):
            r, g, b = px[xx, yy]
            d = abs(r - bg[0]) + abs(g - bg[1]) + abs(b - bg[2])
            total += 1
            if d > 40: diff += 1
    cover = diff / total
    # 边缘裁切：最右/最下 4% 内的内容（文字通常会被裁）
    edge_l = sum(1 for yy in range(0, h, 8) for xx in range(0, int(w*0.02), 2)
                 if sum(abs(a-b) for a, b in zip(px[xx, yy], bg)) > 60)
    edge_b = sum(1 for yy in range(int(h*0.98), h, 2) for xx in range(0, w, 8)
                 if sum(abs(a-b) for a, b in zip(px[xx, yy], bg)) > 60)
    return dict(size=(w, h), var=round(var, 1), coverage=round(cover, 3),
                edge_l=edge_l, edge_b=edge_b, bytes=os.path.getsize(p))

def main():
    root = os.path.join(os.path.dirname(__file__), "..")
    files = sorted(glob.glob(os.path.join(root, "assets", "covers", "*", "*.png")))
    if not files:
        print("没有找到封面"); return
    ok = True
    for f in files:
        a = analyze(f)
        tag = "OK"
        if a["var"] < 300 or a["coverage"] < 0.05:
            tag = "SUSPICIOUS"; ok = False
        print(f"{tag:10s} {os.path.relpath(f, root)}  {a['size'][0]}x{a['size'][1]}  var={a['var']}  cover={a['coverage']}  edgeL={a['edge_l']} edgeB={a['edge_b']}  {a['bytes']//1024}KB")
    print("ALL OK" if ok else "SOME SUSPICIOUS")

if __name__ == "__main__":
    main()
