"""Đo nhịp của từng video: các mốc đổi chiều, để giọng hô khớp chuyển động.
Chạy: FFMPEG=<đường dẫn> python beats.py  ->  data/video_beats.json {tệp: [0, mốc xa nhất, về đầu, ...]} (giây, cần numpy)"""
import json, os, subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np

ROOT, FPS = Path(__file__).resolve().parents[2], 12


def beats(f):
    raw = subprocess.run([os.environ["FFMPEG"], "-v", "error", "-i", str(f), "-vf", f"fps={FPS},scale=64:64,format=gray", "-f", "rawvideo", "-"], capture_output=True).stdout
    a = np.frombuffer(raw, np.uint8).reshape(-1, 64, 64).astype(float)
    d = np.abs(a - a[0]).mean((1, 2))
    d, n = d / max(d.max(), 1e-6), len(a)
    marks, far, i0 = [0.0], False, 0
    for i in range(n):                               # đi xa quá 0,7 là tới cuối nhịp, về dưới 0,3 là hết nhịp
        if not far and d[i] > 0.7:
            far, i0 = True, i
        elif far and d[i] < 0.3:
            seg = d[i0:i]
            top = np.where(seg >= seg.max() - 0.06)[0]
            marks.append(round(float(i0 + (top[0] + top[-1]) / 2) / FPS, 2))
            j = i
            while j + 1 < n and d[j + 1] <= 0.3:
                j += 1
            marks.append(round((n if j == n - 1 else (i + j) / 2) / FPS, 2))
            far = False
    # Hai mốc sát nhau là do xoay nhỏ, hình ít đổi nên đo bị nhiễu: chia đôi cả vòng
    return marks if len(marks) > 2 and min(b - a for a, b in zip(marks, marks[1:])) > .35 else [0.0, round(n / 2 / FPS, 2), round(n / FPS, 2)]


if __name__ == "__main__":
    files = sorted((ROOT / "app/video").rglob("*.mp4"))
    with ThreadPoolExecutor(3) as ex:
        res = dict(zip((f.relative_to(ROOT / "app/video").as_posix() for f in files), ex.map(beats, files)))
    (ROOT / "data/video_beats.json").write_text("{\n" + ",\n".join(f'  "{k}": {json.dumps(v)}' for k, v in res.items()) + "\n}\n", "utf-8", newline="\n")
    print(len(res), "video")
