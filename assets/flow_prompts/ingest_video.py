"""Nhận video tải từ Google Flow, tự nhận đúng động tác, ghép vòng lặp và nén cho app.

    python assets/flow_prompts/ingest_video.py match <thư mục video> <thư mục ảnh khung đầu> <kết quả.json>
    python assets/flow_prompts/ingest_video.py sheet <kết quả.json> <thư mục ra>
    python assets/flow_prompts/ingest_video.py encode <kết quả.json> [khóa ...]
    python assets/flow_prompts/ingest_video.py pair <kết quả.json> <khóa ...>    # ảnh 2 tư thế từ video

Khóa: YM-<slug>, YF-<slug>, GM-<slug>, GF-<slug>. Mỗi video được so khung đầu với ảnh khung đầu
đã đưa lên Flow (tên tệp Flow đặt không dùng được). Biến môi trường FFMPEG trỏ tới ffmpeg.
"""
import json
import os
import shutil
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent.parent
FF = os.environ.get("FFMPEG") or shutil.which("ffmpeg")
sys.path.insert(0, str(Path(__file__).parent))
from home_female import LOOP  # noqa: E402
from video_prompts import CYCLIC  # noqa: E402

# Khung đầu trùng khung cuối: giữ nguyên cả video, không phát ngược
LOOPED = ({f"G{g}-{s}" for g in "MF" for s in CYCLIC} | {f"GF-{s}" for s in LOOP} | {"GF-russian-twist", "GF-hollow-hold", "GF-superman", "GF-nhon-bap-chan-1-chan", "GF-nhon-bap-chan-tay-khong"}
          | {f"G{g}-{s}" for g in "MF" for s in ("nghieng-co", "xoay-vai", "xoay-hong", "xoay-co-tay-co-chan")}) - {"GF-da-chan-luan-phien"}

W, H = 160, 90
OUT_W, OUT_H = 960, 540

# Chỉ lấy đoạn này của video (giây), bỏ phần cuối người ra khỏi khung hoặc đi quá động tác
CUT = {
    "YF-cai-cay-nam": (0, 2.5), "YF-chien-binh-khiem-nhuong": (0, 3.6), "YF-dai-bang": (0, 2.7), "YF-dung-nam-ngon-chan": (0, 2.6),
    "YF-em-be-vui-ve": (0, 2.0), "YF-gap-chan-rong": (0, 2.8), "YF-hoa-sen": (0, 3.6), "YF-thuyen-mo-chan": (0, 3.3),
    "YF-trong-chuoi-tay": (0, 2.8), "YF-tu-the-nui": (0, 3.1), "YF-vua-vu-cong": (0, 3.2), "YF-bo-cau": (0, 3.3),
    "YM-bo-cau": (0, 3.2), "YM-cai-cay": (0, 3.0), "YM-cai-cay-nam": (0, 3.4), "YM-canh-cung": (0, 2.9),
    "YM-chaturanga": (0, 1.8), "YM-chien-binh-3": (0, 2.8), "YM-con-qua": (0, 3.6), "YM-dai-bang": (0, 2.7),
    "YM-gap-chan-rong": (0, 2.5), "YM-la-ban": (0, 3.2), "YM-meo-bo": (0, 2.5), "YM-nang-nua-lung": (0, 2.6),
    "YF-nang-nua-lung": (0, 2.5), "YF-meo-bo": (0, 3.3), "YF-chaturanga": (0, 1.8), "YM-thu-gian": (0, 2.4), "YM-xoac-nua": (0, 2.8),
    "GF-chat-cui-cap-tu-duoi": (2.9, 3.9), "GF-keo-cap-mat": (2.4, 3.95), "GF-keo-cap-qua-hang": (2.4, 3.7),
    "GM-keo-cap-qua-hang": (2.4, 3.8), "GF-nang-vai-ngang-cap": (0, 1.6), "GF-nhon-bap-chan-may": (3.2, 3.95),
    "GM-nhon-bap-chan-may": (3.1, 3.95), "GM-nhon-bap-chan-smith": (3.1, 3.95), "GM-cheo-cap-1-tay": (0, 1.6),
    "GF-keo-cap-thang-tay": (0, 1.5), "GM-keo-cap-thang-tay": (0, 1.7), "GM-nhon-dap-dui": (3.2, 3.95), "GF-pallof": (0, 1.6), "GM-pallof": (0, 1.6), "GF-ep-nguc-cap-tu-duoi": (0, 1.6),
    "GF-gap-bung-cap": (2.6, 3.4), "GM-gap-bung-cap": (0, 3.2), "GF-hip-thrust-smith": (0, 1.9), "GM-hip-thrust-smith": (0, 2.0),
    "GF-nhon-bap-chan-smith": (2.4, 3.95), "GF-nhon-dap-dui": (0, 0.8), "GM-duoi-cap-qua-dau": (0, 1.7), "GM-ep-nguc-cap-tu-duoi": (0, 1.6),
    "GM-keo-cap-mat": (2.4, 3.3), "YF-ran-ho-mang": (1.6, 3.3), "YM-ran-ho-mang": (3.0, 3.95),
    # Bài tại nhà
    "GM-da-chan-sau": (0, 2.4), "GM-buoc-chan-sang-ngang": (0, 2.6), "GM-buoc-len-ghe-om-ta": (0, 2.5), 
    "GM-cheo-ta-cui-nguoi-2-qua": (0.7, 2.0), "GM-cuon-tay-voi-day": (0, 2.4), "GM-da-chan-sau-voi-day": (0, 2.0), "GM-dap-xe-tren-khong": (0, 2.2),
    "GM-day-nguc-tren-ghe-2-qua": (0, 2.4), "GM-di-ngang-voi-day": (0, 2.4), "GM-duoi-tay-sau-voi-day": (0, 2.4), "GM-hit-xa": (0, 2.4),
    "GM-keo-day-ngoi": (0, 2.4), "GM-lunge-cheo-sau": (0, 3.3), "GM-lunge-lui": (0, 2.7), "GM-lunge-lui-om-ta": (0, 2.7),
    "GM-nang-chan-nam-nghieng": (0, 1.8), "GM-nang-goi-treo-xa": (0, 2.4), "GM-nang-vai-ngang-voi-day": (0, 1.6), "GM-sumo-squat-om-ta": (0, 2.6),
    "GM-tach-day-truoc-nguc": (0, 1.8), "GM-treo-xa-co-vai": (1.3, 2.0),
    "GM-burpee-buoc": (0, 3.4), "GM-rdl-1-chan": (0, 2.4), "GM-cau-mong-1-chan": (0, 2.4), "GM-cau-mong": (0, 2.4), "GM-keo-xa-am": (0, 1.6),
    "GM-bird-dog": (0, 2.4), "GM-hit-dat-pike": (0, 1.4), "GM-lunge-ngang": (0, 3.4), "GM-day-vai-voi-day": (0, 2.2), "YF-cay-cau-yoga": (0, 3.2),
    "GM-superman": (0, 1.6), "GM-gap-hong-tay-khong": (0.8, 3.0), "GM-cau-mong-om-ta": (2.4, 3.95), "GM-mo-hong-nam-nghieng": (2.85, 3.95),
    "GM-nhon-bap-chan-tay-khong": (2.3, 3.7),
    # Bài tại nhà, bản nữ
    "GF-kickback-tay-sau": (2.7, 3.6), "GF-da-chan-luan-phien": (0, 1.0), "GF-gian-vai": (3.3, 3.8), "GF-nang-chan-nam-nghieng": (0.4, 1.2), "GF-gian-nguc": (3.1, 3.9),
    "GF-bay-vai-sau-1-tay": (0.7, 1.8), "GF-cheo-ta-don-cui-nguoi": (2.2, 3.4), "GF-duoi-tay-sau-qua-dau": (0, 0.9), "GF-dap-xe-tren-khong": (1.8, 3.7), "GF-chat-cui": (2.4, 3.7),
    "GF-floor-press-1-tay": (0, 1.5), "GF-nam-sap-chu-y-t": (0.9, 3.1), "GF-reverse-crunch": (2.2, 3.6), "GF-treo-xa-co-vai": (0.9, 1.55), "GF-thruster-2-qua": (2.3, 3.6),
    "GF-swing-ta-don": (2.1, 3.5), "GF-pullover-nam-san": (2.0, 3.95), "GF-burpee": (0.8, 3.5), "GF-buoc-chan-sang-ngang": (0.8, 2.2),
    "GF-lunge-lui": (0.5, 3.2), "GF-lunge-cheo-sau": (0.8, 3.3), "GF-em-be": (0.9, 3.6), "GF-squat-tay-khong": (0.7, 2.5), "GF-cuon-bua-1-tay": (0, 1.5), "GF-cuon-tay-1-tay": (0, 1.4), "GF-kickback-2-qua": (0, 1.4), "GF-mo-hong-nam-nghieng": (3.2, 3.95),
    "GF-dead-bug": (0.5, 1.9), "GF-keo-xa-am": (0.9, 2.4), "GF-nang-vai-ngang-1-tay": (0.5, 2.0),
}

# Video quay từ cuối nhịp về đầu nhịp (AI ít chèn động tác lạ hơn khi hạ xuống), lúc nén thì đảo lại
FROM_END = {"GM-superman", "GM-cau-mong-om-ta", "GM-nhon-bap-chan-tay-khong",
            "GF-dead-bug", "GF-keo-xa-am", "GF-nang-vai-ngang-1-tay"}

# Khi một động tác có nhiều video, lấy bản này (đuôi tên tệp Flow)
PICK = {
    "GF-dang-hong-cap": "e5af7d86", "GF-pallof": "13494f3f", "YM-cai-cay-nam": "1f23b21b", "YM-con-qua": "5c2340ec",
    "YM-con-thuyen": "6a902f23", "YM-tam-goc": "fed19465", "YM-trong-chuoi-tay": "ffbb7915", "YM-vong-hoa": "e0bccc3e",
    "GM-ep-nguc-may": "ec08f392", "GM-day-nguc-doc-len": "7093f75f", "GM-squat-tay-khong": "f516ec82",
    "GM-hit-dat-chong-goi": "57193525", "GM-day-nguc-may": "05292879", "GM-pallof": "f143f698", "GM-hit-dat-tua-ban": "5a020298",
    "GF-cheo-cap-1-tay": "f3138257", "YF-meo-bo": "e969f40a", "YF-hoa-sen": "5ac41661", "YF-dom-dom": "2838ee95",
    "YF-ban-nguyet": "59933892", "YF-gap-chan-rong": "d601cd26", "YF-cai-cay-nam": "bc0fc1c7", "YF-vong-hoa": "028cd0b6",
}


# Thời điểm lấy hai tư thế cho ảnh ghép, khi đoạn CUT không cho thấy rõ động tác
PAIR_AT = {"GM-nghieng-co": (0.95, 3.0), "GF-nghieng-co": (0.1, 2.3), "GM-xoay-vai": (0.05, 1.0), "GF-xoay-vai": (1.2, 1.85), "GM-xoay-hong": (0.75, 1.4),
           "GF-xoay-hong": (0.65, 1.5), "GM-xoay-co-tay-co-chan": (0.05, 1.4), "GF-xoay-co-tay-co-chan": (0.05, 1.3),
           "GM-xach-ta-di-bo": (0, 0.45), "GM-keo-xa-am": (0, 4), "GF-superman": (0, 1.0), "GF-hollow-hold": (0, 2.1),
           "GF-nhon-bap-chan-1-chan": (1.1, 0.1), "GF-nhon-bap-chan-tay-khong": (1.1, 0.1)}


def frames(path, times, w=W, h=H):
    """Lấy khung hình ở các thời điểm cho trước (giây)."""
    raw = subprocess.run(
        [FF, "-v", "error", "-i", str(path), "-vf", f"fps=12,scale={w}:{h}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
        capture_output=True, check=True).stdout
    a = np.frombuffer(raw, np.uint8).reshape(-1, h, w, 3)
    return [a[min(len(a) - 1, round(t * 12))] for t in times]


def key_of(stem):
    return stem[:-2] if stem.startswith("G") and stem[-2:] == "-A" else stem


def match(vdir, kdir, out):
    keys = [p for p in sorted(Path(kdir).glob("*.jpg")) if not p.stem.endswith("-B")]
    ref = np.stack([np.asarray(Image.open(p).convert("RGB").resize((W, H), Image.BILINEAR), np.float32) for p in keys])
    vids = sorted(Path(vdir).rglob("*.mp4"))
    with ThreadPoolExecutor(4) as ex:
        firsts = list(ex.map(lambda v: frames(v, [0])[0].astype(np.float32), vids))
    res, loose = {}, []
    for v, f in zip(vids, firsts):
        d = np.abs(ref - f).mean((1, 2, 3))
        i = np.argsort(d)[:2]
        k = key_of(keys[i[0]].stem)
        rec = {"file": str(v), "diff": round(float(d[i[0]]), 2), "next": round(float(d[i[1]]), 2)}
        if rec["diff"] > 6 or rec["next"] < rec["diff"] * 1.3:
            loose.append((k, rec))
        else:
            res.setdefault(k, []).append(rec)
    Path(out).write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding="utf-8")
    want = {key_of(p.stem) for p in keys}
    print("video", len(vids), "| nhận", len(res), "| thiếu", len(want - set(res)))
    print("thiếu:", " ".join(sorted(want - set(res))))
    print("trùng:", " ".join(k for k, v in res.items() if len(v) > 1))
    for k, r in loose:
        print("không chắc:", k, r["diff"], r["next"], Path(r["file"]).name)


def sheet(js, outdir):
    """Mỗi hàng một video, 6 khung từ đầu tới cuối, để soi bằng mắt."""
    res = json.loads(Path(js).read_text(encoding="utf-8"))
    outdir = Path(outdir)
    outdir.mkdir(parents=True, exist_ok=True)
    cells = [(k, i, r["file"]) for k, v in sorted(res.items()) for i, r in enumerate(v)]
    cw, ch = 256, 144
    ts = [0, 0.8, 1.6, 2.4, 3.2, 3.95]
    with ThreadPoolExecutor(4) as ex:
        fr = list(ex.map(lambda c: frames(c[2], ts, cw, ch), cells))
    per = 10
    for n in range(0, len(cells), per):
        im = Image.new("RGB", (cw * len(ts), (ch + 14) * per), "white")
        d = ImageDraw.Draw(im)
        for r, (c, f) in enumerate(zip(cells[n:n + per], fr[n:n + per])):
            y = r * (ch + 14)
            d.text((4, y + 1), f"{c[0]} #{c[1]}", fill="black")
            for x, a in enumerate(f):
                im.paste(Image.fromarray(a), (x * cw, y + 14))
        im.save(outdir / f"v{n // per:02d}.jpg", quality=85)
    print(len(cells), "video,", (len(cells) + per - 1) // per, "tấm")


def dest(key):
    kind, g, slug = key[0], key[1], key[3:]
    base = "app/video/yoga" if kind == "Y" else "app/video/exercises"
    return ROOT / base / ("f/" if g == "F" else "") / f"{slug}.mp4"


# Chỉ lấy đoạn khuỷu còn thẳng (sau đó người mẫu gập tay), chiếu chậm lại: (đầu, cuối, hệ số chậm)
SLOW = {"GF-hit-dat-xuong-ba-vai": (0.62, 1.34, 1.9), "GM-hit-dat-xuong-ba-vai": (0.1, 0.72, 2.1)}
# Video chỉ nghiêng một bên: đi rồi về, sau đó tới bản lật gương, hòa hình lúc đầu thẳng: (đầu, cuối, hệ số nhanh)
MIRROR = {"GF-nghieng-co": (0.1, 2.75, 0.72)}


def turn_time(path):
    """Lúc người tập ở cuối nhịp: thời điểm khung hình khác khung đầu nhiều nhất."""
    raw = subprocess.run(
        [FF, "-v", "error", "-i", str(path), "-vf", f"fps=12,scale={W}:{H}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
        capture_output=True, check=True).stdout
    a = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3).astype(np.float32)
    d = np.abs(a - a[0]).mean((1, 2, 3))
    return min((int(np.argmax(d >= d.max() * 0.96)) + 3) / 12, len(a) / 12)


def big_frame(path, t):
    raw = subprocess.run(
        [FF, "-v", "error", "-ss", f"{t:.3f}", "-i", str(path), "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
        capture_output=True, check=True).stdout
    a = np.frombuffer(raw, np.uint8)
    h = 720 if a.size == 1280 * 720 * 3 else 1080
    return a.reshape(h, -1, 3)


def span(kind_key, src):
    """Đoạn lấy từ video: đầu nhịp và cuối nhịp."""
    if kind_key in SLOW:
        return SLOW[kind_key][:2]
    return CUT.get(kind_key) or (0, turn_time(src))


def pair_one(item):
    """Ghép khung đầu nhịp (trái) và cuối nhịp (phải) thành ảnh 800x450 giống các bài khác."""
    from ingest import BG, MAX_KB, flatten
    key, rec = item
    t0, t1 = PAIR_AT.get(key) or span(key, rec["file"])
    ims = [flatten(Image.fromarray(big_frame(rec["file"], min(t, 3.9)))) for t in (t0, t1 - 0.05)]
    if key in FROM_END:
        ims.reverse()
    boxes = []
    for im in ims:
        d = np.abs(np.asarray(im, np.float32) - BG).max(axis=2) > 40
        ys, xs = np.where(d.sum(1) > 6)[0], np.where(d.sum(0) > 6)[0]
        boxes.append((xs[0], ys[0], xs[-1] + 1, ys[-1] + 1))
    y0, y1 = min(b[1] for b in boxes), max(b[3] for b in boxes)
    wide = max(b[2] - b[0] for b in boxes)
    k = min(740 / wide, 800 / (y1 - y0))
    out = Image.new("RGB", (1600, 900), tuple(int(c) for c in BG))
    ground = 450 + round((y1 - y0) * k / 2) + 10
    for i, (im, b) in enumerate(zip(ims, boxes)):
        pad = 14
        box = (max(0, b[0] - pad), max(0, y0 - pad), min(im.width, b[2] + pad), min(im.height, y1 + pad))
        c = im.crop(box).resize((round((box[2] - box[0]) * k), round((box[3] - box[1]) * k)), Image.LANCZOS)
        cx = 400 + 800 * i
        out.paste(c, (cx - c.width // 2, ground - c.height + round((box[3] - y1) * k)))
    out = out.resize((800, 450), Image.LANCZOS)
    dst = ROOT / "app/img/exercises" / ("f" if key[1] == "F" else "") / f"{key[3:]}.webp"
    for q in (84, 78, 72, 66, 60):
        out.save(dst, "WEBP", quality=q, method=6)
        if dst.stat().st_size <= MAX_KB * 1024:
            break
    return key, dst.stat().st_size


def chosen(js, keys):
    res = json.loads(Path(js).read_text(encoding="utf-8"))
    items = []
    for k, v in sorted(res.items()):
        if keys and k not in keys:
            continue
        hit = [r for r in v if k in PICK and PICK[k] in r["file"]]
        items.append((k, (hit or v)[-1]))
    return items


def pair(js, keys):
    with ThreadPoolExecutor(3) as ex:
        done = list(ex.map(pair_one, chosen(js, keys)))
    print(len(done), "ảnh | lớn nhất", max(x[1] for x in done) // 1024, "KB")


def encode_one(item):
    key, rec = item
    src, out = rec["file"], dest(key)
    out.parent.mkdir(parents=True, exist_ok=True)
    slug = key[3:]
    size = f"scale={OUT_W}:{OUT_H}:flags=lanczos,fps=24"
    if key in SLOW:
        t0, t1, k = SLOW[key]
        fc = (f"[0:v]{size},trim={t0}:{t1},setpts={k}*(PTS-STARTPTS),minterpolate=fps=24:mi_mode=mci:mc_mode=aobmc:me_mode=bidir,split[f][t];"
              f"[t]reverse[r];[f][r]concat=n=2:v=1,fps=24[v]")
    elif key in MIRROR:
        t0, t1, k = MIRROR[key]
        n, x = 2 * k * (t1 - t0), .25                # một bên dài n giây
        fc = (f"[0:v]{size},trim={t0}:{t1},setpts={k}*(PTS-STARTPTS),fps=24,split[f][t];[t]reverse[r];[f][r]concat=n=2:v=1,fps=24,split=3[a][b][c];"
              f"[a]trim={n / 2:.3f},setpts=PTS-STARTPTS,settb=1/24[a1];[b]hflip,settb=1/24[b1];[c]trim=0:{n / 2:.3f},setpts=PTS-STARTPTS,settb=1/24[c1];"
              f"[a1][b1]xfade=duration={x}:offset={n / 2 - x:.3f},settb=1/24[ab];[ab][c1]xfade=duration={x}:offset={1.5 * n - 2 * x:.3f},fps=24[v]")
    elif key in LOOPED:
        fc = f"[0:v]{size}[v]"
    elif key[0] == "Y":
        # Yoga: phát ngược (vào thế) rồi phát xuôi (ra thế)
        t0, t1 = CUT.get(key, (0, 4))
        fc = f"[0:v]{size},trim={t0}:{t1},setpts=PTS-STARTPTS,split[f][t];[t]reverse[r];[r][f]concat=n=2:v=1,fps=24[v]"
    else:
        # Gym: từ đầu nhịp tới cuối nhịp rồi trở về, mỗi lần lặp là đúng một cái
        t0, t1 = span(key, src)
        speed = min(1.2, max(0.75, 1.6 / (t1 - t0)))
        order = "[r][f]" if key in FROM_END else "[f][r]"
        fc = (f"[0:v]{size},trim={t0}:{t1:.3f},setpts={speed:.3f}*(PTS-STARTPTS),split[f][t];"
              f"[t]reverse[r];{order}concat=n=2:v=1,fps=24[v]")
    subprocess.run(
        [FF, "-v", "error", "-y", "-i", src, "-filter_complex", fc, "-map", "[v]", "-an", "-c:v", "libx264", "-preset", "slow",
         "-crf", "26", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-map_metadata", "-1", "-threads", "2", str(out)], check=True)
    return key, out.stat().st_size


def encode(js, keys):
    items = chosen(js, keys)
    with ThreadPoolExecutor(3) as ex:
        done = list(ex.map(encode_one, items))
    s = sorted(x[1] for x in done)
    print(len(done), "video |", round(sum(s) / 1e6, 1), "MB | lớn nhất", s[-1] // 1024, "KB")


if __name__ == "__main__":
    cmd, args = sys.argv[1], sys.argv[2:]
    if cmd == "match":
        match(*args)
    elif cmd == "sheet":
        sheet(*args)
    elif cmd == "pair":
        pair(args[0], args[1:])
    else:
        encode(args[0], args[1:])
