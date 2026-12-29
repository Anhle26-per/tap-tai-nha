"""Nhận ảnh Flow vừa tải về (theo thứ tự tải), lưu ảnh gốc và xuất WebP 800x450.

    python assets/flow_prompts/ingest.py gym_m keo-xa-may squat-ta-don ... --sheet out.jpg
    python assets/flow_prompts/ingest.py gym_m keo-xa-may --reuse       # làm lại từ ảnh gốc đã có
Bộ: gym_m, gym_f, yoga_m, yoga_f. Chỉ nhận tệp .jpg/.png do Flow đặt tên (đuôi _8 ký tự hex)
mới hơn lần nhận trước; số tệp phải đúng bằng số slug.
"""
import argparse
import io
import re
import shutil
import sys
import time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parent.parent.parent
RAW = ROOT / "assets" / "flow_in"
OUT = {
    "gym_m": ROOT / "app/img/exercises",
    "gym_f": ROOT / "app/img/exercises/f",
    "yoga_m": ROOT / "app/img/yoga",
    "yoga_f": ROOT / "app/img/yoga/f",
}
NAME = re.compile(r"_[0-9a-f]{8}\.(jpg|jpeg|png)$", re.I)
MAX_KB = 58


BG = np.array([247.0, 243.0, 237.0], np.float32)


def _blur(a, r):
    """Làm mờ hộp 3 lần (gần Gaussian) cho mảng 2 chiều float."""
    for _ in range(3):
        for ax in (0, 1):
            pad = [(0, 0), (0, 0)]
            pad[ax] = (r + 1, r)
            c = np.cumsum(np.pad(a, pad, mode="edge"), axis=ax, dtype=np.float64)
            n = a.shape[ax]
            hi = np.take(c, np.arange(2 * r + 1, 2 * r + 1 + n), axis=ax)
            lo = np.take(c, np.arange(0, n), axis=ax)
            a = ((hi - lo) / (2 * r + 1)).astype(np.float32)
    return a


def flatten(im):
    """Đưa nền kem về đúng BG, bỏ bóng tường và đường nối giữa; giữ người, dụng cụ, bóng sát sàn."""
    a = np.asarray(im, np.float32)
    lum = a.mean(axis=2)
    # Nền: sáng, sắc kem (tỉ lệ kênh ổn định dù tối hay sáng), và mịn (ít chi tiết)
    r, g, b = (a[:, :, i] / np.maximum(lum, 1) for i in range(3))
    # Bóng tường càng tối càng ngả ấm; thảm xám và giày xám thì không, da người thì ấm hơn nhiều
    warm_min = 0.03 + np.maximum(0, 215 - lum) * 0.0017
    cream = (lum > 125) & (r - b > warm_min) & (r - b < 0.36) & (r - g < 0.15) & (r > g - 0.005) & (g > b - 0.005)
    detail = np.abs(lum - _blur(lum, 3))
    bg = cream & (_blur(detail, 2) < 1.6)
    m = Image.fromarray((bg * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.MaxFilter(9))
    # Bỏ các mảng nhỏ lẻ (da sáng, giày): nền phải chiếm phần lớn vùng lân cận
    solid = _blur((np.asarray(m) > 128).astype(np.float32), 9)
    bg = (np.asarray(m) > 128) & (solid > 0.55)
    w = bg.astype(np.float32)
    den = _blur(w, 14)
    far = _blur(w, 90)
    field = np.empty_like(a)
    for c in range(3):
        near = _blur(a[:, :, c] * w, 14) / np.maximum(den, 1e-3)
        wide = _blur(a[:, :, c] * w, 90) / np.maximum(far, 1e-3)
        k = np.clip(den / 0.25, 0, 1)
        field[:, :, c] = near * k + wide * (1 - k)
    flat = np.minimum(a * np.clip(BG / np.maximum(field, 90), 0.9, 1.6), BG)
    # Người và dụng cụ chỉ nâng sáng nhẹ, đều nhau để không loang
    gain = float(np.clip(BG.mean() / np.median(field.mean(axis=2)), 0.95, 1.12))
    soft = np.asarray(Image.fromarray((bg * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2)), np.float32) / 255
    soft = soft[:, :, None]
    near_bg = np.clip(cream * np.clip(_blur(w, 6) * 3, 0, 1), 0, 1)[:, :, None]
    subject = np.clip(a * gain, 0, 255) * (1 - near_bg) + flat * near_bg
    out = np.minimum(subject * (1 - soft) + BG * soft, BG)
    # Xóa vệt rất nhạt còn sót (đường nối, vết loang): lệch dưới 9 mức thì về hẳn BG, tới 19 mức thì chuyển dần
    keep = np.clip(((BG - out).max(axis=2) - 9) / 10, 0, 1)[:, :, None]
    out = BG * (1 - keep) + out * keep
    return Image.fromarray(np.clip(np.round(out), 0, 255).astype(np.uint8))


def export(raw, dst):
    im = ImageOps.exif_transpose(Image.open(raw)).convert("RGB")
    im = ImageOps.fit(im, (1600, 900), Image.LANCZOS)
    im = flatten(im).resize((800, 450), Image.LANCZOS)
    dst.parent.mkdir(parents=True, exist_ok=True)
    for q in (84, 78, 72, 66, 60):
        buf = io.BytesIO()
        im.save(buf, "WEBP", quality=q, method=6)
        if buf.tell() <= MAX_KB * 1024:
            break
    dst.write_bytes(buf.getvalue())
    return im, buf.tell() / 1024


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("set", choices=OUT)
    ap.add_argument("slugs", nargs="+")
    ap.add_argument("--reuse", action="store_true")
    ap.add_argument("--sheet")
    ap.add_argument("--minutes", type=float, default=60, help="chỉ nhận tệp tải trong khoảng này")
    a = ap.parse_args()
    raw_dir = RAW / a.set
    raw_dir.mkdir(parents=True, exist_ok=True)
    if not a.reuse:
        since = time.time() - a.minutes * 60
        files = sorted(
            (p for p in (Path.home() / "Downloads").iterdir() if NAME.search(p.name) and p.stat().st_mtime > since),
            key=lambda p: p.stat().st_mtime,
        )
        if len(files) != len(a.slugs):
            sys.exit(f"Lệch số lượng: {len(files)} tệp, {len(a.slugs)} slug\n" + "\n".join(f.name for f in files))
        for f, s in zip(files, a.slugs):
            print(f"{f.name} -> {s}")
            shutil.move(str(f), raw_dir / f"{s}.jpg")
    tiles = []
    with ProcessPoolExecutor(max_workers=4) as ex:
        done = list(ex.map(export, [raw_dir / f"{s}.jpg" for s in a.slugs], [OUT[a.set] / f"{s}.webp" for s in a.slugs]))
    for s, (im, kb) in zip(a.slugs, done):
        print(f"{s}: {kb:.0f} KB")
        tiles.append((s, im))
    if a.sheet:
        cols = 2
        rows = -(-len(tiles) // cols)
        sheet = Image.new("RGB", (cols * 800, rows * 450), "white")
        d = ImageDraw.Draw(sheet)
        for i, (s, im) in enumerate(tiles):
            x, y = i % cols * 800, i // cols * 450
            sheet.paste(im, (x, y))
            d.text((x + 8, y + 6), s, fill="blue")
        sheet.save(a.sheet, quality=88)


if __name__ == "__main__":
    main()
