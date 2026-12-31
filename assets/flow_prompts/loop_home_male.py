"""Nối lại video nam bài tại nhà cho khép vòng (đi rồi về). Video gốc đợt 22/12/2026 hết ở giữa động tác nên bị nhảy hình khi lặp.
Chạy: FFMPEG=<đường dẫn> python loop_home_male.py <thư mục video gốc> <thư mục ra>
CUT: đoạn từ tư thế đầu tới tư thế cuối của một nhịp, tính bằng giây trong video gốc."""
import os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

CUT = {
    "bay-vai-sau-1-tay": (0.0, 3.33),
    "bay-vai-sau-2-qua": (0.0, 1.17),
    "bulgarian-split-squat-1-qua": (0.0, 2.04),
    "bulgarian-split-squat-2-qua": (0.0, 2.38),
    "chat-cui": (0.0, 1.46),
    "cheo-ta-1-tay": (0.0, 1.12),
    "cheo-ta-don-cui-nguoi": (0.0, 1.04),
    "chong-day-ghe": (0.12, 1.33),
    "crunch-om-ta": (0.12, 1.38),
    "crunch": (0.21, 1.75),
    "cuon-bua-1-tay": (0.04, 1.58),
    "cuon-bua-2-qua": (0.0, 1.21),
    "cuon-ta-don": (0.25, 1.5),
    "cuon-tay-1-tay": (0.04, 1.04),
    "cuon-tay-tap-trung": (0.12, 2.4),
    "day-vai-1-tay": (0.17, 1.08),
    "day-vai-arnold-1-tay": (0.0, 3.25),
    "day-vai-arnold-2-qua": (0.08, 3.17),
    "day-vai-dung-2-qua": (0.21, 1.04),
    "dead-bug": (0.08, 1.29),
    "duoi-tay-sau-qua-dau": (0.08, 0.9),
    "floor-press-1-tay": (0.08, 1.42),
    "floor-press-2-qua": (0.12, 1.0),
    "goblet-squat": (0.04, 2.12),
    "hip-thrust-ta-don-barbell": (0.17, 1.96),
    "hip-thrust-ta-don": (0.21, 1.25),
    "hit-dat-kim-cuong": (0.21, 1.42),
    "hit-dat": (0.33, 1.5),
    "hollow-hold": (0.21, 3.04),
    "kickback-2-qua": (0.0, 0.83),
    "kickback-tay-sau": (0.17, 0.9),
    "nam-sap-chu-y-t": (0.08, 3.46),
    "nang-chan-co-goi": (0.04, 2.08),
    "nang-chan-thang": (0.08, 1.15),
    "nang-ta-truoc-mat": (0.04, 1.21),
    "nang-vai-ngang-1-tay": (0.17, 2.0),
    "nang-vai-ngang-2-qua": (0.33, 1.29),
    "nhon-bap-chan-1-chan": (0.0, 2.25),
    "plank-cham-vai": (0.0, 2.33),
    "plank-nghieng": (0.29, 1.58),
    "plank": (0.08, 3.0),
    "pullover-nam-san": (0.17, 1.42),
    "rdl-om-1-qua": (0.21, 2.1),
    "rdl-ta-don": (0.21, 2.71),
    "renegade-row": (0.0, 1.92),
    "reverse-crunch": (2.2, 3.25),
    "russian-twist": (0.17, 3.54),
    "swing-ta-don": (0.17, 3.3),
    "thruster-2-qua": (0.0, 2.12),
}


def run(item):
    slug, (a, b) = item
    fc = f"[0:v]scale=960:540,trim={a}:{b},setpts=PTS-STARTPTS,split[f][t];[t]reverse[r];[f][r]concat=n=2:v=1,fps=24[v]"
    subprocess.run([os.environ["FFMPEG"], "-v", "error", "-y", "-i", str(Path(sys.argv[1], slug + ".mp4")), "-filter_complex", fc, "-map", "[v]", "-an",
                    "-c:v", "libx264", "-preset", "slow", "-crf", "25", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-map_metadata", "-1", "-threads", "2",
                    str(Path(sys.argv[2], slug + ".mp4"))], check=True)


if __name__ == "__main__":
    Path(sys.argv[2]).mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(2) as ex:
        list(ex.map(run, CUT.items()))
    print("đã nối", len(CUT), "video")
