"""Vẽ icon app (quả tạ trên nền đỏ Tết). Cần Pillow: pip install pillow
    python tools/make_icons.py
"""
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "app" / "icons"
OUT.mkdir(parents=True, exist_ok=True)
RED = (200, 50, 42)
GOLD = (246, 196, 84)
WHITE = (255, 255, 255)


def draw(size, safe=1.0, rounded=True):
    s = 4  # vẽ to rồi thu nhỏ cho mịn
    W = size * s
    img = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if rounded:
        d.rounded_rectangle([0, 0, W - 1, W - 1], radius=int(W * 0.22), fill=RED)
    else:
        d.rectangle([0, 0, W, W], fill=RED)
    c = W / 2
    k = W * 0.36 * safe  # nửa chiều dài quả tạ
    # tay đòn
    bar_h = W * 0.055 * safe
    d.rounded_rectangle([c - k, c - bar_h, c + k, c + bar_h], radius=int(bar_h) - 2, fill=WHITE)
    # bánh tạ: 2 bánh mỗi đầu, to dần vào trong
    for sign in (-1, 1):
        for off, hh, ww in ((0.70, 0.30, 0.10), (0.52, 0.22, 0.09)):
            x = c + sign * k * off
            h = W * hh * safe / 2 * 1.0
            w = W * ww * safe / 2
            d.rounded_rectangle([x - w, c - h, x + w, c + h], radius=int(w * 0.6) - 2, fill=GOLD)
    return img.resize((size, size), Image.LANCZOS)


draw(192).save(OUT / "icon-192.png")
draw(512).save(OUT / "icon-512.png")
draw(512, safe=0.72, rounded=False).save(OUT / "icon-maskable-512.png")
# iOS tự bo góc, nên icon iOS để vuông, không trong suốt
draw(180, rounded=False).convert("RGB").save(OUT / "apple-touch-icon.png")
print("Đã tạo icon trong", OUT)
