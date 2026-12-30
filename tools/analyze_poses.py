"""Phân tích 50 ảnh hướng dẫn 3D (800×450, 2 tư thế trái/phải) và ghi metadata `pose`
vào data/media.json để trình phát Canvas 60fps căn trục từng pixel, khóa sàn và
loại bỏ mũi tên đỏ ở rãnh giữa.

Chạy lại khi thêm hoặc thay ảnh trong app/img/exercises/:
    python tools/analyze_poses.py && python tools/build_data.py
"""
import argparse
import json
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
MEDIA_PATH = ROOT / "data" / "media.json"
APP_DIR = ROOT / "app"

HOLD_SLUGS = {"plank", "plank-nghieng", "hollow-hold", "treo-xa-co-vai"}
# Mũi tên dính sát máy nên công cụ không tự tìm được: khai tay để chạy lại không mất
MANUAL_ERASE = {
    ("day-nguc-may", "m"): [[358, 201, 442, 232]],
    ("day-nguc-may", "f"): [[358, 199, 443, 228]],
    ("day-vai-may", "f"): [[357, 210, 444, 241]],
    ("dang-hong-may", "f"): [[364, 212, 436, 240]],
    ("nhon-bap-chan-smith", "m"): [[361, 203, 443, 243]],
}
# Ảnh hai người dùng chung một máy, không tách được hai tư thế: để ảnh tĩnh
STILL = {("chat-cui-cap-tu-duoi", "f")}
# Hai tư thế đứng trong cùng một khung máy to: khớp theo khung máy thay vì theo bàn chân
FIXED_FRAME = {"keo-nguoi-ngang-smith", "day-vai-may-smith", "nhon-bap-chan-smith"}
LOWER_KEYWORDS = (
    "hít đất", "squat", "rdl", "lunge", "chống đẩy", "bước",
)


def classify_exercise(name, slug, dy):
    if slug in HOLD_SLUGS:
        return "hold", ["Tư thế chuẩn · Siết lõi", "Góc chéo · Thở đều"]
    low = name.lower()
    if "nhón" in low:
        return "rep", ["Hạ gót · Hít vào", "Nhón cao · Thở ra"]
    if low == "nằm duỗi tay sau tạ đòn":
        return "rep", ["Duỗi thẳng · Thở ra", "Hạ tạ · Hít vào"]
    if dy > 0.035 or any(k in low for k in LOWER_KEYWORDS):
        return "rep", ["Bắt đầu · Hít vào", "Hạ sâu · Kiểm soát"]
    return "rep", ["Chuẩn bị · Hít vào", "Đỉnh siết · Thở ra"]


def lock_to_frame(path, pose):
    """Tìm độ dời ngang, dọc làm khung máy bên phải trùng bên trái nhất rồi đặt lại điểm neo của tư thế B."""
    g = np.asarray(Image.open(path).convert("L"), dtype=np.float32)
    g = np.abs(np.diff(g, axis=1))
    a, b, split = pose["a"], pose["b"], pose["split"]
    w = split - a[0]
    left = np.zeros((g.shape[0], w), np.float32)
    left[:] = g[:, a[0]:split]
    best = None
    for dy in range(-6, 7):
        L = left[10:-10]
        for dx in range(b[0] - a[0] - 45, b[0] - a[0] + 46):
            x1, x2 = max(split, a[0] + dx), min(g.shape[1], split + dx)
            if x2 - x1 < w * 0.8:
                continue
            R = g[10 + dy:g.shape[0] - 10 + dy, x1:x2]
            l = L[:, x1 - dx - a[0]:x2 - dx - a[0]]
            score = float((l * R).sum() / np.sqrt((l * l).sum() * (R * R).sum() + 1e-6))
            if best is None or score > best[0]:
                best = (score, dx, dy)
    score, dx, dy = best
    b[4], b[5] = round(a[4] + dx, 1), int(a[5] + dy)
    return score, dx, dy


def hex_color(rgb):
    r, g, b = (int(np.clip(round(float(c)), 0, 255)) for c in rgb)
    return f"#{r:02x}{g:02x}{b:02x}"


def analyze_image(path):
    im = Image.open(path).convert("RGB")
    arr = np.asarray(im, dtype=np.int16)
    h, w, _ = arr.shape

    # Ước lượng màu nền bằng nội suy hai chiều từ cả 4 viền (khử được vignette tỏa tròn như leo-nui.webp)
    top_row = np.median(arr[:10, :, :], axis=0)      # (w, 3)
    bot_row = np.median(arr[-10:, :, :], axis=0)     # (w, 3)
    left_col = np.median(arr[:, :10, :], axis=1)     # (h, 3)
    right_col = np.median(arr[:, -10:, :], axis=1)   # (h, 3)
    vy = np.linspace(0.0, 1.0, h)[:, None, None]
    vx = np.linspace(0.0, 1.0, w)[None, :, None]
    bg_tb = top_row[None, :, :] * (1.0 - vy) + bot_row[None, :, :] * vy
    bg_lr = left_col[:, None, :] * (1.0 - vx) + right_col[:, None, :] * vx
    # Kết hợp 2 phương và lấy màu nền gần pixel thật hơn tại dải mép
    bg_est = 0.65 * bg_tb + 0.35 * bg_lr
    dist = np.abs(arr - bg_est).sum(axis=2)

    # Xử lý ánh sáng studio người thật: nền kem ấm có thể có vùng sáng tâm (spotlight)
    # hoặc bóng nền mờ nhẹ ở góc (luminance >= 170, lệch sắc độ rất nhỏ so với nền)
    arr_lum = arr.mean(axis=2, keepdims=True)
    bg_lum = bg_est.mean(axis=2, keepdims=True)
    chroma_diff = np.abs((arr - arr_lum) - (bg_est - bg_lum)).sum(axis=2)
    darker = np.maximum(0, bg_est - arr).sum(axis=2)
    is_studio_bg = (arr_lum[:, :, 0] >= 170) & (chroma_diff <= 22) & (darker <= 68)

    fg = ((dist > 38) | (chroma_diff > 28)) & ~is_studio_bg

    # Loại nhiễu lẻ: yêu cầu pixel có ít nhất 2 lân cận foreground hoặc độ lệch rất mạnh
    if fg.sum() > 0:
        pad_fg = np.pad(fg.astype(np.uint8), 1, mode="constant")
        nbr = (
            pad_fg[:-2, 1:-1] + pad_fg[2:, 1:-1] +
            pad_fg[1:-1, :-2] + pad_fg[1:-1, 2:]
        )
        fg = (fg & (nbr >= 2)) | ((dist > 70) & ~is_studio_bg)

    # Mặt nạ mũi tên đỏ hướng dẫn
    is_red = (arr[:, :, 0] - arr[:, :, 1] > 60) & (arr[:, :, 0] - arr[:, :, 2] > 60)
    fg_nored = fg & ~is_red

    # Tìm rãnh chia giữa tư thế A (trái) và tư thế B (phải)
    col = fg_nored.sum(axis=0)
    best_x = 400
    best_score = 1e12
    for x in range(280, 520):
        score = col[x] * 10 + abs(x - 400) * 0.05
        if score < best_score:
            best_score = score
            best_x = x

    # Nếu rãnh ở vị trí tốt chưa trống hoàn toàn, ưu tiên cột gần 400 nhất có mật độ <= 3
    if col[best_x] > 3:
        zero_cols = [x for x in range(280, 520) if col[x] <= 3]
        if zero_cols:
            best_x = min(zero_cols, key=lambda x: abs(x - 400))

    # Loại bỏ các pixel đỏ trong dải đệm quanh rãnh giữa để tránh lọt mũi tên đỏ vào bbox
    fg_clean = fg.copy()
    gap_l = max(0, best_x - 65)
    gap_r = min(w, best_x + 65)
    fg_clean[:, gap_l:gap_r] &= ~is_red[:, gap_l:gap_r]

    # Với các cột rất sát rãnh chia, tìm mép trong không dính mũi tên đỏ rời rạc
    def side_stats(mask, xoff, is_left):
        ys, xs = np.where(mask)
        if len(xs) < 120:
            return None
        x1 = int(xs.min()) + xoff
        x2 = int(xs.max()) + xoff
        y1 = int(ys.min())
        y2 = int(ys.max())

        # Co nhẹ cạnh trong nếu chỉ dính vệt đỏ mũi tên sát split
        if is_left:
            # Bắt đầu từ x2 lùi về trái cho đến khi cột có pixel không-đỏ
            while x2 > x1 + 40 and fg_nored[y1:y2 + 1, x2].sum() == 0:
                x2 -= 1
            x1 = max(0, x1 - 4)
            x2 = min(best_x, x2 + 2)
        else:
            while x1 < x2 - 40 and fg_nored[y1:y2 + 1, x1].sum() == 0:
                x1 += 1
            x1 = max(best_x, x1 - 2)
            x2 = min(w, x2 + 4)

        y1 = max(0, y1 - 4)
        y2 = min(h, y2 + 4)

        # Điểm neo sàn: trung vị X của dải 18% đáy nhân vật (bàn chân / thảm / ghế)
        fig_h = max(1, y2 - y1)
        bot_thresh = y2 - max(12, int(fig_h * 0.18))
        bot_mask = ys >= bot_thresh
        ax = float(np.median(xs[bot_mask]) + xoff) if bot_mask.sum() > 20 else float(np.median(xs) + xoff)
        cx = float(xs.mean() + xoff)
        cy = float(ys.mean())
        return {
            "box": [int(x1), int(y1), int(x2), int(y2), round(ax, 1), int(y2)],
            "cx": cx,
            "cy": cy,
            "w": max(1, x2 - x1),
            "h": fig_h,
        }

    sa = side_stats(fg_clean[:, :best_x], 0, True)
    sb = side_stats(fg_clean[:, best_x:], best_x, False)
    if not sa or not sb:
        raise ValueError(f"Không tách được 2 tư thế cho {path.name}")

    # Màu nền studio lấy trung vị dải trên cùng quanh rãnh chia
    bg_l = max(0, best_x - 160)
    bg_r = min(w, best_x + 160)
    bg_rgb = np.median(arr[:14, bg_l:bg_r, :].reshape(-1, 3), axis=0)

    avg_w = (sa["w"] + sb["w"]) / 2.0
    avg_h = (sa["h"] + sb["h"]) / 2.0
    dx = round((sb["cx"] - sa["cx"]) / max(1.0, avg_w), 3)
    dy = round((sb["cy"] - sa["cy"]) / max(1.0, avg_h), 3)
    # Giới hạn dx nhỏ vì 2 hình luôn nằm cạnh nhau ngang trên canvas nguồn
    # Độ lệch tương đối theo anchor giúp phản ánh chuyển động cơ thể thật
    rel_dx = round(((sb["cx"] - sb["box"][4]) - (sa["cx"] - sa["box"][4])) / max(1.0, avg_w), 3)

    # Tạo mặt nạ loại trừ viền khử răng cưa 2px quanh pixel đỏ để không nhầm viền mũi tên thành thân người
    # Phân biệt đỏ mũi tên với màu da người: da người luôn ấm vàng (G - B >= 20), còn đỏ mũi tên có G gần bằng B (G - B <= 16)
    center_lo = max(0, best_x - 68)
    center_hi = min(w, best_x + 68)
    in_center = np.zeros((h, w), dtype=bool)
    in_center[:, center_lo:center_hi] = True
    gb_diff = arr[:, :, 1] - arr[:, :, 2]
    is_not_skin = (gb_diff <= 16) & ((arr[:, :, 0] - arr[:, :, 1]) > 2.2 * np.maximum(0, gb_diff))
    is_soft_red = (arr[:, :, 0] - arr[:, :, 1] > 28) & (arr[:, :, 0] - arr[:, :, 2] > 34) & (arr[:, :, 0] > 140) & is_not_skin
    is_arrow_seed = is_red | (is_soft_red & in_center)

    pad_r = np.pad(is_arrow_seed, 2, mode="constant")
    near_red = np.zeros_like(is_red)
    for dy_i in range(5):
        for dx_i in range(5):
            near_red |= pad_r[dy_i:dy_i + h, dx_i:dx_i + w]
    fg_body_only = (fg & ~is_arrow_seed) & ~near_red

    # Tìm cụm mũi tên đỏ rời rạc trên toàn khung (không chạm vào cơ đỏ của nhân vật) để xoá sạch khi vẽ Canvas / xuất keyframe
    # Mở rộng nhạy hơn trong rãnh giữa để bắt luôn chấm đỏ rời và đuôi mũi tên mảnh
    erase = []
    scan_l, scan_r = 0, w
    red_band = is_arrow_seed[:, scan_l:scan_r]
    visited = np.zeros_like(red_band, dtype=bool)

    # Mặt nạ an toàn cách thân nhân vật 3px để mở rộng đuôi mũi tên nhạt trong rãnh giữa mà không chạm da/người
    pad_b3 = np.pad(fg_body_only, 3, mode="constant")
    near_body = np.zeros_like(fg_body_only)
    for dy_i in range(7):
        for dx_i in range(7):
            near_body |= pad_b3[dy_i:dy_i + h, dx_i:dx_i + w]
    is_pale_red_gap = (arr[:, :, 0] - arr[:, :, 1] > 14) & (arr[:, :, 0] - arr[:, :, 2] > 20) & (arr[:, :, 0] > 140) & (gb_diff <= 16)
    is_pale_red_std = (arr[:, :, 0] - arr[:, :, 1] > 28) & (arr[:, :, 0] - arr[:, :, 2] > 28)

    ry_all, rx_all = np.where(red_band)
    for sy, sx in zip(ry_all, rx_all):
        if visited[sy, sx]:
            continue
        stack = [(int(sy), int(sx))]
        visited[sy, sx] = True
        pts = []
        while stack:
            cy, cx = stack.pop()
            pts.append((cy, cx))
            for ny in (cy - 1, cy, cy + 1):
                if ny < 0 or ny >= h:
                    continue
                for nx in (cx - 1, cx, cx + 1):
                    if 0 <= nx < (scan_r - scan_l) and not visited[ny, nx] and red_band[ny, nx]:
                        visited[ny, nx] = True
                        stack.append((ny, nx))
        pys = [p[0] for p in pts]
        pxs = [p[1] + scan_l for p in pts]
        ex1, ex2 = min(pxs), max(pxs)
        ey1, ey2 = min(pys), max(pys)
        in_gap = (ex1 >= center_lo and ex2 <= center_hi)
        min_pts = 3 if in_gap else 15
        if len(pts) < min_pts or len(pts) > 900:
            continue
        # Chỉ xem là mũi tên rời nếu vùng viền mở rộng 4px quanh nó không chạm thân nhân vật
        pad_l, pad_r_i = max(0, ex1 - 4), min(w, ex2 + 5)
        pad_t, pad_b = max(0, ey1 - 4), min(h, ey2 + 5)
        nored_touch = int(fg_body_only[pad_t:pad_b, pad_l:pad_r_i].sum())
        max_touch = 4 if len(pts) < 15 else 12
        if nored_touch <= max_touch:
            if in_gap:
                # Trong rãnh giữa: quét hết đuôi mũi tên mảnh & chấm đỏ rời lân cận (không chạm thân)
                for _ in range(3):
                    fx1, fx2 = max(center_lo, ex1 - 24), min(center_hi, ex2 + 25)
                    fy1, fy2 = max(0, ey1 - 16), min(h, ey2 + 17)
                    sub_pr = is_pale_red_gap[fy1:fy2, fx1:fx2] & ~near_body[fy1:fy2, fx1:fx2]
                    pr_ys, pr_xs = np.where(sub_pr)
                    if not len(pr_xs):
                        break
                    nx1 = min(ex1, int(pr_xs.min()) + fx1)
                    nx2 = max(ex2, int(pr_xs.max()) + fx1)
                    ny1 = min(ey1, int(pr_ys.min()) + fy1)
                    ny2 = max(ey2, int(pr_ys.max()) + fy1)
                    if (nx1, ny1, nx2, ny2) == (ex1, ey1, ex2, ey2):
                        break
                    ex1, ey1, ex2, ey2 = nx1, ny1, nx2, ny2
            else:
                fx1, fx2 = max(0, ex1 - 12), min(w, ex2 + 13)
                fy1, fy2 = max(0, ey1 - 12), min(h, ey2 + 13)
                sub_pr = is_pale_red_std[fy1:fy2, fx1:fx2] & ~fg_body_only[fy1:fy2, fx1:fx2]
                pr_ys, pr_xs = np.where(sub_pr)
                if len(pr_xs):
                    ex1 = min(ex1, int(pr_xs.min()) + fx1)
                    ex2 = max(ex2, int(pr_xs.max()) + fx1)
                    ey1 = min(ey1, int(pr_ys.min()) + fy1)
                    ey2 = max(ey2, int(pr_ys.max()) + fy1)
            erase.append([max(0, ex1 - 6), max(0, ey1 - 6), min(w, ex2 + 7), min(h, ey2 + 7)])

    out = {
        "split": int(best_x),
        "a": sa["box"],
        "b": sb["box"],
        "bg": hex_color(bg_rgb),
        "dx": rel_dx,
        "dy": dy,
    }
    # Mũi tên thật luôn có đỏ tươi; ô không có là vùng da bị nhận nhầm, xóa sẽ thủng người
    bright = (arr[:, :, 0] > 190) & (arr[:, :, 0] - arr[:, :, 1] > 95) & (arr[:, :, 0] - arr[:, :, 2] > 85)
    erase = [e for e in erase if bright[e[1]:e[3], e[0]:e[2]].sum() >= 12]
    if erase:
        out["erase"] = erase
    return out


def main():
    parser = argparse.ArgumentParser(description="Phân tích ảnh 2 tư thế và ghi pose/pose_f vào media.json")
    parser.add_argument("--gender", choices=("m", "f"), default="m", help="m = bản nam (pose), f = bản nữ (pose_f)")
    parser.add_argument("--slugs", nargs="*", help="Chỉ phân tích các slug được nêu")
    args = parser.parse_args()

    img_key = "img_f" if args.gender == "f" else "img"
    pose_key = "pose_f" if args.gender == "f" else "pose"
    wanted = set(args.slugs) if args.slugs else None

    media = json.loads(MEDIA_PATH.read_text(encoding="utf-8"))
    ok = 0
    errors = []
    for name, entry in media.items():
        slug = entry.get("slug", "")
        if wanted and slug not in wanted:
            continue
        rel_img = entry.get(img_key)
        if not rel_img:
            continue
        img_path = APP_DIR / rel_img
        if not img_path.is_file():
            continue
        if (slug, args.gender) in STILL:
            entry.pop(pose_key, None)
            entry["still_" + args.gender] = True
            continue
        try:
            pose = analyze_image(img_path)
            if (slug, args.gender) in MANUAL_ERASE:
                pose["erase"] = MANUAL_ERASE[(slug, args.gender)]
            if slug in FIXED_FRAME:
                print(f"  khớp khung máy {slug}:", lock_to_frame(img_path, pose))
            kind, phases = classify_exercise(name, slug, pose["dy"])
            pose["kind"] = kind
            pose["phases"] = phases
            entry[pose_key] = pose
            ok += 1
        except Exception as exc:
            errors.append((name, str(exc)))

    MEDIA_PATH.write_text(
        json.dumps(media, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"Đã phân tích {ok} ảnh [{args.gender}], lỗi: {len(errors)}")
    for err in errors:
        print("LỖI:", err)
    if not wanted:
        for sample in ("Hít đất", "Goblet squat", "Leo núi", "Plank", "Plank chạm vai", "Floor press 1 tay"):
            if sample in media and pose_key in media[sample]:
                print(f"  {sample}: {media[sample][pose_key]}")


if __name__ == "__main__":
    main()
