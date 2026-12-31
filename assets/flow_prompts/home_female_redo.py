"""Bản nữ tại nhà: 8 động tác phải làm lại vì AI diễn sai kỹ thuật ở lượt đầu.

Vẽ lại ảnh mốc cho rõ dáng (0 tín dụng), rồi quay từ tư thế khó hạ về tư thế dễ, lúc nén mới đảo lại
(khóa `GF-` trong FROM_END của ingest_video.py). q1, q2 là khung đầu, khung cuối của video lượt đầu.

    python assets/flow_prompts/home_female_redo.py <thư mục khung q1, q2> <tệp ra.json>
"""
import base64
import json
import sys
from pathlib import Path

IMG = [
    ("dead-bug-q1", "dead bug end position: the arm nearest the camera stays vertical, the other arm reaches straight back overhead just above the floor; the knee nearest the camera stays bent at 90 degrees above the hip, the other leg is fully straight and hovers low above the mat; lower back flat on the mat"),
    ("keo-xa-am-q1", "dead hang: both arms completely straight, head clearly below the bar, body vertical and relaxed, feet hanging just above the floor, same rack in the same place"),
    ("nang-vai-ngang-1-tay-q1", "single-arm lateral raise at the top: the arm with the dumbbell is lifted straight out to the side, almost straight elbow, hand and dumbbell exactly at shoulder height, palm facing down; the other hand still on the chair"),
    ("nhon-bap-chan-1-chan-q1", "standing on one leg on the step, the working foot flat with the heel low, the other foot tucked behind the calf and not touching the step, same dumbbell, same hand on the rail"),
    ("nhon-bap-chan-1-chan-q1", "single-leg calf raise at the top: the working heel lifted very high, she balances on the ball of that foot, working knee straight, the other foot tucked behind the calf and not touching the step, same dumbbell, same hand on the rail"),
    ("nhon-bap-chan-tay-khong-q1", "calf raise at the top: both heels lifted very high off the floor, she stands tall on the balls of both feet, knees straight, body upright, one hand on the chair"),
    ("superman-q1", "lying completely flat and relaxed face down: chest, forehead, both straight arms, both legs and the feet all resting on the mat"),
]
# (khung đầu, khung cuối, chuyển động); số là thứ tự ảnh vừa vẽ
VID = [
    ("mo-hong-nam-nghieng-q2", "mo-hong-nam-nghieng-q1", "she only lowers the top knee until it rests on the other knee, both knees stay bent and the feet stay together the whole time"),
    (1, "dead-bug-q1", "the raised-back arm returns to vertical while the straight leg bends back to 90 degrees, the other arm and the other leg do not move"),
    ("hollow-hold-q2", "hollow-hold-q2", "she holds this hollow body position completely still, only gentle breathing"),
    (2, "keo-xa-am-q1", "she pulls straight up until the chin is above the bar, legs stay still and vertical, no swinging"),
    ("nang-vai-ngang-1-tay-q1", 3, "lifts the almost straight arm out to the side to shoulder height, no elbow curl"),
    (5, 4, "only the working heel lowers slowly to the step, knee stays straight, the free foot stays tucked behind the calf"),
    (6, "nhon-bap-chan-tay-khong-q1", "only both heels lower slowly to the floor, knees stay straight, nothing else moves"),
    ("superman-q2", 7, "she lowers arms, chest and legs together down to the mat and relaxes, the hands never push"),
]
# Lượt sau: 3 động tác biên độ nhỏ vẫn bị chèn cú đá chân. Khung đầu trùng khung cuối, hai nhịp, Veo 3.1 Fast thì đạt.
# Mở hông thì dùng lại đoạn cuối của video lượt đầu (CUT trong ingest_video.py).
LOOP2 = [
    (6, "she lowers both heels to the floor and rises back up onto the balls of both feet, twice; toes stay planted, knees stay straight, feet are never lifted"),
    (5, "she lowers the working heel and rises back up onto the ball of the foot, twice; the working foot stays planted, the free foot stays tucked behind the calf"),
    (7, "she lifts arms, chest and feet slightly off the mat together, then lowers them, twice; hands never press on the mat, hips stay on the mat"),
]
KEEP = "Same woman, same outfit, correct anatomy, equipment stays planted, whole body inside the picture, locked static camera, no zoom, no cuts, same plain warm cream background, no text, nobody else."


def chip(x):
    return f"image {x}" if isinstance(x, int) else f"GF-{x}.jpg"


def img_prompt():
    lines = " ".join(f"Image {i}: edit GF-{f}.jpg, new pose: {t}." for i, (f, t) in enumerate(IMG, 1))
    return (f"Generate exactly {len(IMG)} images with Nano Banana, 16:9, one output each, each one an edit of the attached picture named in its line. {lines} "
            "Keep the same woman, outfit, camera angle, scale, place in the picture and equipment; change only the pose. Realistic anatomy, two arms, two legs, plain seamless warm cream background, no text. Images only, no video.")


def vid_prompt(rows):
    lines = " ".join(f"Video {i}: start frame = {chip(a)}, end frame = {chip(b)}; {t}." for i, (a, b, t) in enumerate(rows, 1))
    return (f"Now generate exactly {len(rows)} videos with Veo 3.1 Lite, 4 seconds, 720p, 16:9, no audio, 1 output each, START FRAME AND END FRAME, using the images you just generated and the attached images, unchanged. "
            f"Slow, controlled movement going directly from the start pose to the end pose, no extra movement, no extra repetition. {lines} {KEEP} I approve the credit cost, 5 credits per video.")


def loop_prompt():
    lines = " ".join(f"Video {i}: start and end frame = image {n}; {t}." for i, (n, t) in enumerate(LOOP2, 1))
    return (f"Now generate exactly {len(LOOP2)} videos with Veo 3.1 Fast, 4 seconds, 720p, 16:9, no audio, 1 output each. The start frame and the end frame are the SAME image, so it loops. "
            f"Each video shows two slow, small, even repetitions that fill the whole 4 seconds. {lines} {KEEP}")


if __name__ == "__main__":
    src, out = Path(sys.argv[1]), Path(sys.argv[2])
    names = sorted({f for f, _ in IMG} | {x for a, b, _ in VID for x in (a, b) if isinstance(x, str)})
    files = {f"GF-{n}.jpg": base64.b64encode((src / f"GF-{n}.jpg").read_bytes()).decode() for n in names}
    out.write_text(json.dumps({"files": files, "img": img_prompt(), "n_img": len(IMG), "vids": [vid_prompt(VID[:4]), vid_prompt(VID[4:]), loop_prompt()]}, ensure_ascii=False), encoding="utf-8")
    print(len(files), "ảnh,", out.stat().st_size // 1024, "KB")
