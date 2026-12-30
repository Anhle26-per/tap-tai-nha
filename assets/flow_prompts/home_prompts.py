"""Câu lệnh Google Flow cho 38 bài tại nhà: vẽ khung đầu (0 tín dụng) rồi làm video từ chính khung đó.

    python assets/flow_prompts/home_prompts.py <kết quả.json> [số bài mỗi lượt]
"""
import json
import sys
from pathlib import Path

DB = "one black hex dumbbell"
BAND = "one long dark red flat resistance band"
BAR = "a black free-standing pull-up bar frame with two posts, fully visible"

# slug: (khung đầu, chuyển động)
HOME38 = {
    "lunge-lui": ("side view, standing tall, feet together, hands on the hips", "steps one foot backwards and lowers until both knees are bent 90 degrees, the back knee just above the floor, torso upright, then pushes back up to standing"),
    "cau-mong": ("side view on a grey mat, lying on the back, knees bent, feet flat near the hips, arms along the body, hips on the mat", "lifts the hips until shoulders, hips and knees make a straight line, holds, lowers slowly"),
    "cau-mong-1-chan": ("side view on a grey mat, lying on the back, near foot flat with the knee bent, the other leg straight in line with the thigh, hips on the mat", "lifts the hips with one foot on the mat, the other leg staying straight, holds, lowers slowly"),
    "da-chan-sau": ("side view on a grey mat, on hands and knees, back flat", "lifts one leg behind with the knee bent 90 degrees, sole toward the ceiling, until the thigh is horizontal, then returns"),
    "nang-chan-nam-nghieng": ("front view on a grey mat, lying on one side, legs straight and stacked, head resting on the lower arm, the top hand on the mat in front of the chest", "raises the straight top leg to about 45 degrees and lowers it slowly"),
    "mo-hong-nam-nghieng": ("front view on a grey mat, lying on one side, knees bent about 45 degrees and stacked, feet together, head resting on the lower arm", "opens the top knee like a clam shell while the feet stay together and the hips stay still, then closes it"),
    "superman": ("side view on a grey mat, lying face down, arms extended straight forward, legs straight, everything resting on the mat", "lifts the arms, chest and legs off the mat at the same time, holds, lowers gently"),
    "bird-dog": ("side view on a grey mat, on hands and knees, back flat", "extends one arm forward and the opposite leg backward until both are horizontal, holds, returns to hands and knees"),
    "buoc-chan-sang-ngang": ("front view, standing tall, feet together, arms at the sides", "steps one foot out to the side while both arms swing out and up overhead, then steps back together with the arms down, no jumping"),
    "burpee-buoc": ("side view on a grey mat, standing tall with empty space behind", "bends down, places both hands on the mat, then walks the feet back one after the other into a high plank"),
    "dap-xe-tren-khong": ("side view on a grey mat, lying on the back, fingertips behind the ears, shoulders slightly lifted, both knees bent above the hips", "bicycle crunch: brings one elbow toward the opposite knee while the other leg extends, then switches sides with slow control"),
    "da-chan-luan-phien": ("side view on a grey mat, lying on the back, hands under the hips, both straight legs a little above the mat", "flutter kicks: the straight legs move up and down alternately in a small steady rhythm, lower back on the mat"),
    "sumo-squat-om-ta": (f"front view, standing in a very wide stance, toes turned out, both straight arms holding {DB} vertically between the legs", "lowers into a deep sumo squat with the chest up, knees over the toes, the dumbbell hanging between the legs, then stands up"),
    "lunge-lui-om-ta": (f"side view, standing tall, both hands holding {DB} vertically against the chest", "steps one foot backwards and lowers until both knees are bent 90 degrees, the dumbbell staying at the chest, then pushes back up to standing"),
    "buoc-len-ghe-om-ta": (f"side view, standing in front of a low sturdy black step box, one whole foot on the box, both hands holding {DB} against the chest", "pushes through the foot on the box to stand tall on top of it, then lowers back down slowly"),
    "rdl-1-chan": (f"side view, standing tall on one leg, the other foot just behind, one arm hanging and holding {DB}", "hinges at the hips with a flat back while the free leg extends straight behind until torso and leg are nearly horizontal, the dumbbell going down toward the shin, then stands up"),
    "cau-mong-om-ta": (f"side view on a grey mat, lying on the back, knees bent, feet flat, {DB} lying across the hip crease held by both hands, hips on the mat", "lifts the hips until shoulders, hips and knees make a straight line, both hands holding the dumbbell on the hips, holds, lowers slowly"),
    "xach-ta-di-bo": (f"front three-quarter view, standing tall with one arm hanging and holding {DB}, the other arm free, shoulders level", "walks slowly on the spot with short steady steps, torso perfectly upright, shoulders level, the dumbbell hanging still"),
    "cheo-ta-cui-nguoi-2-qua": ("side view, hips hinged about 45 degrees, flat back, soft knees, both arms hanging straight down, one black hex dumbbell in each hand", "rows both dumbbells up beside the lower ribs, elbows behind the back, holds, lowers with control"),
    "keo-day-ngoi": (f"side view on a grey mat, sitting upright with straight legs, {BAND} looped around the soles of the feet, arms extended forward holding both ends of the band", "pulls the band to the waist, elbows close to the body going behind the back, chest up, then extends the arms slowly"),
    "tach-day-truoc-nguc": (f"front view, standing tall, both arms extended straight forward at shoulder height, hands shoulder-width apart holding {BAND} between them", "pulls the band apart by opening the straight arms out to the sides until the band touches the chest, then returns slowly"),
    "di-ngang-voi-day": ("front view, half squat, feet hip-width, a short dark red loop band around both legs just above the knees, hands together in front of the chest", "takes one wide step to the side and brings the other foot after it, staying low, the band always tight, then steps back"),
    "treo-xa-co-vai": (f"rear view, hanging from {BAR}, straight arms, overhand grip, shoulders relaxed near the ears, feet off the floor", "keeps the elbows straight and pulls only the shoulder blades down so the body rises a few centimetres, holds, relaxes"),
    "keo-xa-am": (f"side view, at the top of a pull-up on {BAR}, chin above the bar, elbows bent, feet off the floor", "lowers the body very slowly until the arms are completely straight"),
    "hit-xa": (f"rear view, hanging from {BAR}, straight arms, overhand grip slightly wider than the shoulders, feet off the floor", "pulls the body up until the chin passes the bar, elbows down, no swinging, then lowers slowly to straight arms"),
    "nang-goi-treo-xa": (f"side view, hanging from {BAR}, straight arms, legs hanging straight down", "lifts both bent knees together to hip height without swinging, then lowers slowly"),
    "hit-dat-pike": ("side view on a grey mat, pike position like an inverted V, hands and toes on the mat, hips high, arms and legs straight, head between the arms", "bends the elbows and lowers the top of the head toward the mat in front of the hands, then presses back up, hips staying high"),
    "gap-hong-tay-khong": ("side view, standing tall, arms crossed on the chest, knees soft", "pushes the hips back and hinges forward with a flat back until the torso is almost horizontal, then stands up squeezing the glutes"),
    "lunge-cheo-sau": ("front view, standing tall, feet hip-width, hands on the hips", "curtsy lunge: steps one foot diagonally behind the other leg and lowers with both knees bent, hips facing forward, then returns to standing"),
    "lunge-ngang": ("front view, standing tall, feet together, hands clasped in front of the chest", "takes a wide step to one side, pushes the hips back and bends that knee while the other leg stays straight, then pushes back to standing"),
    "buoc-nang-goi": ("side view, standing tall, arms bent at the elbows", "marches on the spot lifting each knee alternately to hip height with the opposite arm swinging, soft landing, no jumping"),
    "cuon-tay-voi-day": (f"front three-quarter view, both feet standing on the middle of {BAND}, arms straight at the sides, one end of the band in each hand, palms forward", "curls both hands up to the shoulders with the elbows fixed beside the ribs, the band stretching, then lowers slowly"),
    "duoi-tay-sau-voi-day": (f"side view, standing with one end of {BAND} under the back foot, the band running up behind the back, both hands holding the other end behind the head, elbows pointing up", "extends the forearms straight up overhead with the upper arms still, then lowers the hands behind the head slowly"),
    "nang-vai-ngang-voi-day": (f"front view, both feet standing on the middle of {BAND}, arms at the sides, one end of the band in each hand", "raises both arms out to the sides up to shoulder height with soft elbows, the band stretching, then lowers slowly"),
    "day-vai-voi-day": (f"front view, both feet standing on the middle of {BAND}, hands at shoulder height holding the two ends, elbows bent", "presses both hands straight overhead until the arms are straight, the band stretching, then lowers to shoulder height"),
    "da-chan-sau-voi-day": (f"side view on a grey mat, on hands and knees, {BAND} looped around the sole of one foot, both ends held under the hands", "pushes the leg with the band straight back until it is horizontal, then brings the knee back slowly"),
    "day-nguc-tren-ghe-2-qua": ("side view, lying on a flat black bench, feet flat on the floor, one black hex dumbbell in each hand pressed up with straight arms above the chest", "lowers both dumbbells beside the chest with the elbows at about 45 degrees, then presses them up again"),
    "nhon-bap-chan-tay-khong": ("side view, standing tall behind a simple black chair, one hand lightly resting on the top of the chair back for balance, feet flat hip-width", "rises high on the toes, holds, lowers the heels slowly"),
}
REF = "GM-squat-tay-khong-A.jpg"


def image_batch(slugs):
    lines = " ".join(f"Image {i}: {HOME38[s][0]}." for i, s in enumerate(slugs, 1))
    return (
        f"Generate exactly {len(slugs)} separate images with Nano Banana, 16:9, 1 output each, do not make any video yet. "
        f"Character reference: {REF} . Every image shows exactly the same man (same face, short black hair, plain charcoal grey t-shirt, black shorts, light grey training shoes) exactly once, alone, whole body and equipment completely visible with very wide empty margins on all sides, "
        f"plain seamless warm cream studio background #f7f3ed, soft light, soft floor shadow, photorealistic fitness instruction photo. {lines} "
        f"Correct safe exercise form, realistic anatomy, two arms, two legs, five fingers per hand, no text, no arrows, no logo, no other people, no other objects."
    )


def video_batch(slugs):
    lines = " ".join(f"Video {i} (from image {i}): {HOME38[s][1]}." for i, s in enumerate(slugs, 1))
    return (
        f"Now generate exactly {len(slugs)} videos, one for each of the {len(slugs)} images you just generated, in the same order, with Veo 3.1 Lite, 4 seconds, 720p, 16:9, no audio, 1 output each, START FRAME ONLY. "
        f"The start frame is that image, used unchanged. Each video is a slow, controlled fitness demonstration of one repetition with correct form, starting to move right away: {lines} "
        f"Mats, benches, bars and equipment stay planted, weights and bands stay in the hands, the band is one continuous piece. Same face, same outfit, same body, correct anatomy with five fingers, the whole body stays inside the picture, "
        f"locked static camera, no zoom, no cuts, same plain warm cream background, no text, no arrows, nobody else. I approve the credit cost, 5 credits per video."
    )


def main():
    n = int(sys.argv[2]) if len(sys.argv) > 2 else 8
    slugs = list(HOME38)
    parts = [slugs[i:i + n] for i in range(0, len(slugs), n)]
    out = [{"slugs": p, "image": image_batch(p), "video": video_batch(p)} for p in parts]
    Path(sys.argv[1]).write_text(json.dumps(out, ensure_ascii=False), encoding="utf-8")
    print(len(slugs), "bài,", len(out), "lượt")


if __name__ == "__main__":
    main()
