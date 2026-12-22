"""Tối ưu ảnh hướng dẫn 3D về chuẩn 800x450 WebP trong app/img/exercises/.

Cách dùng:
    python tools/optimize_images.py <slug1>=<path1> <slug2>=<path2> ...
hoặc đọc từ JSON stdin / file map:
    python tools/optimize_images.py --map path/to/map.json
"""
import argparse
import json
import sys
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "app" / "img" / "exercises"
TARGET_SIZE = (800, 450)
BG_COLOR = (247, 243, 237)


def process_one(slug: str, src_path: Path, gender: str = "m") -> Path:
    out_dir = OUT_DIR / "f" if gender == "f" else OUT_DIR
    out_dir.mkdir(parents=True, exist_ok=True)
    out_path = out_dir / f"{slug}.webp"
    with Image.open(src_path) as im:
        im = ImageOps.exif_transpose(im)
        if im.mode in ("RGBA", "LA", "P"):
            bg = Image.new("RGB", im.size, BG_COLOR)
            rgba = im.convert("RGBA")
            bg.paste(rgba, mask=rgba.split()[3])
            im = bg
        else:
            im = im.convert("RGB")
        # Crop/fit về đúng tỷ lệ 16:9 800x450 giữ trung tâm gọn đẹp
        fitted = ImageOps.fit(im, TARGET_SIZE, method=Image.LANCZOS, centering=(0.5, 0.5))
        fitted.save(out_path, "WEBP", quality=82, method=6)
    return out_path


def main():
    parser = argparse.ArgumentParser(description="Tối ưu ảnh bài tập về 800x450 WebP")
    parser.add_argument("--gender", choices=("m", "f"), default="m", help="m = nam (mặc định), f = nữ (lưu vào f/)")
    parser.add_argument("--map", help="File JSON ánh xạ slug -> đường dẫn ảnh")
    parser.add_argument("items", nargs="*", help="Các cặp slug=path")
    args = parser.parse_args()

    pairs = []
    if args.map:
        mapping = json.loads(Path(args.map).read_text(encoding="utf-8"))
        pairs.extend(mapping.items())
    for item in args.items:
        slug, path = item.split("=", 1)
        pairs.append((slug, path))
    if not pairs:
        print("Không có tham số ảnh nào.", file=sys.stderr)
        sys.exit(1)
    for slug, p in pairs:
        out = process_one(slug, Path(p), gender=args.gender)
        kb = out.stat().st_size / 1024
        rel = out.relative_to(ROOT)
        print(f"OK {slug} [{args.gender}]: {rel} ({kb:.1f} KB)")


if __name__ == "__main__":
    main()
