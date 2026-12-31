"""Mọi câu cần thu cho giọng huấn luyện viên, sinh từ data/coach.json (và coach_en.json)."""
import json, re, subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
load = lambda f: json.loads((ROOT / "data" / f).read_text("utf-8"))
EFFORT_SECOND = re.compile(r"^(hạ|xuống|gập|ngồi|lùi|bước|lăn|chạm)", re.I)     # nhịp đầu là nhịp hạ thì hít vào trước
LONGER = {"hạ": "hạ xuống", "nâng": "nâng lên", "cuốn": "cuốn lên", "ngồi": "ngồi xuống", "gập": "gập người", "thu": "thu về", "mở": "mở ra",
          "khép": "khép lại", "nhón": "nhón lên", "ép": "ép vào", "duỗi": "duỗi ra", "thả": "thả về", "về": "đưa về", "đá": "đá lên", "xoay": "xoay người", "lùi": "lùi chân"}
UP_PRESS = re.compile(r"^(hit-dat|floor-press|day-vai|day-nguc-(tren|ta|doc)|thruster)")
# Tư thế yoga vào thế khi thở ra (gập, vặn, hạ người); còn lại vào thế khi hít vào
OUT_FIRST = set("""gap-nguoi chaturanga cho-up-mat em-be tu-the-ghe ghe-xoay goc-nghieng tam-giac nu-than gap-chan-rong bo-cau con-buom ngoi-gap-truoc
ngoi-gap-mot-chan ngoi-van-minh nam-van-minh em-be-vui-ve lunge-cao-xoay chien-binh-khiem-nhuong vong-hoa than-lan xoac-nua canh-cong ngoi-goc-rong
tam-giac-xoay xoac-doc cai-cay-nam lunge-thap chien-binh-2 thu-gian""".split())

OUT_ALWAYS = {"plank-cham-vai", "di-ngang-voi-day", "keo-xa-am"}      # lời gốc dặn thở ra ở nhịp đầu


def spoken_name(name):
    n = re.sub(r"\s*\(.*?\)|\s*·.*$", "", name).replace("–", ", ")
    return n.replace("RDL", "Romanian deadlift")


def names():
    out = {}
    for f in ("media.json", "demos.json"):
        d = load(f)
        for k, v in (d.get("items") or d).items():
            out.setdefault(v["slug"], spoken_name(k))
    return out, {v["slug"]: spoken_name(k) for k, v in load("yoga.json")["poses"].items()}


def low(w):
    return w[:1].lower() + w[1:]


def entries(lang="vi"):
    """{mã tệp: {"kind", "out": thở ra trước?, "say": {khóa: câu}}}"""
    vi, en = load("coach.json"), load("coach_en.json")
    src, (mv, ps), res = (vi if lang == "vi" else en), names(), {}
    for slug, m in src["moves"].items():
        v = vi["moves"][slug]
        out = bool(v["down"]) and (slug in OUT_ALWAYS or not EFFORT_SECOND.match(v["down"]))
        say = {"name": (mv[slug] if lang == "vi" else m["name"]) + ".", "setup": m["setup"]}
        say.update({f"c{i}": c for i, c in enumerate(m["cues"])})
        say.update({k: m[k] for k in ("fix", "breath") if m.get(k)})
        if m["kind"] == "reps":
            for key, w, ex in (("a", m["down"], out), ("b", m["up"], not out)):
                w = low(w)
                if lang == "vi":
                    w = "đẩy lên" if w == "đẩy" and UP_PRESS.match(slug) else LONGER.get(w, w)
                    say[key] = f"{'Thở ra' if ex else 'Hít vào'}, {w}."
                else:
                    say[key] = f"Breathe {'out' if ex else 'in'}, {w}."
        res[f"m-{slug}"] = {"kind": m["kind"], "out": out, "say": say}
    for slug, p in src["poses"].items():
        say = {"name": (ps[slug] if lang == "vi" else p["name"]) + ".", "setup": p["setup"], "exit": p["exit"], "breath": p["breath"]}
        say.update({f"c{i}": c for i, c in enumerate(p["cues"])})
        res[f"y-{slug}"] = {"kind": "yoga", "out": slug in OUT_FIRST, "say": say}
    return res


NUM_VI = "một hai ba bốn năm sáu bảy tám chín mười".split()
NUM_EN = "one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty".split()


def num_vi(n):
    if n <= 10:
        return NUM_VI[n - 1]
    t, o = divmod(n, 10)
    tens = "mười" if t == 1 else NUM_VI[t - 1] + " mươi"
    return tens + ("" if not o else " " + ("lăm" if o == 5 else "mốt" if o == 1 and t > 1 else NUM_VI[o - 1]))


def common(lang="vi"):
    """Câu dùng chung: số đếm, hít vào, thở ra, lời theo tình huống."""
    vi = lang == "vi"
    say = {f"n{i}": ((num_vi(i) if vi else NUM_EN[i - 1]).capitalize() + ".") for i in range(1, 21)}
    say.update({"in": "Hít vào.", "out": "Thở ra.", "hold": "Giữ yên, thở đều.", "go": "Bắt đầu nhé.", "side": "Đổi bên."} if vi else
               {"in": "Breathe in.", "out": "Breathe out.", "hold": "Hold still and breathe.", "go": "Let's begin.", "side": "Switch sides."})
    for k, lines in load("coach.json" if vi else "coach_en.json")["lines"].items():
        for i, t in enumerate(x for x in lines if "{" not in x):
            say[f"{k}{i}"] = t
    for i, t in enumerate(json.loads(subprocess.run(["node", str(ROOT / "tools/voice/extra.js"), lang], capture_output=True, check=True).stdout)):
        say[f"x{i}"] = t
    return say


# Video bắt đầu ở nửa nhịp ngược với lời (đã so từng cặp hình 01/01/2027): nửa đầu phải đọc câu "b", nửa sau đọc câu "a"
FLIP = set("""dap-dui-may f/dap-dui-may f/day-nguc-doc-len day-vai-may-smith f/day-vai-may-smith duoi-tay-sau-qua-dau f/duoi-tay-sau-qua-dau
duoi-lung-ghe f/duoi-lung-ghe floor-press-1-tay f/floor-press-1-tay floor-press-2-qua f/floor-press-2-qua keo-cap-qua-hang f/keo-cap-qua-hang
swing-ta-don f/swing-ta-don thruster-2-qua f/thruster-2-qua nhon-bap-chan-1-chan f/nhon-bap-chan-tay-khong""".split())
# Mốc phải sửa tay: squat nhảy bản nam hạ người rồi mới bật, máy đo nhầm lúc bật là cuối nhịp hạ
BEATS_FIX = {"exercises/squat-nhay.mp4": [0.0, 0.75, 3.0]}
