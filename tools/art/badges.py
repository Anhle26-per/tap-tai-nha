"""Cắt 12 dáng của linh thú từ app/img/buddy/moves thành tấm huy hiệu app/img/badges.webp (4 cột, 3 hàng).
Thứ tự phải khớp với BADGES trong app/wins.js. Chạy: python tools/art/badges.py"""
import re
from PIL import Image

PICK = [("dance", 6), ("chop", 16), ("dip", 9), ("spicy", 6),            # 1, 10, 25, 50 buổi
        ("petted", 6), ("sideplank", 19), ("eat", 6), ("burpee", 28),     # 7, 21 ngày; 1, 10 kỷ lục
        ("startle", 12), ("stpigeon", 19), ("stcobra", 15), ("chop", 39)]  # tập nhanh, thử thách, yoga, tổng tạ
CELL, PAD = 192, 8
txt = open("app/buddy-clips.js", encoding="utf-8").read()
size = {m[0]: (int(m[1]), int(m[2])) for m in re.findall(r"^\s+(\w+): \{ n: \d+, w: (\d+), h: (\d+)", txt, re.M)}
out = Image.new("RGBA", (CELL * 4, CELL * 3))
for i, (name, f) in enumerate(PICK):
    w, h = size[name]
    im = Image.open(f"app/img/buddy/moves/{name}.webp").convert("RGBA").crop((f % 5 * w, f // 5 * h, f % 5 * w + w, f // 5 * h + h))
    im = im.crop(im.split()[3].point(lambda a: 255 if a > 40 else 0).getbbox())
    k = (CELL - 2 * PAD) / max(im.size)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    out.paste(im, (i % 4 * CELL + (CELL - im.width) // 2, i // 4 * CELL + (CELL - im.height) // 2), im)
out.save("app/img/badges.webp", quality=86, method=6)
