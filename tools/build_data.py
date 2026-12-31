"""Gộp data/*.json thành app/data.js để app chạy được cả khi mở file trực tiếp.

Chạy lại script này mỗi khi sửa plan.json, exercises.json, weights.json, media.json,
demos.json, catalog.json, coach.json hoặc program_rules.json:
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

# Tự tính ready (chỉ cần ảnh) và has_video theo file thật trong app/
# đồng thời chỉ xuất các đường dẫn ảnh/video thật sự có trên đĩa để tránh lỗi 404.
catalog = {}
out_media = {}
ready_count = 0
ready_f_count = 0
video_count = 0
video_f_count = 0
for name, entry in catalog_raw.items():
    m = media[name]
    img = m.get("img")
    video = m.get("video")
    has_img = bool(img and (APP / img).is_file())
    has_video = bool(video and (APP / video).is_file())

    img_f = m.get("img_f")
    video_f = m.get("video_f")
    has_img_f = bool(img_f and (APP / img_f).is_file())
    has_video_f = bool(video_f and (APP / video_f).is_file())

    out_entry = dict(entry)
    # Bài phòng gym được xếp cả khi chưa có hình (màn bài tập hiện chữ hướng dẫn thay hình)
    is_gym = entry.get("place") == "gym"
    out_entry["ready"] = has_img or is_gym
    out_entry["ready_f"] = has_img_f
    out_entry["has_video"] = has_video
    out_entry["has_video_f"] = has_video_f
    catalog[name] = out_entry

    m_out = dict(m)
    if not has_img:
        m_out.pop("img", None)
        m_out.pop("pose", None)
    if not has_video:
        m_out.pop("video", None)
    if not has_img_f:
        m_out.pop("img_f", None)
        m_out.pop("pose_f", None)
    if not has_video_f:
        m_out.pop("video_f", None)
    out_media[name] = m_out

    if has_img:
        ready_count += 1
    if has_img_f:
        ready_f_count += 1
    if has_video:
        video_count += 1
    if has_video_f:
        video_f_count += 1

# Hình minh họa cho động tác không nằm trong kho bài (circuit cardio, giãn cơ).
# Để riêng để bộ xếp lịch không lấy nhầm làm bài tập chính.
demos_raw = load("demos.json")
demos = {}
for name, entry in demos_raw["items"].items():
    d = dict(entry)
    img = f"img/exercises/{d['slug']}.webp"
    video = f"video/exercises/{d['slug']}.mp4"
    if not (APP / img).is_file():
        print(f"Chưa có hình: {name} ({img})")
        continue
    d["img"] = img
    if (APP / video).is_file():
        d["video"] = video
    for key, rel in (("img_f", img.replace("exercises/", "exercises/f/")), ("video_f", video.replace("exercises/", "exercises/f/"))):
        if (APP / rel).is_file():
            d[key] = rel
    demos[name] = d

# Yoga: tư thế có hình thì gắn đường dẫn, bản nữ nằm trong thư mục f/
yoga = load("yoga.json")
for name, pose in yoga["poses"].items():
    for key, rel in (
        ("img", f"img/yoga/{pose['slug']}.webp"),
        ("video", f"video/yoga/{pose['slug']}.mp4"),
        ("img_f", f"img/yoga/f/{pose['slug']}.webp"),
        ("video_f", f"video/yoga/f/{pose['slug']}.mp4"),
    ):
        if (APP / rel).is_file():
            pose[key] = rel

bundle = {
    "plan": load("plan.json"),
    "exercises": load("exercises.json"),
    "weights": load("weights.json"),
    "media": out_media,
    "demos": {"alias": demos_raw["alias"], "items": demos},
    "catalog": catalog,
    "program_rules": program_rules,
    "yoga": yoga,
}

OUT.write_text(
    "// Tự sinh bởi tools/build_data.py. Đừng sửa tay.\n"
    "window.APP_DATA = " + json.dumps(bundle, ensure_ascii=False, separators=(",", ":")) + ";\n",
    encoding="utf-8",
)
print(
    f"Đã ghi {OUT.relative_to(ROOT)} ({OUT.stat().st_size // 1024} KB) "
    f"· catalog {len(catalog)} bài (ready: {ready_count}, ready_f: {ready_f_count}, "
    f"video: {video_count}, video_f: {video_f_count})"
)

# Lời huấn luyện viên để ở tệp riêng cho data.js khỏi phình; thiếu tệp thì coach.js tự dùng cue có sẵn
coach_path = DATA / "coach.json"
coach = load("coach.json") if coach_path.is_file() else {}
coach_en = load("coach_en.json") if (DATA / "coach_en.json").is_file() else {}
coach_out = APP / "coach_data.js"
for out_path, name, value in ((coach_out, "COACH_DATA", coach), (APP / "coach_data_en.js", "COACH_DATA_EN", coach_en)):
    out_path.write_text(
        "// Tự sinh bởi tools/build_data.py. Đừng sửa tay.\n"
        f"window.{name} = " + json.dumps(value, ensure_ascii=False, separators=(",", ":")) + ";\n",
        encoding="utf-8",
    )
slugs = {m.get("slug") for m in media.values()} | {d["slug"] for d in demos_raw["items"].values()}
pose_slugs = {p["slug"] for p in yoga["poses"].values()}
odd = sorted(s for c in (coach, coach_en) for s in (set(c.get("moves", {})) - slugs) | (set(c.get("poses", {})) - pose_slugs))
if odd:
    print(f"Lời huấn luyện không khớp động tác nào: {odd}", file=sys.stderr)
print(
    f"Đã ghi {coach_out.relative_to(ROOT)} · lời cho {len(coach.get('moves', {}))}/{len(slugs)} động tác, "
    f"{len(coach.get('poses', {}))}/{len(pose_slugs)} tư thế "
    f"(tiếng Anh: {len(coach_en.get('moves', {}))}, {len(coach_en.get('poses', {}))})"
)
