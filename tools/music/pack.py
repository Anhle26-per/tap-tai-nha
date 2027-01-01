"""Cắt, cân độ to và nén nhạc nền vào app/audio/music/.

Nhạc của HoliznaCC0 trên freemusicarchive.org, giấy phép CC0 1.0 (trang từng bản ghi "AI generated? No", "Instrumental: Yes").
Chạy:  FFMPEG=<ffmpeg> python tools/music/pack.py <thư mục mp3 gốc>
Tệp gốc không commit. Thêm bản mới: thêm một dòng vào TRACKS rồi thêm tên vào LISTS trong app/music.js.
"""
import os
import re
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

FF = os.environ.get('FFMPEG', 'ffmpeg')
OUT = Path(__file__).resolve().parents[2] / 'app' / 'audio' / 'music'
LUFS = -18          # mọi bản to bằng nhau; app/music.js mới hạ xuống làm nền
# tên tệp: (tệp gốc, giây bắt đầu, độ dài, kbps, tên bản gốc)
TRACKS = {
    'calm-1': ('y-cosmic', 30, 192, 72, 'Cosmic Waves'),
    'calm-2': ('y-med11', 20, 190, 72, '20 Minute Meditation 11'),
    'calm-3': ('y-rain', 30, 192, 72, 'Rain _ Sleep _ Meditation'),
    'calm-4': ('y-med4', 20, 190, 72, '20 Minute Meditation 4'),
    'drive-1': ('p-remix', 10.2, 135, 96, 'Phonk Remix'),
    'drive-2': ('p-pantheon', 11, 168, 96, 'Pantheon'),
    'drive-3': ('p-ish', 16, 102, 96, 'Phonk ish'),
    'drive-4': ('p-readj', 12, 199, 96, 'Re Adusjtment'),
    'soft-1': ('l-bubbles', 0, 141, 80, 'Bubbles'),
    'soft-2': ('l-walking', 0, 152, 80, 'Walking Away'),
    'soft-3': ('l-doodles', 0, 133, 80, 'Doodles'),
    'soft-4': ('l-projector', 0, 126, 80, 'Projector Screen'),
}


def run(*a):
    return subprocess.run([FF, '-hide_banner', *a], capture_output=True, text=True, encoding='utf-8', errors='ignore').stderr


def loud(src, *cut, af='anull'):
    e = run(*cut, '-i', str(src), '-af', f'{af},ebur128=peak=true', '-f', 'null', '-')
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', e)[-1]), float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', e)[-1])


def one(item, src_dir):
    name, (src, start, secs, kbps, _) = item
    f, cut = Path(src_dir) / f'{src}.mp3', ('-ss', str(start), '-t', str(secs))
    eq = 'highpass=f=45'                                   # loa điện thoại không phát được tiếng siêu trầm
    gain = LUFS - loud(f, *cut, af=eq)[0]
    af = f'{eq},volume={gain:.2f}dB,alimiter=limit=0.7:level=disabled,afade=t=in:d=0.03,afade=t=out:st={secs - .5}:d=0.5'
    out = OUT / f'{name}.m4a'
    run('-y', *cut, '-i', str(f), '-af', af, '-vn', '-map_metadata', '-1', '-ar', '44100', '-c:a', 'aac', '-b:a', f'{kbps}k', '-movflags', '+faststart', str(out))
    i, p = loud(out)
    return f'{name:8} {secs:5}s {out.stat().st_size / 1e6:4.1f} MB  {i:6.1f} LUFS  đỉnh {p:5.1f} dB' + ('' if abs(i - LUFS) < 1 and p < 0 else '  LỆCH')


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(3) as ex:
        for line in ex.map(lambda t: one(t, sys.argv[1]), TRACKS.items()):
            print(line)
    print(f'Tổng {sum(p.stat().st_size for p in OUT.glob("*.m4a")) / 1e6:.1f} MB')
