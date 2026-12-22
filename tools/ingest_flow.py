"""Nhận tự động ảnh và video tải từ Google Flow trong assets/flow_in/lo<N>/,
tối ưu WebP 800×450, phân tích pose/pose_f, nén video MP4 dưới 600 KB,
cập nhật data/media.json, build app/data.js và chạy kiểm thử bộ tạo lịch.

Cách dùng:
    python tools/ingest_flow.py --lo 1
    python tools/ingest_flow.py --lo 1 --dry-run
    python tools/ingest_flow.py --dir assets/flow_in/lo1 --slugs hit-dat-tua-ban
"""
import argparse
import json
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
APP_DIR = ROOT / "app"
TOOLS_DIR = ROOT / "tools"
MEDIA_PATH = DATA_DIR / "media.json"

IMG_EXTS = (".png", ".jpg", ".jpeg", ".webp")
MAX_VIDEO_BYTES = 600 * 1024  # 600 KB

LOTS = {
    1: [
        "hit-dat-tua-ban",
        "hit-dat-chong-goi",
        "squat-tay-khong",
        "lunge-lui",
        "cau-mong",
        "cau-mong-1-chan",
        "da-chan-sau",
        "nang-chan-nam-nghieng",
        "mo-hong-nam-nghieng",
        "superman",
        "bird-dog",
    ],
    2: [
        "buoc-chan-sang-ngang",
        "burpee-buoc",
        "squat-nhay",
        "dap-xe-tren-khong",
        "da-chan-luan-phien",
        "sumo-squat-om-ta",
        "lunge-lui-om-ta",
        "buoc-len-ghe-om-ta",
        "rdl-1-chan",
        "cau-mong-om-ta",
        "xach-ta-di-bo",
    ],
    3: [
        "cheo-ta-cui-nguoi-2-qua",
        "keo-day-ngoi",
        "tach-day-truoc-nguc",
        "di-ngang-voi-day",
        "treo-xa-co-vai",
        "keo-xa-am",
        "hit-xa",
        "nang-goi-treo-xa",
        "hit-dat-pike",
        "nhon-bap-chan-tay-khong",
        "gap-hong-tay-khong",
    ],
    4: [
        "lunge-cheo-sau",
        "lunge-ngang",
        "buoc-nang-goi",
        "chay-nang-goi",
        "cuon-tay-voi-day",
        "duoi-tay-sau-voi-day",
        "nang-vai-ngang-voi-day",
        "day-vai-voi-day",
        "da-chan-sau-voi-day",
        "day-nguc-tren-ghe-2-qua",
    ],
}

FILE_RE = re.compile(r"^([a-z0-9-]+)_(m|f)\.(png|jpg|jpeg|webp|mp4)$", re.IGNORECASE)


def find_ffmpeg():
    exe = shutil.which("ffmpeg")
    if exe:
        return exe
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return None


def compress_video(src: Path, dst: Path, ffmpeg_exe: str) -> tuple[bool, int, str]:
    dst.parent.mkdir(parents=True, exist_ok=True)
    # Thử các mức CRF tăng dần để đảm bảo < 600 KB, tắt tiếng, faststart
    attempts = [
        ("crf28", ["-vf", "scale='min(960,iw)':-2", "-crf", "28"]),
        ("crf30", ["-vf", "scale='min(960,iw)':-2", "-crf", "30"]),
        ("crf33", ["-vf", "scale='min(854,iw)':-2", "-crf", "33"]),
        ("crf36", ["-vf", "scale='min(720,iw)':-2", "-crf", "36"]),
        ("crf38", ["-vf", "scale='min(640,iw)':-2", "-crf", "38"]),
    ]
    with tempfile.TemporaryDirectory() as tmp:
        tmp_out = Path(tmp) / "out.mp4"
        last_size = 0
        for label, extra in attempts:
            cmd = [
                ffmpeg_exe, "-y", "-i", str(src),
                "-an", "-c:v", "libx264", "-preset", "slow",
                "-pix_fmt", "yuv420p", "-movflags", "+faststart",
                *extra, str(tmp_out),
            ]
            proc = subprocess.run(cmd, capture_output=True, text=True)
            if proc.returncode != 0:
                return False, 0, f"ffmpeg lỗi ({label}): {proc.stderr.strip()[-200:]}"
            last_size = tmp_out.stat().st_size
            if last_size <= MAX_VIDEO_BYTES:
                shutil.copy2(tmp_out, dst)
                return True, last_size, label
        # Vẫn lớn hơn 600 KB sau mọi mức thử -> vẫn báo lỗi
        return False, last_size, f"vượt 600 KB ({last_size // 1024} KB)"


def run_cmd(cmd, label):
    proc = subprocess.run(cmd, cwd=str(ROOT))
    if proc.returncode != 0:
        print(f"LỖI khi chạy {label} (mã thoát {proc.returncode})", file=sys.stderr)
        sys.exit(proc.returncode)


def main():
    parser = argparse.ArgumentParser(description="Nhận và xử lý ảnh/video từ assets/flow_in/lo<N>/")
    parser.add_argument("--lo", type=int, choices=(1, 2, 3, 4), default=1, help="Số lô (1..4)")
    parser.add_argument("--dir", help="Thư mục đầu vào (mặc định: assets/flow_in/lo<N>)")
    parser.add_argument("--slugs", nargs="*", help="Chỉ xử lý các slug được nêu")
    parser.add_argument("--dry-run", action="store_true", help="Chỉ kiểm tra file, không ghi đè app/ hay data/")
    parser.add_argument("--skip-tests", action="store_true", help="Bỏ qua bước node tools/test_generator.js")
    args = parser.parse_args()

    in_dir = Path(args.dir) if args.dir else (ROOT / "assets" / "flow_in" / f"lo{args.lo}")
    target_slugs = list(args.slugs) if args.slugs else list(LOTS[args.lo])
    target_set = set(target_slugs)

    media = json.loads(MEDIA_PATH.read_text(encoding="utf-8"))
    slug_to_name = {entry.get("slug"): name for name, entry in media.items()}
    unknown_targets = [s for s in target_slugs if s not in slug_to_name]
    if unknown_targets:
        print(f"LỖI: slug không có trong data/media.json: {unknown_targets}", file=sys.stderr)
        sys.exit(1)

    if not in_dir.exists():
        print(f"Thư mục đầu vào chưa tồn tại: {in_dir.relative_to(ROOT) if in_dir.is_relative_to(ROOT) else in_dir}")
        print(f"Còn thiếu toàn bộ {len(target_slugs)} bài của lô {args.lo}.")
        sys.exit(1)

    found_imgs = {"m": {}, "f": {}}
    found_vids = {"m": {}, "f": {}}
    bad_names = []
    bad_ratios = []

    for p in sorted(in_dir.iterdir()):
        if not p.is_file():
            continue
        m = FILE_RE.match(p.name)
        if not m:
            bad_names.append(p.name)
            continue
        slug, gender, ext = m.group(1).lower(), m.group(2).lower(), "." + m.group(3).lower()
        if slug not in target_set:
            bad_names.append(f"{p.name} (không thuộc danh sách lô {args.lo})")
            continue
        if ext in IMG_EXTS:
            try:
                with Image.open(p) as im:
                    w, h = im.size
                ratio = w / max(1, h)
                if ratio < 1.50 or ratio > 2.05:
                    bad_ratios.append((p.name, f"{w}x{h} (tỉ lệ {ratio:.2f}, cần ~16:9 ≈ 1.78)"))
                else:
                    found_imgs[gender][slug] = p
            except Exception as exc:
                bad_ratios.append((p.name, f"không đọc được ảnh: {exc}"))
        elif ext == ".mp4":
            found_vids[gender][slug] = p

    print(f"=== Kiểm tra {in_dir} (Lô {args.lo}: {len(target_slugs)} bài) ===")
    if bad_names:
        print("CẢNH BÁO — File sai quy ước tên (<slug>_m.png / <slug>_f.png / <slug>_m.mp4 / <slug>_f.mp4):")
        for bn in bad_names:
            print(f"  - {bn}")
    if bad_ratios:
        print("CẢNH BÁO — Ảnh sai tỉ lệ (bị bỏ qua, cần ảnh ngang 16:9):")
        for fn, reason in bad_ratios:
            print(f"  - {fn}: {reason}")

    missing_m = [s for s in target_slugs if s not in found_imgs["m"]]
    missing_f = [s for s in target_slugs if s not in found_imgs["f"]]
    print(f"Tìm thấy: {len(found_imgs['m'])}/{len(target_slugs)} ảnh nam, {len(found_imgs['f'])}/{len(target_slugs)} ảnh nữ, "
          f"{len(found_vids['m'])} video nam, {len(found_vids['f'])} video nữ.")
    if missing_m:
        print("Còn thiếu ảnh NAM:", ", ".join(missing_m))
    if missing_f:
        print("Còn thiếu ảnh NỮ :", ", ".join(missing_f))

    if args.dry_run:
        print("(Dry-run: không ghi file.)")
        return

    if not found_imgs["m"] and not found_imgs["f"] and not found_vids["m"] and not found_vids["f"]:
        print("Không có file hợp lệ nào để xử lý.")
        sys.exit(0)

    # 1. Tối ưu ảnh WebP 800x450
    for gender in ("m", "f"):
        items = [f"{slug}={path}" for slug, path in found_imgs[gender].items()]
        if items:
            run_cmd(
                [sys.executable, str(TOOLS_DIR / "optimize_images.py"), "--gender", gender, *items],
                f"optimize_images.py [{gender}]",
            )

    # 2. Đảm bảo media.json có đúng đường dẫn img/img_f/video/video_f cho các bài đang xử lý
    media = json.loads(MEDIA_PATH.read_text(encoding="utf-8"))
    touched_media = False
    for slug in set(found_imgs["m"]) | set(found_imgs["f"]) | set(found_vids["m"]) | set(found_vids["f"]):
        name = slug_to_name[slug]
        entry = media[name]
        if slug in found_imgs["m"] and not entry.get("img"):
            entry["img"] = f"img/exercises/{slug}.webp"
            touched_media = True
        if slug in found_imgs["f"] and not entry.get("img_f"):
            entry["img_f"] = f"img/exercises/f/{slug}.webp"
            touched_media = True
        if slug in found_vids["m"] and not entry.get("video"):
            entry["video"] = f"video/exercises/{slug}.mp4"
            touched_media = True
        if slug in found_vids["f"] and not entry.get("video_f"):
            entry["video_f"] = f"video/exercises/f/{slug}.mp4"
            touched_media = True
    if touched_media:
        MEDIA_PATH.write_text(json.dumps(media, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    # 3. Phân tích pose / pose_f
    for gender in ("m", "f"):
        slugs = list(found_imgs[gender].keys())
        if slugs:
            run_cmd(
                [sys.executable, str(TOOLS_DIR / "analyze_poses.py"), "--gender", gender, "--slugs", *slugs],
                f"analyze_poses.py [{gender}]",
            )

    # 4. Nén & chép video MP4 < 600 KB
    vid_results = {}
    if found_vids["m"] or found_vids["f"]:
        ffmpeg_exe = find_ffmpeg()
        for gender in ("m", "f"):
            for slug, src in found_vids[gender].items():
                dst = APP_DIR / "video" / "exercises" / ("f" if gender == "f" else "") / f"{slug}.mp4"
                dst.parent.mkdir(parents=True, exist_ok=True)
                src_size = src.stat().st_size
                if ffmpeg_exe:
                    ok, out_size, info = compress_video(src, dst, ffmpeg_exe)
                    vid_results[(slug, gender)] = (ok, out_size, info)
                    status = "OK" if ok else "LỖI"
                    print(f"{status} video {slug} [{gender}]: {out_size / 1024:.1f} KB ({info})")
                elif src_size <= MAX_VIDEO_BYTES:
                    shutil.copy2(src, dst)
                    vid_results[(slug, gender)] = (True, src_size, "copy")
                    print(f"OK video {slug} [{gender}]: {src_size / 1024:.1f} KB (copy, chưa có ffmpeg)")
                else:
                    vid_results[(slug, gender)] = (False, src_size, "cần cài imageio-ffmpeg để nén < 600 KB")
                    print(
                        f"LỖI video {slug} [{gender}]: {src_size / 1024:.1f} KB > 600 KB và chưa có ffmpeg/imageio-ffmpeg",
                        file=sys.stderr,
                    )

    # 5. Build app/data.js
    run_cmd([sys.executable, str(TOOLS_DIR / "build_data.py")], "build_data.py")

    # 6. Chạy test_generator.js
    if not args.skip_tests:
        run_cmd(["node", str(TOOLS_DIR / "test_generator.js")], "test_generator.js")

    # 7. In bảng tóm tắt
    print("\n=== TÓM TẮT LÔ", args.lo, "===")
    print(f"{'Slug':<26} {'Ảnh M':>8} {'Ảnh F':>8} {'Vid M':>9} {'Vid F':>9}")
    print("-" * 66)
    total_bytes = 0
    for slug in target_slugs:
        im_m = APP_DIR / "img" / "exercises" / f"{slug}.webp"
        im_f = APP_DIR / "img" / "exercises" / "f" / f"{slug}.webp"
        vd_m = APP_DIR / "video" / "exercises" / f"{slug}.mp4"
        vd_f = APP_DIR / "video" / "exercises" / "f" / f"{slug}.mp4"

        def fmt_f(p):
            nonlocal total_bytes
            if p.is_file():
                sz = p.stat().st_size
                total_bytes += sz
                return f"{sz / 1024:.0f} KB"
            return "—"

        print(f"{slug:<26} {fmt_f(im_m):>8} {fmt_f(im_f):>8} {fmt_f(vd_m):>9} {fmt_f(vd_f):>9}")
    print("-" * 66)
    print(f"Tổng dung lượng lô {args.lo} hiện có trong app/: {total_bytes / 1024:.1f} KB ({total_bytes / (1024 * 1024):.2f} MB)")


if __name__ == "__main__":
    main()
