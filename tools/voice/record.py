"""Thu giọng bằng VieNeu-TTS v3 Turbo (Apache-2.0): python record.py <vi|en> <m|f> <thư mục lưu tạm>
Mỗi câu lưu một tệp wav theo mã băm, chạy lại thì chỉ thu câu còn thiếu
hoặc câu lệch cao độ (chạy pitch.py trước để đo)."""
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
    import json
    import pitch
    # Điểm cao độ đã đo (pitch.py), và sổ các câu đã thu lại: chạy lại thì không làm hai lần
    book = store / f"pitch-{lang}-{who}.jsonl"
    marks = json.loads((store / "pitch.json").read_text(encoding="utf-8")) if (store / "pitch.json").exists() else {}
    done = {json.loads(x)[0] for x in book.read_text(encoding="utf-8").splitlines()} if book.exists() else set()
    todo = []
    for t in all_texts(lang):
        k = key(lang, who, t)
        if k not in done and not ((store / f"{k}.wav").exists() and marks.get(k, 9) <= pitch.OK):
            todo.append((len(t.split()) > 5, t))
    todo = [t for _, t in sorted(todo, key=lambda x: x[0])]          # câu hô ngắn trước
    t0, weird = time.time(), 0
    for n, t in enumerate(todo):
        k, words, best = key(lang, who, t), len(t.split()), None
        ideal = words * (0.27 if lang == "vi" else 0.33) + 0.25 * t.count(",")
        f = store / f"{k}.wav"
        for turn in range(-1, 12 if words <= 5 else 6):
            if turn < 0:
                if not f.exists():
                    continue
                a = sf.read(f, dtype="float32")[0]                    # lượt cũ cũng được xét
            else:
                a = trim(np.asarray(tts.infer(t, voice=VOICES[who], temperature=0.8), dtype=np.float32))
            off = abs(np.log(max(0.05, len(a) / SR) / ideal))
            bad, mid = pitch.score(a, t, lang, who)
            total = bad + 4 * max(0, off - 0.45)                      # cao độ giống giọng thường, độ dài hợp số chữ
            if best is None or total < best[0]:
                best = (total, a, mid)
            if total <= (1.0 if words <= 5 else 1.4):
                break
        sf.write(f, loudness(best[1]), SR, subtype="PCM_16")
        with book.open("a", encoding="utf-8") as h:
            h.write(json.dumps([k, round(best[0], 2), best[2], t], ensure_ascii=False) + "\n")
        if best[0] > 2.5:
            weird += 1
            print("LẠ", round(best[0], 1), best[2], round(len(best[1]) / SR, 2), t, flush=True)
        if n % 50 == 0:
            print(n, "/", len(todo), round(time.time() - t0), "s", flush=True)
    print("XONG", len(todo), round(time.time() - t0), flush=True)
