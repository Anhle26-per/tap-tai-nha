"""Làm lại các bài tại nhà mà video chỉ có khung đầu đi sai động tác: vẽ thêm khung cuối (0 tín dụng)
rồi làm video có cả hai khung.

    python assets/flow_prompts/home_redo.py <kết quả.json> [<thư mục ảnh khung đầu>]
"""
import base64
import json
import sys
from pathlib import Path

SAME = (
    "Exactly the same man (same face, short black hair, plain charcoal grey t-shirt, black shorts, light grey training shoes), exactly once, alone, "
    "same camera angle, same size in the picture, same plain seamless warm cream background #f7f3ed, same equipment in the same place, "
    "whole body and equipment completely visible with very wide empty margins, realistic anatomy, two arms, two legs, photorealistic, no text, no arrows, no other people."
)

# slug: (khung cuối, chuyển động từ khung đầu tới khung cuối)
END = {
    "cau-mong": ("glute bridge top position: shoulders, back of the head and arms stay flat on the mat, feet flat, hips lifted so that shoulders, hips and knees form one straight line", "only the hips lift, head and shoulders never leave the mat"),
    "cau-mong-1-chan": ("single-leg glute bridge top position: shoulders, head and arms flat on the mat, one foot flat on the mat with that knee bent 90 degrees, the other leg straight in line with the thigh, hips lifted into one straight line", "only the hips lift, the supporting foot stays planted on the mat, the other leg stays straight, head and shoulders never leave the mat"),
    "cau-mong-om-ta": ("weighted glute bridge top position: shoulders and head flat on the mat, feet flat, both hands holding the dumbbell on the hip crease, hips lifted so that shoulders, hips and knees form one straight line", "only the hips and the dumbbell lift, head and shoulders never leave the mat"),
    "superman": ("superman position: lying on the belly, both straight arms reaching forward lifted off the mat, chest lifted off the mat, both straight legs lifted off the mat, only the belly and hips touch the mat", "arms, chest and legs lift together off the mat, the hands never push on the mat"),
    "bird-dog": ("bird dog position: one hand and the opposite knee on the mat, the other arm stretched straight forward at shoulder height, the opposite leg stretched straight back at hip height, back flat, looking at the mat", "one arm reaches straight forward and the opposite leg straight back at the same time, up to horizontal only"),
    "hit-dat-pike": ("pike push-up bottom position: hips still high like an inverted V, legs straight, elbows bent, top of the head almost touching the mat between and slightly in front of the hands", "the elbows bend and the head goes down toward the mat while the hips stay high all the time, never a plank"),
    "burpee-buoc": ("high plank on the mat: straight arms, hands under the shoulders, body in one straight line from head to heels, toes on the mat", "bends down, puts both hands on the mat, then steps the feet back one after the other into the high plank, no jumping"),
    "keo-xa-am": ("dead hang from the same bar with the same grip: arms completely straight, body hanging straight down, feet off the floor", "lowers the body slowly and evenly until the arms are completely straight, hands never leave the bar"),
    "lunge-ngang": ("side lunge bottom position seen from the front: feet very wide apart, one knee deeply bent with the hips pushed back over that foot, the other leg completely straight out to the side, chest facing the camera, hands clasped in front of the chest", "one wide step to the side, then sits back over that leg, the other leg stays straight, the chest keeps facing the camera"),
    "nhon-bap-chan-tay-khong": ("top of a calf raise: legs straight, both heels lifted high off the floor, standing on the balls of both feet, one hand resting on the top of the chair back, the chair in the same place", "only the heels lift, knees stay straight, the feet stay on the same spot of the floor, the chair does not move"),
    "rdl-1-chan": ("single-leg Romanian deadlift bottom position: standing on one leg with a slightly bent knee, torso flat and almost horizontal, the free leg stretched straight back at hip height completely off the floor, the arm hanging straight down with the dumbbell close to the standing shin", "hinges at the hips while the free leg rises straight behind, off the floor the whole time"),
    "gap-hong-tay-khong": ("hip hinge bottom position: feet flat, knees slightly bent, hips pushed far back, flat back, torso almost horizontal, arms still crossed on the chest", "pushes the hips back and hinges forward with a flat back"),
}

# slug: (khung đầu, khung cuối, chuyển động), vẽ mới cả hai khung
BOTH = {
    "da-chan-luan-phien": ("side view on a grey mat, lying flat on the back, head and hands on the mat, near leg straight and raised to 45 degrees, far leg straight and just above the mat", "the same man in the same place with the legs swapped: far leg straight and raised to 45 degrees, near leg straight and just above the mat", "flutter kick: the two straight legs pass each other in opposite directions, one goes down while the other goes up, back flat on the mat"),
    "xach-ta-di-bo": ("side view, walking to the right in mid-stride, left foot in front, right foot behind on its toes, upright torso, right arm hanging straight down holding one black hex dumbbell, left arm free", "the same man in the same place in the next stride: right foot in front, left foot behind on its toes, the same hand holding the dumbbell", "one natural walking step on the spot like on an invisible treadmill, torso upright, the dumbbell hangs still in the same hand"),
    "day-vai-voi-day": ("front view, the man is only half as tall as the picture with a lot of empty space above the head, both feet standing on the middle of one long dark red flat resistance band, both fists at shoulder height firmly gripping the two ends of the band, elbows bent", "the same man at the same size, both arms pressed completely straight overhead, both fists firmly gripping the two ends of the stretched band, hands fully visible inside the picture", "both fists press straight up overhead gripping the band all the time, the band stretches"),
    "buoc-nang-goi": ("side view, marching in place, near knee lifted to hip height with the thigh horizontal, standing on the straight far leg, the opposite arm swung forward with a bent elbow", "the same man in the same place with the legs swapped: far knee lifted to hip height with the thigh horizontal, standing on the straight near leg, arms swapped", "one calm marching step on the spot: one foot comes down as the other knee rises to hip height, no jumping"),
    "mo-hong-nam-nghieng": ("front view on a grey mat, lying on one side facing the camera, head resting on the lower arm, hips and knees bent so the thighs point toward the camera side, both knees together and stacked, both feet together", "the same man in the same position, only the top knee opened up toward the ceiling like a clam shell, the feet still touching each other, hips still", "clam shell: the top knee opens upward while both feet stay glued together, hips do not roll"),
}

GROUPS = [
    ["cau-mong", "cau-mong-1-chan", "cau-mong-om-ta", "superman", "bird-dog", "hit-dat-pike"],
    ["burpee-buoc", "keo-xa-am", "lunge-ngang", "nhon-bap-chan-tay-khong", "rdl-1-chan", "gap-hong-tay-khong"],
]


def end_images(slugs):
    lines = " ".join(f"Image {i}: same man and same scene as GM-{s}-A.jpg , now in this pose: {END[s][0]}." for i, s in enumerate(slugs, 1))
    return f"Generate exactly {len(slugs)} separate images with Nano Banana, 16:9, 1 output each, do not make any video yet. Each one is an edit of its own reference image. {lines} {SAME}"


def both_images():
    out, n = [], 0
    for a, b, _ in BOTH.values():
        out += [f"Image {n + 1}: {a}.", f"Image {n + 2}: edit of image {n + 1}, {b}."]
        n += 2
    return f"Generate exactly {n} separate images with Nano Banana, 16:9, 1 output each, do not make any video yet. Character reference: GM-gap-hong-tay-khong-A.jpg . {' '.join(out)} {SAME}"


RULES = (
    "Veo 3.1 Lite, 4 seconds, 720p, 16:9, no audio, 1 output each, START FRAME AND END FRAME. The frames are used unchanged. "
    "Slow, controlled fitness demonstration going directly from the start pose to the end pose, starting to move right away, then holding still. "
)
TAIL = (
    "Same face, same outfit, correct anatomy, weights and bands stay in the hands, equipment stays planted, whole body inside the picture, locked static camera, no zoom, no cuts, "
    "same plain warm cream background, no text, nobody else. I approve the credit cost, 5 credits per video."
)


def end_videos(slugs):
    lines = " ".join(f"Video {i}: start frame GM-{s}-A.jpg , end frame = image {i} you just generated; {END[s][1]}." for i, s in enumerate(slugs, 1))
    return f"Now generate exactly {len(slugs)} videos with {RULES}{lines} {TAIL}"


def both_videos():
    lines = " ".join(f"Video {i}: start frame = image {2 * i - 1}, end frame = image {2 * i} you just generated; {v[2]}." for i, v in enumerate(BOTH.values(), 1))
    return f"Now generate exactly {len(BOTH)} videos with {RULES}{lines} {TAIL}"


def main():
    out = {"parts": [{"n": len(g), "image": end_images(g), "video": end_videos(g)} for g in GROUPS]}
    out["parts"].append({"n": len(BOTH), "image": both_images(), "video": both_videos()})
    if len(sys.argv) > 2:
        out["files"] = {p.name: base64.b64encode(p.read_bytes()).decode() for p in sorted(Path(sys.argv[2]).glob("GM-*-A.jpg")) if p.stem[3:-2] in END}
    Path(sys.argv[1]).write_text(json.dumps(out, ensure_ascii=False), encoding="utf-8")
    print([p["n"] for p in out["parts"]], len(out.get("files", {})))


if __name__ == "__main__":
    main()
