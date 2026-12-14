"""Gộp data/*.json thành app/data.js để app chạy được cả khi mở file trực tiếp.

Chạy lại script này mỗi khi sửa plan.json, exercises.json, weights.json hoặc media.json:
    python tools/build_data.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
OUT = ROOT / "app" / "data.js"


def load(name):
    return json.loads((DATA / name).read_text(encoding="utf-8"))


bundle = {
    "plan": load("plan.json"),
    "exercises": load("exercises.json"),
    "weights": load("weights.json"),
    "media": load("media.json"),
}

OUT.write_text(
    "// Tự sinh bởi tools/build_data.py. Đừng sửa tay.\n"
    "window.APP_DATA = " + json.dumps(bundle, ensure_ascii=False, separators=(",", ":")) + ";\n",
    encoding="utf-8",
)
print(f"Đã ghi {OUT.relative_to(ROOT)} ({OUT.stat().st_size // 1024} KB)")
