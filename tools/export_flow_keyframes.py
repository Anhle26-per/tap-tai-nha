"""Xuất cặp ảnh Start / End chuẩn 16:9 (1280×720) đã căn trục sàn và xóa mũi tên đỏ
để đưa vào Google Flow (Frames to Video / Veo 3.1 - Lite) tạo video chuyển động 3D.

Cách dùng:
    python tools/export_flow_keyframes.py --slugs hit-dat goblet-squat
    python tools/export_flow_keyframes.py --batches
"""
import argparse
import json
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
MEDIA_PATH = ROOT / "data" / "media.json"
APP_DIR = ROOT / "app"
DEFAULT_OUT = Path(
    r"C:\Users\DELL\.gemini\antigravity\brain\3aa7b1bd-09a5-4e84-8eb9-002076f0a257\scratch\flow_keyframes"
)

OUT_W = 1280
OUT_H = 720

MUSCLE_EN = {
    "Ngực": "chest",
    "Ngực trong": "inner chest",
    "Ngực dưới": "lower chest",
    "Vai": "shoulder",
    "Vai trước": "front deltoid",
    "Vai giữa": "side deltoid",
    "Vai sau": "rear deltoid",
    "Tay sau": "triceps",
    "Tay trước": "biceps",
    "Cẳng tay": "forearm",
    "Cơ lõi": "core",
    "Bụng": "abdominal",
    "Bụng dưới": "lower abs",
    "Liên sườn": "obliques",
    "Đùi trước": "quadriceps",
    "Đùi sau": "hamstrings",
    "Mông": "glutes",
    "Mông nhỡ": "gluteus medius",
    "Đùi trong": "inner thighs",
    "Bắp chân": "calves",
    "Xô": "lats",
    "Lưng giữa": "mid-back",
    "Lưng trên": "upper back",
    "Lưng dưới": "lower back",
    "Toàn thân": "full-body",
}


def hex_to_rgb(h):
    h = (h or "#f6f3ef").lstrip("#")
    if len(h) != 6:
        return (246, 243, 239)
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


HOLD_SLUGS = {"plank", "plank-nghieng", "hollow-hold", "treo-xa-co-vai"}


def build_prompt(name, entry, gender="m", human=False):
    slug = entry.get("slug", "")
    is_hold = slug in HOLD_SLUGS
    if human or entry.get("isNew") or gender == "f":
        person = "woman" if gender == "f" else "man"
        if is_hold:
            return (
                f"Smooth, slow, controlled fitness demonstration video of the same {person} "
                f"holding a rock-steady isometric position with gentle natural breathing from the start frame to the end frame. "
                f"Keep the face, outfit and body identical to the frames. Feet and equipment stay planted. "
                f"Locked static camera, plain warm cream studio background, realistic motion and anatomy, no text, no arrows, no camera movement."
            )
        return (
            f"Smooth, slow, controlled fitness demonstration video of the same {person} "
            f"performing one clean repetition from the start frame to the end frame with correct form. "
            f"Keep the face, outfit and body identical to the frames. Feet and equipment stay planted. "
            f"Locked static camera, plain warm cream studio background, realistic motion and anatomy, no text, no arrows, no camera movement."
        )
    muscles_en = [MUSCLE_EN.get(m, m.lower()) for m in (entry.get("muscles") or [])]
    muscle_txt = ", ".join(muscles_en[:3]) if muscles_en else "target"
    if is_hold:
        return (
            f"Smooth, slow, subtle 3D fitness instructional animation of a grey anatomical mannequin "
            f"with highlighted red {muscle_txt} muscles holding a rock-steady isometric exercise form "
            f"from the start frame to the end frame with gentle natural breathing and slight angle shift. "
            f"Clean warm cream studio background, realistic biomechanics, no text, no arrows."
        )
    return (
        f"Smooth, slow, controlled 3D fitness instructional animation of a grey anatomical mannequin "
        f"with highlighted red {muscle_txt} muscles smoothly performing one clean repetition "
        f"from the start frame to the end frame. Keep feet, bench, and yoga mat firmly planted in place. "
        f"Locked static camera, clean warm cream studio background, realistic biomechanics, no text, no arrows, no camera movement."
    )


def export_pair(entry, out_dir, prefix="", gender="m"):
    slug = entry["slug"]
    img_key = "img_f" if gender == "f" else "img"
    pose_key = "pose_f" if gender == "f" else "pose"
    pose = entry.get(pose_key)
    if not pose:
        raise ValueError(f"Thiếu metadata {pose_key} cho {slug}; hãy chạy tools/analyze_poses.py trước.")

    src = Image.open(APP_DIR / entry[img_key]).convert("RGB")
    bg_rgb = hex_to_rgb(pose.get("bg", "#f6f3ef"))

    erase_rects = pose.get("erase") or []
    if erase_rects:
        draw = ImageDraw.Draw(src)
        for r in erase_rects:
            draw.rectangle([r[0], r[1], r[2], r[3]], fill=bg_rgb)

    a = pose["a"]
    b = pose["b"]
    a_h = max(1, a[3] - a[1])
    b_h = max(1, b[3] - b[1])
    a_ax, b_ax = float(a[4]), float(b[4])

    max_l = max(a_ax - a[0], b_ax - b[0])
    max_r = max(a[2] - a_ax, b[2] - b_ax)
    total_w = max(1.0, max_l + max_r)
    max_h = max(a_h, b_h)

    scale = min((OUT_W * 0.78) / total_w, (OUT_H * 0.78) / max_h)
    floor_y = OUT_H - int(OUT_H * 0.11)
    anchor_x = OUT_W / 2.0 + ((max_l - max_r) / 2.0) * scale

    paths = []
    for label, box, ax in (("start", a, a_ax), ("end", b, b_ax)):
        crop = src.crop((box[0], box[1], box[2], box[3]))
        dw = max(1, round(crop.width * scale))
        dh = max(1, round(crop.height * scale))
        resized = crop.resize((dw, dh), Image.Resampling.LANCZOS)

        canvas = Image.new("RGB", (OUT_W, OUT_H), bg_rgb)
        dx = round(anchor_x - (ax - box[0]) * scale)
        dy = round(floor_y - dh)
        canvas.paste(resized, (dx, dy))

        fname = f"{prefix}{slug}_{label}.png"
        out_path = out_dir / fname
        canvas.save(out_path, format="PNG", optimize=True)
        paths.append(out_path)
    return paths


def main():
    parser = argparse.ArgumentParser(description="Xuất cặp keyframe Start/End 1280×720 cho Google Flow")
    parser.add_argument("--slugs", nargs="*", help="Danh sách slug cần xuất")
    parser.add_argument("--gender", choices=("m", "f"), default="m", help="m = bản nam, f = bản nữ (dùng img_f/pose_f)")
    parser.add_argument("--human", action="store_true", help="Dùng prompt video người thật AI (Huy/Lan)")
    parser.add_argument("--batches", action="store_true", help="Chia các bài chưa có video thành 3 lô đánh số 01–48")
    parser.add_argument("--out", default=str(DEFAULT_OUT), help="Thư mục đầu ra")
    args = parser.parse_args()

    media = json.loads(MEDIA_PATH.read_text(encoding="utf-8"))
    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)

    if args.batches:
        groups = {
            "lo_1_1_qua_ta": [],
            "lo_2_du_dung_cu": [],
            "lo_3_circuit_bung": [],
        }
        for name, entry in media.items():
            if entry.get("video"):
                continue
            gr = entry.get("group", "")
            eq = entry.get("equipment", "")
            if gr in ("Circuit", "Bụng"):
                groups["lo_3_circuit_bung"].append((name, entry))
            elif eq == "Đủ dụng cụ":
                groups["lo_2_du_dung_cu"].append((name, entry))
            else:
                groups["lo_1_1_qua_ta"].append((name, entry))

        manifest = {"batches": {}}
        idx = 1
        total = 0
        for batch_name, items in groups.items():
            bdir = out_dir / batch_name
            bdir.mkdir(parents=True, exist_ok=True)
            # Xóa file PNG cũ nếu chạy lại
            for old in bdir.glob("*.png"):
                old.unlink()
            rec_list = []
            for name, entry in items:
                prefix = f"{idx:02d}_"
                p_start, p_end = export_pair(entry, bdir, prefix=prefix, gender=args.gender)
                rec_list.append({
                    "index": idx,
                    "name": name,
                    "slug": entry["slug"],
                    "startFile": p_start.name,
                    "endFile": p_end.name,
                    "muscles": entry.get("muscles") or [],
                    "equipment": entry.get("equipment", ""),
                    "group": entry.get("group", ""),
                    "cue": entry.get("cue", ""),
                    "prompt": build_prompt(name, entry, gender=args.gender, human=args.human),
                })
                idx += 1
                total += 1
            manifest["batches"][batch_name] = rec_list
            print(f"Lô {batch_name}: {len(rec_list)} bài ({len(rec_list) * 2} ảnh) -> {bdir}")

        mpath = out_dir / "manifest.json"
        mpath.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"Đã xuất tổng {total} cặp ({total * 2} ảnh) và manifest tại {mpath}")
        return

    wanted = set(args.slugs) if args.slugs else None
    exported = 0
    records = []
    for name, entry in media.items():
        if wanted and entry.get("slug") not in wanted:
            continue
        p_start, p_end = export_pair(entry, out_dir, prefix=(f"{args.gender}_" if args.gender == "f" else ""), gender=args.gender)
        exported += 1
        records.append({
            "index": exported,
            "name": name,
            "slug": entry["slug"],
            "gender": args.gender,
            "startFile": p_start.name,
            "endFile": p_end.name,
            "muscles": entry.get("muscles") or [],
            "equipment": entry.get("equipment", ""),
            "group": entry.get("group", ""),
            "cue": entry.get("cue", ""),
            "prompt": build_prompt(name, entry, gender=args.gender, human=args.human),
        })
        print(f"OK {name} ({entry['slug']} [{args.gender}]): {p_start.name}, {p_end.name} [{OUT_W}x{OUT_H}]")

    if records and (args.human or args.slugs):
        mpath = out_dir / f"manifest_{args.gender}.json"
        mpath.write_text(json.dumps(records, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"Đã ghi manifest tại {mpath}")

    print(f"Đã xuất {exported} cặp keyframe tại {out_dir}")


if __name__ == "__main__":
    main()
