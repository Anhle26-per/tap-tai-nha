"""Thu giọng bằng VieNeu-TTS v3 Turbo (Apache-2.0): python record.py <vi|en> <m|f> <thư mục lưu tạm>
Mỗi câu lưu một tệp wav theo mã băm, chạy lại thì chỉ thu câu còn thiếu."""
import ctypes, hashlib, sys, time
from pathlib import Path
import numpy as np
import soundfile as sf
sys.path.insert(0, str(Path(__file__).parent))
import texts

VOICES = {"m": "Adam", "f": "Thục Đoan"}      # nam và nữ miền Nam, người dùng đã nghe và chọn 01/01/2027
SR = 48000


def key(lang, who, text):
    return hashlib.sha1(f"{lang}|{VOICES[who]}|{text}".encode()).hexdigest()[:16]


def trim(a, th=0.03):
    a = a / max(1e-6, np.abs(a).max())
    i = np.where(np.abs(a) > th)[0]
    return a[max(0, i[0] - 1200): i[-1] + 3600] if len(i) else a


def loudness(a):
    v = a[np.abs(a) > 0.05]
    return a * min(0.95 / np.abs(a).max(), 0.16 / max(1e-6, float(np.sqrt((v ** 2).mean()))))


def all_texts(lang):
    out = [t for e in texts.entries(lang).values() for t in e["say"].values()] + list(texts.common(lang).values())
    return list(dict.fromkeys(out))


if __name__ == "__main__":
    lang, who, store = sys.argv[1], sys.argv[2], Path(sys.argv[3])
    store.mkdir(parents=True, exist_ok=True)
    try:
        ctypes.windll.kernel32.SetPriorityClass(ctypes.windll.kernel32.GetCurrentProcess(), 0x4000)   # nhường máy cho việc khác
    except AttributeError:
        pass
    from vieneu import Vieneu
    tts = Vieneu()
    todo = [t for t in all_texts(lang) if not (store / f"{key(lang, who, t)}.wav").exists()]
    t0 = time.time()
    for n, t in enumerate(todo):
        words, best = len(t.split()), None
        ideal = words * (0.27 if lang == "vi" else 0.33) + 0.25 * t.count(",")
        for _ in range(4):
            a = trim(np.asarray(tts.infer(t, voice=VOICES[who], temperature=0.7), dtype=np.float32))
            off = abs(np.log(max(0.05, len(a) / SR) / ideal))
            if best is None or off < best[0]:
                best = (off, a)
            if off < 0.45:                            # độ dài hợp lý so với số chữ, không lặp hay nuốt chữ
                break
        sf.write(store / f"{key(lang, who, t)}.wav", loudness(best[1]), SR, subtype="PCM_16")
        if best[0] > 0.7:
            print("LẠ", round(len(best[1]) / SR, 2), t, flush=True)
        if n % 50 == 0:
            print(n, "/", len(todo), round(time.time() - t0), "s", flush=True)
    print("XONG", len(todo), round(time.time() - t0), flush=True)
