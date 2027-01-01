"""Năm động tác khởi động (nam và nữ): vẽ ảnh mốc (0 tín dụng), rồi quay vòng lặp kín bằng Veo 3.1 Fast (12 tín dụng một video).

Khung đầu trùng khung cuối nên lặp không giật. Ảnh gốc G[MF]-goc-*.jpg là khung đầu của video có sẵn trong app.
    python assets/flow_prompts/warmup.py <thư mục ảnh gốc> <tệp ra.json>
"""
import base64
import json
import sys
from pathlib import Path

# (slug, ảnh gốc, tư thế đầu, chuyển động)
MOVES = [
    ("nghieng-co", "squat-tay-khong", "framed from the waist up and larger in the picture, standing tall facing the camera, both hands on the hips, head upright, looking straight ahead, shoulders low and relaxed",
     "the head tilts slowly toward the left shoulder, returns to upright, tilts slowly toward the right shoulder and returns to upright; shoulders, arms and torso stay completely still"),
    ("xoay-vai", "squat-tay-khong", "standing tall facing the camera, feet hip width, both straight arms stretched out to the sides exactly at shoulder height, palms down",
     "both straight arms draw smooth medium size backward circles from the shoulders, two full even circles; torso, head and legs stay still"),
    ("xoay-hong", "squat-tay-khong", "standing facing the camera, feet shoulder width, both hands on the hips, knees soft, body upright",
     "the hips draw one large slow smooth horizontal circle, to the left, forward, to the right, back and to the centre; both feet stay planted, hands stay on the hips, head stays almost still"),
    ("xoay-co-tay-co-chan", "squat-tay-khong", "standing facing the camera, both hands clasped together with interlaced fingers in front of the chest, elbows bent and relaxed, weight on one leg, the other foot slightly to the side resting on its toes with the heel lifted",
     "the clasped hands roll in small circles at the wrists while the lifted heel rolls in small circles around the planted toes, two even circles; the torso and the standing leg stay still, the toes never leave the floor"),
    ("hit-dat-xuong-ba-vai", "plank-cham-vai", "high plank on a dark grey mat seen from the side, both hands on the mat directly under the shoulders, both arms completely straight, body in one straight line from head to heels, upper back slightly rounded upward because the shoulders push the floor away",
     "with both elbows locked completely straight the whole time, the chest sinks only a few centimetres between the shoulder blades and then pushes back up, twice; hips, legs, hands and head do not move, the elbows never bend"),
]
# Ảnh chống tay của nam trong app là hình nhân, nên bản nam vẽ từ ảnh đứng
SRC = lambda g, src: "squat-tay-khong" if g == "M" else src
WHO = {"M": "man", "F": "woman"}
KEEP = "same outfit, correct anatomy, two arms, two legs, whole figure stays inside the picture, locked static camera, no zoom, no cuts, same plain warm cream background, no text, nobody else."


def img_prompt(g):
    lines = " ".join(f"Image {i}: edit G{g}-goc-{SRC(g, src)}.jpg, new pose: {pose}." for i, (_, src, pose, _) in enumerate(MOVES, 1))
    return (f"Generate exactly {len(MOVES)} images with Nano Banana, 16:9, one output each, each one an edit of the attached picture named in its line. {lines} "
            f"Keep the same {WHO[g]}, face, outfit and rendering style. Realistic anatomy, two arms, two legs, exactly one person, plain seamless warm cream background, no red highlight, no arrows, no text. Images only, no video.")


def vid_prompt(g, only=None):
    rows = [(i, m) for i, m in enumerate(MOVES, 1) if only is None or m[0] in only]
    lines = " ".join(f"Video {n}: start and end frame = image {i}; {m[3]}." for n, (i, m) in enumerate(rows, 1))
    return (f"Now generate exactly {len(rows)} videos with Veo 3.1 Fast, 4 seconds, 720p, 16:9, no audio, 1 output each. The start frame and the end frame are the SAME image, one of the {len(MOVES)} images you just generated, so each video loops. "
            f"Slow, smooth, even movement that fills the whole 4 seconds. {lines} Same {WHO[g]}, {KEEP}")


if __name__ == "__main__":
    src, out = Path(sys.argv[1]), Path(sys.argv[2])
    files = {f"G{g}-goc-{s}.jpg": base64.b64encode((src / f"G{g}-goc-{s}.jpg").read_bytes()).decode() for g in WHO for s in sorted({SRC(g, m[1]) for m in MOVES})}
    out.write_text(json.dumps({"files": files, "img": {g: img_prompt(g) for g in WHO}, "vid": {g: vid_prompt(g) for g in WHO}}, ensure_ascii=False), encoding="utf-8")
    print(len(files), "ảnh,", out.stat().st_size // 1024, "KB")
