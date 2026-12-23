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
import math
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps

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
PAIR_RE = re.compile(r"^([a-z0-9-]+)_(m|f)_(start|end)\.(png|jpg|jpeg|webp)$", re.IGNORECASE)

STITCH_W = 1600
STITCH_H = 900
DEFAULT_BG = np.array([247.0, 243.0, 237.0], dtype=np.float32)


def _gauss_2d(arr2d: np.ndarray, sigma: float) -> np.ndarray:
    """Separable 2D Gaussian blur float32 dùng pad='edge' (không tối viền, không cần scipy)."""
    if sigma <= 0.1:
        return arr2d
    rad = max(1, int(round(sigma * 3.0)))
    xs = np.arange(-rad, rad + 1, dtype=np.float32)
    k = np.exp(-0.5 * (xs / sigma) ** 2)
    k /= k.sum()
    p = np.pad(arr2d.astype(np.float32), ((rad, rad), (0, 0)), mode="edge")
    tmp = np.zeros_like(arr2d, dtype=np.float32)
    for i, w_i in enumerate(k):
        tmp += w_i * p[i:i + arr2d.shape[0], :]
    p2 = np.pad(tmp, ((0, 0), (rad, rad)), mode="edge")
    out = np.zeros_like(arr2d, dtype=np.float32)
    for i, w_i in enumerate(k):
        out += w_i * p2[:, i:i + arr2d.shape[1]]
    return out


def _inpaint_bg_region(arr_s: np.ndarray, mask_s: np.ndarray, target_bg: np.ndarray) -> np.ndarray:
    """Ước lượng bề mặt ánh sáng nền mượt bằng tích chập Gaussian chuẩn hóa đa thang."""
    m = mask_s.astype(np.float32)
    den_fine = _gauss_2d(m, 8.0)
    den_coarse = _gauss_2d(m, 26.0)
    den_global = _gauss_2d(m, 60.0)
    out = np.empty_like(arr_s)
    med = np.median(arr_s[mask_s], axis=0) if mask_s.sum() > 20 else target_bg
    for c in range(3):
        ch = arr_s[:, :, c] * m
        f = _gauss_2d(ch, 8.0)
        co = _gauss_2d(ch, 26.0)
        gl = _gauss_2d(ch, 60.0)
        val_gl = np.where(den_global > 1e-4, gl / np.maximum(den_global, 1e-4), med[c])
        val_co = np.where(den_coarse > 0.05, co / np.maximum(den_coarse, 1e-4), val_gl)
        w_fine = np.clip((den_fine - 0.15) / 0.35, 0.0, 1.0)
        val_fi = np.where(den_fine > 1e-4, f / np.maximum(den_fine, 1e-4), val_co)
        out[:, :, c] = w_fine * val_fi + (1.0 - w_fine) * val_co
    return out


def flatten_studio_background(
    im: Image.Image,
    target_bg: np.ndarray = DEFAULT_BG,
    two_pose: bool = False,
) -> Image.Image:
    """San nền ảnh người thật theo từng vùng (chia chuẩn hóa ánh sáng về #f7f3ed phẳng),
    khử vignette/spotlight và đường nối dọc giữa ảnh (nếu có), đồng thời giữ trọn người,
    dụng cụ, thảm xám, giày xám và bóng đổ sát chân với mép chuyển mềm.
    """
    rgb = ImageOps.exif_transpose(im).convert("RGB")
    w, h = rgb.size
    arr = np.asarray(rgb, dtype=np.float32)

    sw = min(320, w)
    sh = max(64, int(round(h * sw / w)))
    arr_s = np.asarray(rgb.resize((sw, sh), Image.Resampling.BILINEAR), dtype=np.float32)

    # Ước lượng thô từ 4 viền để tách hạt giống nền khỏi chủ thể
    top_r = np.median(arr_s[: max(4, sh // 30), :, :], axis=0)
    bot_r = np.median(arr_s[-max(4, sh // 30):, :, :], axis=0)
    left_c = np.median(arr_s[:, : max(4, sw // 50), :], axis=1)
    right_c = np.median(arr_s[:, -max(4, sw // 50):, :], axis=1)
    vy = np.linspace(0.0, 1.0, sh, dtype=np.float32)[:, None, None]
    vx = np.linspace(0.0, 1.0, sw, dtype=np.float32)[None, :, None]
    bg_coarse = 0.65 * (top_r[None, :, :] * (1.0 - vy) + bot_r[None, :, :] * vy) + \
                0.35 * (left_c[:, None, :] * (1.0 - vx) + right_c[:, None, :] * vx)

    lum_s = arr_s.mean(axis=2)
    bg_lum_s = bg_coarse.mean(axis=2)
    chroma_s = np.abs((arr_s - lum_s[:, :, None]) - (bg_coarse - bg_lum_s[:, :, None])).sum(axis=2)
    warmth_s = arr_s[:, :, 0] - arr_s[:, :, 2]
    rg_s = arr_s[:, :, 0] - arr_s[:, :, 1]

    # Hạt giống nền kem studio sạch (loại da, mũi tên đỏ, thảm/giày xám lạnh và quần áo tối)
    bg_seed = (
        (lum_s >= 175.0) &
        (chroma_s <= 16.0) &
        (warmth_s >= 6.0) &
        (rg_s <= 14.0) &
        (np.abs(lum_s - bg_lum_s) <= 30.0)
    )
    seed_im = Image.fromarray((bg_seed.astype(np.uint8) * 255), mode="L").filter(ImageFilter.MinFilter(7))
    bg_seed_eroded = np.asarray(seed_im) > 128

    # Chỉ tách 2 nửa ước lượng nền nếu ảnh 2 tư thế thật sự có đường nối dọc ở giữa (ví dụ hit-dat-chong-goi)
    split_mid = None
    if two_pose:
        mid_lo, mid_hi = int(sw * 0.44), int(sw * 0.56)
        # Chỉ đo bước nhảy ở các dòng nền sạch (trên/dưới không đụng người/mũi tên)
        col_jump = np.abs(arr_s[:, 1:, :] - arr_s[:, :-1, :]).mean(axis=(0, 2))
        if mid_hi > mid_lo:
            cand_mid = mid_lo + int(np.argmax(col_jump[mid_lo:mid_hi]))
            # So sánh dải nền trên cùng trái/phải quanh cand_mid để chắc chắn là đường nối nền
            top_band = arr_s[: max(12, sh // 6), :, :]
            jump_top = float(np.abs(top_band[:, cand_mid, :] - top_band[:, cand_mid + 1, :]).mean())
            if col_jump[cand_mid] >= 2.2 or jump_top >= 2.8:
                split_mid = cand_mid + 1

    if split_mid is not None:
        bg_l = _inpaint_bg_region(arr_s[:, :split_mid, :], bg_seed_eroded[:, :split_mid], target_bg)
        bg_r = _inpaint_bg_region(arr_s[:, split_mid:, :], bg_seed_eroded[:, split_mid:], target_bg)
        mid_full = int(round(split_mid * w / sw))
        def _up(sub, tw):
            sub_u8 = np.clip(np.round(sub), 0, 255).astype(np.uint8)
            return np.asarray(Image.fromarray(sub_u8, mode="RGB").resize((tw, h), Image.Resampling.BICUBIC), dtype=np.float32)
        bg_field = np.concatenate([_up(bg_l, mid_full), _up(bg_r, w - mid_full)], axis=1)
    else:
        bg_s = _inpaint_bg_region(arr_s, bg_seed_eroded, target_bg)
        sub_u8 = np.clip(np.round(bg_s), 0, 255).astype(np.uint8)
        bg_field = np.asarray(Image.fromarray(sub_u8, mode="RGB").resize((w, h), Image.Resampling.BICUBIC), dtype=np.float32)

    # Chia chuẩn hóa ánh sáng vùng (flat-field) đưa toàn bộ nền về #f7f3ed nhưng giữ nguyên bóng đổ tiếp đất
    gain = np.clip(target_bg[None, None, :] / np.maximum(bg_field, 80.0), 0.88, 1.24)
    flat = np.clip(arr * gain, 0.0, 255.0)

    # Giữ trọn người, dụng cụ, thảm xám, giày xám, mũi tên và bóng đổ sát chân;
    # khử êm bóng tường/sàn loang xa chủ thể về đúng #f7f3ed để cắt khung Canvas không lộ vệt vuông
    flat_lum = flat.mean(axis=2)
    t_lum = float(target_bg.mean())
    lum_drop = t_lum - flat_lum
    t_chroma = target_bg - t_lum
    chroma_from_t = np.abs((flat - flat_lum[:, :, None]) - t_chroma[None, None, :]).sum(axis=2)
    flat_warmth = flat[:, :, 0] - flat[:, :, 2]

    # Chỉ đánh dấu chủ thể thật (da, quần áo, tóc, thảm xám, giày xám, ghế, mũi tên đỏ) — không bắt bóng tường kem mờ
    subject = (
        (lum_drop > 34.0) |
        (chroma_from_t > 14.0) |
        ((lum_drop > 9.0) & (flat_warmth < 5.0))
    )
    subj_s = Image.fromarray((subject.astype(np.uint8) * 255), mode="L").resize((sw, sh), Image.Resampling.BILINEAR)
    subj_s_bin = (np.asarray(subj_s) > 25).astype(np.uint8) * 255
    # Vùng giữ chủ thể + bóng tiếp đất sát chân (~3% chiều ảnh), chuyển mềm ra ngoài
    keep_s = Image.fromarray(subj_s_bin, mode="L").filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(radius=4.5))
    keep_zone = np.asarray(keep_s.resize((w, h), Image.Resampling.BILINEAR), dtype=np.float32) / 255.0

    # Ngoài vùng giữ chủ thể+bóng sát chân, mọi pixel bóng tường kem mờ (ít lệch sắc độ) đều chuyển mềm về đúng #f7f3ed
    d_flat = np.abs(flat - target_bg[None, None, :]).sum(axis=2)
    is_neutral_bg = (
        np.clip((140.0 - d_flat) / 45.0, 0.0, 1.0) *
        np.clip((18.0 - chroma_from_t) / 6.0, 0.0, 1.0) *
        np.clip((flat_warmth - 3.5) / 3.0, 0.0, 1.0)
    )
    # Kéo mạnh hơn đối với nhiễu rất nhỏ gần #f7f3ed (d_flat <= 24)
    tiny_ripple = np.clip((26.0 - d_flat) / 14.0, 0.0, 1.0)
    bg_pull = (1.0 - keep_zone) * np.maximum(is_neutral_bg, tiny_ripple)
    out = flat * (1.0 - bg_pull[:, :, None]) + target_bg[None, None, :] * bg_pull[:, :, None]
    return Image.fromarray(np.clip(np.round(out), 0, 255).astype(np.uint8), mode="RGB")


def _detect_fg_bbox(arr: np.ndarray) -> tuple[int, int, int, int, np.ndarray]:
    """Tách khung người + dụng cụ khỏi nền studio kem (đồng bộ ngưỡng với analyze_poses.py)."""
    h, w, _ = arr.shape
    a = arr.astype(np.int16)

    top_row = np.median(a[: max(4, min(12, h // 20)), :, :], axis=0)
    bot_row = np.median(a[-max(4, min(12, h // 20)):, :, :], axis=0)
    left_col = np.median(a[:, : max(4, min(12, w // 20)), :], axis=1)
    right_col = np.median(a[:, -max(4, min(12, w // 20)):, :], axis=1)

    vy = np.linspace(0.0, 1.0, h)[:, None, None]
    vx = np.linspace(0.0, 1.0, w)[None, :, None]
    bg_est = 0.65 * (top_row[None, :, :] * (1.0 - vy) + bot_row[None, :, :] * vy) + \
             0.35 * (left_col[:, None, :] * (1.0 - vx) + right_col[:, None, :] * vx)

    dist = np.abs(a - bg_est).sum(axis=2)
    arr_lum = a.mean(axis=2, keepdims=True)
    bg_lum = bg_est.mean(axis=2, keepdims=True)
    chroma_diff = np.abs((a - arr_lum) - (bg_est - bg_lum)).sum(axis=2)
    darker = np.maximum(0, bg_est - a).sum(axis=2)
    is_studio_bg = (arr_lum[:, :, 0] >= 170) & (chroma_diff <= 22) & (darker <= 68)

    fg = ((dist > 38) | (chroma_diff > 28)) & ~is_studio_bg
    if fg.sum() > 0:
        pad_fg = np.pad(fg.astype(np.uint8), 1, mode="constant")
        nbr = (
            pad_fg[:-2, 1:-1] + pad_fg[2:, 1:-1] +
            pad_fg[1:-1, :-2] + pad_fg[1:-1, 2:]
        )
        fg = (fg & (nbr >= 2)) | ((dist > 70) & ~is_studio_bg)

    ys, xs = np.where(fg)
    bg_rgb = np.median(
        np.concatenate([
            arr[: max(4, min(16, h // 20)), :, :].reshape(-1, 3),
            arr[:, : max(4, min(16, w // 20)), :].reshape(-1, 3),
            arr[:, -max(4, min(16, w // 20)):, :].reshape(-1, 3),
        ], axis=0),
        axis=0,
    ).astype(np.float32)

    if len(xs) < 120:
        # Fallback: giữ phần khung giữa nếu không tách được nền
        return 0, 0, w, h, bg_rgb

    x1 = int(xs.min())
    y1 = int(ys.min())
    x2 = int(xs.max()) + 1
    y2 = int(ys.max()) + 1
    return x1, y1, x2, y2, bg_rgb


def _prepare_pose_crop(im: Image.Image, target_bg: np.ndarray) -> tuple[Image.Image, int, int, int, int]:
    """Cắt sát người + dụng cụ kèm đệm an toàn, đồng bộ màu nền và làm mờ mép để ghép không lộ viền."""
    rgb = ImageOps.exif_transpose(im).convert("RGB")
    arr = np.asarray(rgb, dtype=np.float32)
    h, w, _ = arr.shape
    x1, y1, x2, y2, local_bg = _detect_fg_bbox(arr)

    # Cân nhẹ màu nền cục bộ về màu nền chung (giữ tự nhiên vùng da/áo bằng pha dần theo khoảng cách nền)
    bg_delta = target_bg - local_bg
    if np.abs(bg_delta).max() <= 18.0:
        dist_bg = np.abs(arr - local_bg[None, None, :]).sum(axis=2)
        bg_weight = np.clip(1.0 - (dist_bg - 15.0) / 45.0, 0.0, 1.0)[:, :, None]
        arr = np.clip(arr + bg_delta[None, None, :] * bg_weight, 0, 255)

    # Đệm an toàn không cắt tay chân / bóng sàn
    pad = max(16, int(round(min(w, h) * 0.025)))
    cx1 = max(0, x1 - pad)
    cy1 = max(0, y1 - pad)
    cx2 = min(w, x2 + pad)
    cy2 = min(h, y2 + pad)

    crop_arr = arr[cy1:cy2, cx1:cx2, :].astype(np.uint8)
    ch, cw, _ = crop_arr.shape

    # Tạo kênh alpha mờ nhẹ ở 12px mép ngoài để hòa vào nền kem
    feather = min(14, max(4, min(cw, ch) // 20))
    alpha = np.full((ch, cw), 255, dtype=np.float32)
    ramp = np.linspace(0.0, 1.0, feather, dtype=np.float32)
    alpha[:feather, :] *= ramp[:, None]
    alpha[-feather:, :] *= ramp[::-1, None]
    alpha[:, :feather] *= ramp[None, :]
    alpha[:, -feather:] *= ramp[None, ::-1]
    rgba = np.dstack([crop_arr, np.clip(np.round(alpha), 0, 255).astype(np.uint8)])

    # Khoảng cách từ đáy crop tới đúng vạch sàn y2 của nhân vật
    floor_offset_from_bottom = cy2 - y2
    # Chiều rộng/cao thật của nhân vật (không tính đệm) để tính tỉ lệ đồng nhất
    fig_w = max(1, x2 - x1)
    fig_h = max(1, y2 - y1)
    return Image.fromarray(rgba, mode="RGBA"), fig_w, fig_h, floor_offset_from_bottom, y1 - cy1


def _draw_curved_red_arrow(canvas: Image.Image, cx: int, cy: int, span: int = 76) -> None:
    """Vẽ mũi tên cong nhỏ màu đỏ ở rãnh giữa (supersample 2x cho mượt, analyze_poses.py tự nhận để xóa khi chạy Canvas)."""
    ss = 2
    box_w, box_h = span + 40, 64
    layer = Image.new("RGBA", (box_w * ss, box_h * ss), (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    red = (214, 48, 38, 255)

    # Đường cong nhẹ hướng sang phải
    x0 = 18 * ss
    x1 = (box_w - 22) * ss
    y_mid = (box_h // 2 + 4) * ss
    arc_lift = 14 * ss
    pts = []
    steps = 24
    for i in range(steps + 1):
        t = i / steps
        x = x0 + (x1 - x0) * t
        y = y_mid - math.sin(math.pi * t) * arc_lift
        pts.append((x, y))

    stroke = max(6, int(round(3.5 * ss)))
    draw.line(pts, fill=red, width=stroke, joint="curve")
    # Đầu mũi tên hướng theo tiếp tuyến đoạn cuối
    px1, py1 = pts[-3]
    px2, py2 = pts[-1]
    ang = math.atan2(py2 - py1, px2 - px1)
    head_len = 13 * ss
    head_spread = 0.52
    tip = (px2 + math.cos(ang) * (3 * ss), py2 + math.sin(ang) * (3 * ss))
    left_pt = (tip[0] - head_len * math.cos(ang - head_spread), tip[1] - head_len * math.sin(ang - head_spread))
    right_pt = (tip[0] - head_len * math.cos(ang + head_spread), tip[1] - head_len * math.sin(ang + head_spread))
    draw.polygon([tip, left_pt, right_pt], fill=red)

    arrow_im = layer.resize((box_w, box_h), Image.LANCZOS)
    # Khử viền hồng nhạt (anti-alias yếu) để analyze_poses.py nhận trọn vẹn mũi tên là pixel đỏ, không dính vào bbox nhân vật
    arr_a = np.asarray(arrow_im, dtype=np.uint8).copy()
    weak = arr_a[:, :, 3] < 165
    arr_a[weak, 3] = 0
    arr_a[~weak, 0] = 224
    arr_a[~weak, 1] = 36
    arr_a[~weak, 2] = 32
    arr_a[~weak, 3] = 255
    arrow_im = Image.fromarray(arr_a, mode="RGBA")
    canvas.paste(arrow_im, (cx - box_w // 2, cy - box_h // 2), arrow_im)


def stitch_start_end(start_path: Path, end_path: Path, out_path: Path) -> Path:
    """Ghép cặp ảnh _start và _end thành ảnh 2 tư thế 16:9 (1600×900):
    san nền từng ảnh về #f7f3ed phẳng trước khi cắt ghép, trái = đầu, phải = cuối,
    cùng tỉ lệ, cùng vạch sàn, nền kem phẳng, mũi tên đỏ nhỏ ở giữa.
    """
    with Image.open(start_path) as im_s, Image.open(end_path) as im_e:
        im_s = flatten_studio_background(im_s, target_bg=DEFAULT_BG, two_pose=False)
        im_e = flatten_studio_background(im_e, target_bg=DEFAULT_BG, two_pose=False)
        # Chuẩn hóa cùng kích thước đầu vào để cùng tỉ lệ pixel khi cắt
        if im_e.size != im_s.size:
            im_e = im_e.resize(im_s.size, Image.LANCZOS)

        target_bg = DEFAULT_BG.copy()
        crop_s, fig_ws, fig_hs, foff_s, _ = _prepare_pose_crop(im_s, target_bg)
        crop_e, fig_we, fig_he, foff_e, _ = _prepare_pose_crop(im_e, target_bg)

    margin_x = 48
    margin_top = 44
    margin_bot = 48
    gap = 128  # rãnh trống rộng ở giữa (64px ở bản 800×450) để mũi tên đỏ không chạm thân người
    slot_w = (STITCH_W - 2 * margin_x - gap) // 2  # 688 px mỗi bên
    slot_h = STITCH_H - margin_top - margin_bot    # 808 px

    # Một hệ số scale duy nhất cho cả hai tư thế -> cùng tỉ lệ tuyệt đối, bài nằm/chống tay rộng tự thu nhỏ đều hai bên
    max_w = max(crop_s.width, crop_e.width)
    max_h = max(crop_s.height, crop_e.height)
    scale = min(slot_w / max(1, max_w), slot_h / max(1, max_h))

    ns_w = max(1, int(round(crop_s.width * scale)))
    ns_h = max(1, int(round(crop_s.height * scale)))
    ne_w = max(1, int(round(crop_e.width * scale)))
    ne_h = max(1, int(round(crop_e.height * scale)))

    rs_s = crop_s.resize((ns_w, ns_h), Image.LANCZOS)
    rs_e = crop_e.resize((ne_w, ne_h), Image.LANCZOS)

    # Căn chung một vạch sàn; nếu cả hai tư thế thấp (bài nằm/bò) thì nâng vạch sàn lên cho cân giữa khung
    max_fig_h_scaled = max(fig_hs, fig_he) * scale
    floor_y = int(round((STITCH_H + max_fig_h_scaled) / 2.0))
    floor_y = min(STITCH_H - margin_bot, max(margin_top + int(round(max_fig_h_scaled)), floor_y))

    bg_tuple = tuple(int(np.clip(round(float(c)), 0, 255)) for c in target_bg)
    canvas = Image.new("RGB", (STITCH_W, STITCH_H), bg_tuple)

    # Vị trí dán trái & phải: căn giữa ngang trong từng nửa, căn đúng vạch sàn theo đáy nhân vật
    left_slot_cx = margin_x + slot_w // 2
    right_slot_cx = STITCH_W - margin_x - slot_w // 2

    sx = left_slot_cx - ns_w // 2
    sy = floor_y + int(round(foff_s * scale)) - ns_h
    sy = max(4, min(STITCH_H - ns_h - 4, sy))

    ex = right_slot_cx - ne_w // 2
    ey = floor_y + int(round(foff_e * scale)) - ne_h
    ey = max(4, min(STITCH_H - ne_h - 4, ey))

    canvas.paste(rs_s, (sx, sy), rs_s)
    canvas.paste(rs_e, (ex, ey), rs_e)

    # Mũi tên cong đỏ nhỏ ở giữa hai tư thế
    arrow_y = int(round(floor_y - max_fig_h_scaled * 0.52))
    arrow_y = max(margin_top + 40, min(STITCH_H - margin_bot - 40, arrow_y))
    _draw_curved_red_arrow(canvas, STITCH_W // 2, arrow_y, span=74)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out_path, "PNG")
    return out_path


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
    found_pairs = {"m": {}, "f": {}}  # slug -> {"start": Path, "end": Path}
    found_vids = {"m": {}, "f": {}}
    bad_names = []
    bad_ratios = []
    incomplete_pairs = []

    for p in sorted(in_dir.iterdir()):
        if not p.is_file():
            continue
        if p.name.lower() in ("progress.json", "cost_log.json") or p.suffix.lower() == ".html":
            continue

        mp = PAIR_RE.match(p.name)
        if mp:
            slug, gender, part = mp.group(1).lower(), mp.group(2).lower(), mp.group(3).lower()
            if slug not in target_set:
                bad_names.append(f"{p.name} (không thuộc danh sách lô {args.lo})")
                continue
            try:
                with Image.open(p) as im:
                    w, h = im.size
                ratio = w / max(1, h)
                if ratio < 1.50 or ratio > 2.05:
                    bad_ratios.append((p.name, f"{w}x{h} (tỉ lệ {ratio:.2f}, cần ~16:9 ≈ 1.78)"))
                else:
                    found_pairs[gender].setdefault(slug, {})[part] = p
            except Exception as exc:
                bad_ratios.append((p.name, f"không đọc được ảnh: {exc}"))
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

    # Kiểm tra các cặp _start / _end đủ bộ hay thiếu 1 nửa
    ready_pairs = {"m": {}, "f": {}}
    for gender in ("m", "f"):
        for slug, parts in found_pairs[gender].items():
            if "start" in parts and "end" in parts:
                ready_pairs[gender][slug] = (parts["start"], parts["end"])
            else:
                missing_part = "end" if "start" in parts else "start"
                incomplete_pairs.append(f"{slug}_{gender} (thiếu _{missing_part})")

    effective_imgs = {
        "m": set(found_imgs["m"]) | set(ready_pairs["m"]),
        "f": set(found_imgs["f"]) | set(ready_pairs["f"]),
    }

    print(f"=== Kiểm tra {in_dir} (Lô {args.lo}: {len(target_slugs)} bài) ===")
    if bad_names:
        print("CẢNH BÁO — File sai quy ước tên (<slug>_m.png / <slug>_m_start.png + _end.png / <slug>_m.mp4):")
        for bn in bad_names:
            print(f"  - {bn}")
    if bad_ratios:
        print("CẢNH BÁO — Ảnh sai tỉ lệ (bị bỏ qua, cần ảnh ngang 16:9):")
        for fn, reason in bad_ratios:
            print(f"  - {fn}: {reason}")
    if incomplete_pairs:
        print("CẢNH BÁO — Cặp ảnh _start/_end chưa đủ (bị bỏ qua cho tới khi đủ cặp):")
        for ip in incomplete_pairs:
            print(f"  - {ip}")

    missing_m = [s for s in target_slugs if s not in effective_imgs["m"]]
    missing_f = [s for s in target_slugs if s not in effective_imgs["f"]]
    print(
        f"Tìm thấy: {len(effective_imgs['m'])}/{len(target_slugs)} ảnh nam "
        f"(cặp start/end: {len(ready_pairs['m'])}, ảnh ghép sẵn: {len(found_imgs['m'])}), "
        f"{len(effective_imgs['f'])}/{len(target_slugs)} ảnh nữ "
        f"(cặp start/end: {len(ready_pairs['f'])}, ảnh ghép sẵn: {len(found_imgs['f'])}), "
        f"{len(found_vids['m'])} video nam, {len(found_vids['f'])} video nữ."
    )
    if missing_m:
        print("Còn thiếu ảnh NAM:", ", ".join(missing_m))
    if missing_f:
        print("Còn thiếu ảnh NỮ :", ", ".join(missing_f))

    if args.dry_run:
        print("(Dry-run: không ghi file.)")
        return

    if not effective_imgs["m"] and not effective_imgs["f"] and not found_vids["m"] and not found_vids["f"]:
        print("Không có file hợp lệ nào để xử lý.")
        sys.exit(0)

    # 1. San nền phẳng #f7f3ed cho cả ảnh ghép sẵn lẫn cặp _start/_end rồi tối ưu WebP 800x450
    with tempfile.TemporaryDirectory() as stitch_tmp:
        stitch_dir = Path(stitch_tmp)
        resolved_imgs = {"m": {}, "f": {}}
        for gender in ("m", "f"):
            for slug, src_img in found_imgs[gender].items():
                if slug in ready_pairs[gender]:
                    continue
                flat_out = stitch_dir / f"{slug}_{gender}_flat.png"
                with Image.open(src_img) as im_src:
                    fl = flatten_studio_background(im_src, target_bg=DEFAULT_BG, two_pose=True)
                    fl.save(flat_out, "PNG")
                resolved_imgs[gender][slug] = flat_out
                print(f"SAN NỀN {slug} [{gender}]: {src_img.name} -> #f7f3ed")
            for slug, (p_start, p_end) in ready_pairs[gender].items():
                stitched = stitch_dir / f"{slug}_{gender}.png"
                stitch_start_end(p_start, p_end, stitched)
                resolved_imgs[gender][slug] = stitched
                print(f"GHÉP {slug} [{gender}]: {p_start.name} + {p_end.name} -> 1600x900 (#f7f3ed)")

        for gender in ("m", "f"):
            items = [f"{slug}={path}" for slug, path in resolved_imgs[gender].items()]
            if items:
                run_cmd(
                    [sys.executable, str(TOOLS_DIR / "optimize_images.py"), "--gender", gender, *items],
                    f"optimize_images.py [{gender}]",
                )

    # 2. Đảm bảo media.json có đúng đường dẫn img/img_f/video/video_f cho các bài đang xử lý
    media = json.loads(MEDIA_PATH.read_text(encoding="utf-8"))
    touched_media = False
    for slug in effective_imgs["m"] | effective_imgs["f"] | set(found_vids["m"]) | set(found_vids["f"]):
        name = slug_to_name[slug]
        entry = media[name]
        if slug in effective_imgs["m"] and not entry.get("img"):
            entry["img"] = f"img/exercises/{slug}.webp"
            touched_media = True
        if slug in effective_imgs["f"] and not entry.get("img_f"):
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
        slugs = sorted(effective_imgs[gender])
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
