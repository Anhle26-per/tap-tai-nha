"""Gộp data/*.json thành app/data.js để app chạy được cả khi mở file trực tiếp.

Chạy lại script này mỗi khi sửa plan.json, exercises.json, weights.json, media.json,
catalog.json hoặc program_rules.json:
    python tools/build_data.py
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
APP = ROOT / "app"
OUT = APP / "data.js"


def load(name):
    return json.loads((DATA / name).read_text(encoding="utf-8"))


media = load("media.json")
catalog_raw = load("catalog.json")
program_rules = load("program_rules.json")

media_keys = set(media.keys())
catalog_keys = set(catalog_raw.keys())
if media_keys != catalog_keys:
    only_media = sorted(media_keys - catalog_keys)
    only_catalog = sorted(catalog_keys - media_keys)
    if only_media:
        print(f"LỖI: thiếu trong catalog.json: {only_media}", file=sys.stderr)
    if only_catalog:
        print(f"LỖI: thừa trong catalog.json (không có trong media.json): {only_catalog}", file=sys.stderr)
    sys.exit(1)

# Tự tính ready (nam) và ready_f (nữ) theo file thật trong app/
catalog = {}
ready_count = 0
ready_f_count = 0
for name, entry in catalog_raw.items():
    m = media[name]
    img = m.get("img")
    video = m.get("video")
    ready = bool(img and video and (APP / img).is_file() and (APP / video).is_file())
    img_f = m.get("img_f")
    video_f = m.get("video_f")
    ready_f = bool(img_f and video_f and (APP / img_f).is_file() and (APP / video_f).is_file())
    out_entry = dict(entry)
    out_entry["ready"] = ready
    out_entry["ready_f"] = ready_f
    catalog[name] = out_entry
    if ready:
        ready_count += 1
    if ready_f:
        ready_f_count += 1

bundle = {
    "plan": load("plan.json"),
    "exercises": load("exercises.json"),
    "weights": load("weights.json"),
    "media": media,
    "catalog": catalog,
    "program_rules": program_rules,
}

OUT.write_text(
    "// Tự sinh bởi tools/build_data.py. Đừng sửa tay.\n"
    "window.APP_DATA = " + json.dumps(bundle, ensure_ascii=False, separators=(",", ":")) + ";\n",
    encoding="utf-8",
)
print(
    f"Đã ghi {OUT.relative_to(ROOT)} ({OUT.stat().st_size // 1024} KB) "
    f"· catalog {len(catalog)} bài (ready: {ready_count}, ready_f: {ready_f_count})"
)
