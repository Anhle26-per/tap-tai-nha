"""Gói các câu đã thu thành tệp gọn cho app và viết app/voice_data.js.
Chạy: FFMPEG=<đường dẫn> python pack.py <thư mục wav>   (cần numpy, soundfile, node)
Mỗi động tác một tệp app/audio/<vi|en>/<m|f>/<gói>.m4a; voice_data.js giữ mốc từng câu trong tệp."""
import hashlib, json, os, re, subprocess, sys, unicodedata
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np
import soundfile as sf
sys.path.insert(0, str(Path(__file__).parent))
import texts
from record import key, SR

ROOT, OUT = texts.ROOT, texts.ROOT / "app/audio"
RATE = "26k"
GAP = int(.14 * SR)                       # khoảng lặng giữa hai câu, để máy giải mã lệch một chút vẫn không dính câu


def norm(t):
    return re.sub(r"[\W_]+", " ", unicodedata.normalize("NFC", t).lower()).strip()


def h36(t):                               # FNV-1a 32 bit trên mã UTF-16, giống voiceHash() trong app/voice.js
    h = 2166136261
    b = norm(t).encode("utf-16-le")
    for i in range(0, len(b), 2):
        h = ((h ^ (b[i] | b[i + 1] << 8)) * 16777619) & 0xFFFFFFFF
    s = ""
    while True:
        h, r = divmod(h, 36)
        s = "0123456789abcdefghijklmnopqrstuvwxyz"[r] + s
        if not h:
            return s


def app_names():
    """Mọi tên trong app ứng với một tệp (nhiều tên dùng chung hình thì chung tiếng)."""
    out, bare = {}, lambda n: re.sub(r"\s*\([^)]*\)", "", re.sub(r"\s*·.*$", "", n))
    for f in ("media.json", "demos.json"):
        d = texts.load(f)
        for k, v in (d.get("items") or d).items():
            out.setdefault("m-" + v["slug"], []).append(bare(k))
    for k, v in texts.load("yoga.json")["poses"].items():
        out.setdefault("y-" + v["slug"], []).append(bare(k))
    return out


def plan(lang):
    """{gói: [(khóa, câu)]}"""
    packs = {p: list(e["say"].items()) for p, e in texts.entries(lang).items()}
    com = list(texts.common(lang).items())
    first = [x for x in com if re.fullmatch(r"n\d|n1\d|n20|in|out|hold|go", x[0])]
    packs["c-num"] = first
    seen, rest = set(), []
    for k, t in com:
        if (k, t) not in first and norm(t) not in seen:
            seen.add(norm(t)); rest.append((k, t))
    for i in range(0, len(rest), 26):
        packs[f"c-{i // 26}"] = rest[i:i + 26]
    return packs


def build(job):
    lang, who, pack, items, store = job
    parts, marks, pos = [np.zeros(GAP, np.float32)], [], GAP
    for k, t in items:
        a, sr = sf.read(store / f"{key(lang, who, t)}.wav", dtype="float32")
        assert sr == SR
        f = min(240, len(a) // 4)
        a[:f] *= np.linspace(0, 1, f); a[-f:] *= np.linspace(1, 0, f)
        parts += [a, np.zeros(GAP, np.float32)]
        marks += [round(pos / SR * 1000), round(len(a) / SR * 1000)]
        pos += len(a) + GAP
    dst = OUT / lang / who / f"{pack}.m4a"
    dst.parent.mkdir(parents=True, exist_ok=True)
    pcm = (np.concatenate(parts) * 32767).astype("<i2").tobytes()
    tag, seen = hashlib.sha1(pcm + RATE.encode()).hexdigest(), store / f"{lang}-{who}-{pack}.sha"      # gói không đổi thì khỏi nén lại
    if dst.exists() and seen.exists() and seen.read_text() == tag:
        return lang, who, pack, marks
    subprocess.run([os.environ["FFMPEG"], "-v", "error", "-y", "-f", "s16le", "-ar", str(SR), "-ac", "1", "-i", "-", "-ar", "24000", "-c:a", "aac", "-b:a", RATE,
                    "-map_metadata", "-1", "-movflags", "+faststart", "-threads", "1", str(dst)], input=pcm, check=True)
    seen.write_text(tag)
    return lang, who, pack, marks


if __name__ == "__main__":
    store, names, data, jobs, missing = Path(sys.argv[1]), app_names(), {}, [], []
    for lang in ("vi", "en"):
        data[lang] = {}
        for pack, items in plan(lang).items():
            lack = [t for _, t in items if not all((store / f"{key(lang, w, t)}.wav").exists() for w in "mf")]
            missing += lack
            items = [x for x in items if x[1] not in lack]
            data[lang][pack] = {"k": [k for k, _ in items], "h": [h36(t) for _, t in items]}
            if lang == "vi" and pack in names:
                data[lang][pack]["n"] = [h36(n) for n in names[pack]]
            jobs += [(lang, who, pack, items, store) for who in "mf"]
    with ThreadPoolExecutor(4) as ex:
        for lang, who, pack, marks in ex.map(build, jobs):
            data[lang][pack][who] = marks
    beats = json.loads((ROOT / "data/video_beats.json").read_text("utf-8")) | texts.BEATS_FIX
    e = texts.entries("vi")
    out = {"beats": beats, "flip": sorted(texts.FLIP), "outFirst": sorted(texts.OUT_FIRST), "kind": {p: v["kind"] for p, v in e.items() if v["kind"] in ("hold", "loop")}, "packs": data}
    dump = lambda v: json.dumps(v, ensure_ascii=False, separators=(",", ":"))
    (ROOT / "app/voice_data.js").write_text("// Tệp sinh tự động bởi tools/voice/pack.py. Đừng sửa tay.\nwindow.VOICE_DATA = " + dump(out).replace('"m-', '\n"m-').replace('"y-', '\n"y-') + ";\n", "utf-8", newline="\n")
    print("CÒN THIẾU" if missing else "đủ câu", len(missing), missing[:4])
    files = list(OUT.rglob("*.m4a"))
    print(len(files), "tệp", round(sum(f.stat().st_size for f in files) / 1e6, 1), "MB; voice_data", round((ROOT / "app/voice_data.js").stat().st_size / 1e3), "KB")
