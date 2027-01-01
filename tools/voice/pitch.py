"""Đo cao độ câu thu: python pitch.py <thư mục wav> → in số câu lệch, ghi pitch.json.
Bộ đọc hay đẩy câu ngắn lên cao hoặc xuống thấp hơn giọng thường cả chục nửa cung, nghe không giống người Việt nói."""
import json, sys, unicodedata
from pathlib import Path
import numpy as np
import librosa
sys.path.insert(0, str(Path(__file__).parent))

REF = {("vi", "m"): 89, ("vi", "f"): 244, ("en", "m"): 83, ("en", "f"): 250}   # Hz, cao độ giữa của giọng khi đọc câu dài
RANGE = {"m": (60, 350), "f": (110, 520)}
TONE = {"\u0301": 1.0, "\u0300": -0.5, "\u0323": -1.2, "\u0309": -0.3, "\u0303": 0.5}   # sắc, huyền, nặng, hỏi, ngã
OK = 1.3


def curve(a, who, sr=48000):
    b = librosa.resample(np.asarray(a, dtype=np.float32), orig_sr=sr, target_sr=16000)
    lo, hi = RANGE[who]
    f, _, _ = librosa.pyin(b, fmin=lo, fmax=hi, sr=16000, frame_length=1024, hop_length=200)
    f = f[~np.isnan(f)]
    return 12 * np.log2(f) if len(f) >= 4 else None


def target(text, lang):
    """Câu ngắn lệch theo thanh điệu: 'sáu' vốn cao hơn 'một'."""
    w = text.split()
    if lang != "vi" or len(w) > 4:
        return 0.0
    return sum(TONE.get(c, 0) for x in w for c in unicodedata.normalize("NFD", x)) / len(w)


def score(a, text, lang, who, sr=48000):
    """(điểm lệch, cao độ giữa so với giọng thường); điểm càng nhỏ càng giống giọng nói thường."""
    s = curve(a, who, sr)
    if s is None:
        return 9.0, None                 # giọng khàn, không ra tiếng
    s = s - 12 * np.log2(REF[lang, who])
    m, top = float(np.median(s)), float(np.percentile(s, 90))
    return abs(m - target(text, lang)) + 0.5 * max(0, top - 7.5), round(m, 2)


def _one(x):
    import soundfile as sf
    lang, who, text, f = x
    a, sr = sf.read(f, dtype="float32")
    return lang, who, text, len(a) / sr, *score(a, text, lang, who, sr)


if __name__ == "__main__":
    from concurrent.futures import ProcessPoolExecutor
    import record
    store = Path(sys.argv[1])
    jobs = [(l, w, t, str(f)) for l in ("vi", "en") for w in "mf" for t in record.all_texts(l)
            if (f := store / f"{record.key(l, w, t)}.wav").exists()]
    with ProcessPoolExecutor(4) as p:
        res = list(p.map(_one, jobs, chunksize=40))
    (store / "pitch.json").write_text(json.dumps({record.key(r[0], r[1], r[2]): r[4] for r in res}), encoding="utf-8")
    for l in ("vi", "en"):
        for w in "mf":
            q = [r for r in res if r[0] == l and r[1] == w]
            long = [r[5] for r in q if len(r[2].split()) > 8 and r[5] is not None]
            bad = [r for r in q if r[4] > OK]
            print(l, w, f"{len(q)} câu, giọng thường lệch {np.median(long):+.2f} (sd {np.std(long):.2f}) so với REF, lệch quá {OK}: {len(bad)},",
                  f"câu ngắn {sum(len(r[2].split()) <= 5 for r in bad)}, không ra tiếng {sum(r[5] is None for r in q)}, tệ nhất",
                  [(r[2][:24], r[5]) for r in sorted(bad, key=lambda r: -r[4]) if r[5] is not None][:4], flush=True)
