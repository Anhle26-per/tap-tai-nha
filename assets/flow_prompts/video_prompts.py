"""Câu lệnh tạo video chuyển động (Google Flow, Veo 3.1 Lite, 4 giây, 720p, không tiếng).

- Yoga: khung đầu là ảnh tư thế hoàn chỉnh (`YM-<slug>.jpg`, `YF-<slug>.jpg`), người tập giữ
  rồi ra khỏi tư thế. App phát ngược rồi phát xuôi, nên người xem thấy vào thế, giữ, ra thế.
- Gym: khung đầu và khung cuối là hai tư thế (`GM-<slug>-A.jpg`, `GM-<slug>-B.jpg`).

Tác nhân của Flow không tìm ảnh theo tên tệp: mỗi chỗ `@tên-ảnh` phải gắn ảnh thật trong ô chat.

    python assets/flow_prompts/video_prompts.py yoga <số bài mỗi lượt>
    python assets/flow_prompts/video_prompts.py gym <số bài mỗi lượt>
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from make_prompts import GYM  # noqa: E402

# slug: cách ra khỏi tư thế
YOGA_EXIT = {
    "tu-the-nui": "stays standing tall, breathes in and sweeps both arms out to the sides and up overhead",
    "vuon-tay-len": "lowers both arms out to the sides and down, standing tall",
    "gap-nguoi": "bends the knees slightly and rolls up slowly to stand tall",
    "nang-nua-lung": "folds down over the legs, back rounding softly, head hanging",
    "plank-cao": "lowers both knees to the mat, hands stay in place",
    "chaturanga": "lowers the whole body slowly to lie face down on the mat",
    "ran-ho-mang": "lowers the chest and head slowly to lie face down on the mat",
    "cho-ngua-mat": "lowers the hips and chest to the mat, toes flat, and lies face down",
    "cho-up-mat": "bends the knees and lowers them to the mat into an all-fours position",
    "em-be": "walks the hands back and rolls up to sit upright on the heels",
    "meo-bo": "rounds the back high toward the ceiling with the head down, then arches the back with the chest open and head up; hands and knees never leave the mat",
    "lunge-thap": "lowers the arms, puts both hands on the mat beside the front foot",
    "chien-binh-1": "straightens the front knee and lowers both arms, feet stay in place",
    "chien-binh-2": "straightens the front knee and lowers both arms, feet stay in place",
    "chien-binh-3": "lowers the lifted leg to the floor and stands up tall",
    "tam-giac": "lifts the torso up to vertical with both arms open wide, legs stay straight",
    "goc-nghieng": "lifts the torso up to vertical with both arms open wide, front knee still bent",
    "tu-the-ghe": "straightens the legs to stand tall and lowers the arms",
    "ghe-xoay": "untwists to face forward and stands up tall",
    "cai-cay": "lowers the bent leg to the floor and stands on both feet",
    "dai-bang": "unwinds the arms and the leg and stands tall on both feet",
    "nu-than": "straightens both legs and lowers the arms, feet stay wide",
    "gap-chan-rong": "keeps the legs wide and straight, places the hands on the hips and lifts the torso with a flat back until horizontal",
    "plank-nghieng-yoga": "lowers the top arm and turns down into a high plank on both hands",
    "chau-chau": "lowers the chest, arms and legs to the mat and lies face down",
    "canh-cung": "lowers the chest and thighs, releases the feet and lies face down on the mat",
    "lac-da": "brings the hands to the lower back and lifts the torso up to kneel upright",
    "con-thuyen": "lowers both feet to the mat with bent knees and sits still, hips always on the mat",
    "bo-cau": "lifts the torso upright over the hips, hands on the mat, legs stay in place",
    "con-buom": "gently moves both knees up and down like butterfly wings, spine tall",
    "ngoi-gap-truoc": "rolls up slowly to sit upright, legs straight on the mat",
    "ngoi-gap-mot-chan": "rolls up slowly to sit upright, legs stay in place",
    "ngoi-van-minh": "untwists slowly to face forward, legs stay in place",
    "mat-bo": "releases the arms and lowers the hands to the knees, spine tall",
    "cay-cau-yoga": "lowers the hips slowly to the mat, knees stay bent",
    "dung-tren-vai": "bends the knees and rolls the back slowly down to lie on the mat",
    "nam-van-minh": "brings the knees back to the centre above the hips, shoulders on the mat",
    "em-be-vui-ve": "rocks gently from side to side, holding the feet",
    "nam-keo-chan": "bends the lifted knee and lowers the foot to the mat",
    "gac-chan-tuong": "opens both straight legs slowly into a wide V along the wall",
    "ngoi-tho": "breathes slowly and deeply, chest and belly rising and falling, stays seated",
    "thu-gian": "breathes slowly and deeply, belly rising and falling, lying completely relaxed",
    "ban-nguyet": "lowers the lifted leg and the arm and stands up tall",
    "lunge-cao-xoay": "untwists to face forward and lifts the torso upright, legs stay in place",
    "chien-binh-khiem-nhuong": "lifts the torso upright over the bent front leg, hands still clasped behind the back",
    "vong-hoa": "opens the hands, places both palms on the mat in front and stays in the low squat; the whole head stays inside the picture",
    "ca-heo": "lowers both knees to the mat, forearms stay on the mat",
    "than-lan": "lifts the chest and places both hands on the mat with straight arms",
    "xoac-nua": "bends the front knee and lifts the torso upright",
    "canh-cong": "releases the back foot down to the mat and lifts the torso upright",
    "ngoi-goc-rong": "walks the hands back and sits upright, legs stay wide",
    "con-ca": "lowers the chest and head and lies flat on the back",
    "con-qua": "lowers both feet to the mat into a low squat",
    "vu-cong": "lowers the lifted leg to the floor and stands tall on both feet",
    "tam-giac-xoay": "untwists and lifts the torso up to vertical, legs stay straight",
    "dung-nam-ngon-chan": "bends the lifted knee, releases the foot and stands on both feet",
    "plank-nghieng-nang-chan": "lowers the top leg onto the bottom leg and lowers the top arm to the hip",
    "thuyen-mo-chan": "bends the knees, lowers both feet to the mat and sits upright",
    "xoac-doc": "puts both hands on the mat, bends the front knee and lifts the hips slightly",
    "hoa-sen": "uncrosses the legs into a simple cross-legged seat, spine tall",
    "banh-xe": "bends the elbows and knees and lowers the back down to lie on the mat",
    "cai-cay-nam": "bends both knees toward the forehead and rolls the back slowly down to the mat with bent knees; feet always stay inside the picture",
    "trong-chuoi-dau": "bends the knees and lowers the feet to the mat with control",
    "dung-cang-tay": "lowers the legs one after the other to the mat into dolphin pose",
    "trong-chuoi-tay": "keeps both palms on the mat and lowers one straight leg after the other to the mat, ending in a standing forward fold",
    "qua-nghieng": "lowers both feet to the mat beside the body into a low squat",
    "dom-dom": "bends the knees and lowers the hips to a low squat, feet on the mat",
    "tam-goc": "keeps both palms pressed on the mat the whole time, lowers the hips onto the mat and sits, legs still to the side",
    "con-cong": "lowers the feet to the mat and rests on both knees",
    "vua-vu-cong": "lowers the lifted leg to the floor and stands tall on both feet",
    "vua-bo-cau": "releases the foot and lifts the torso upright, hands on the mat",
    "la-ban": "bends the lifted knee, lowers the leg and stands on both feet",
}

HOME = {
    "hit-dat-tua-ban": "pushes up on the bench edge: lowers the chest to the bench, body straight",
    "hit-dat-chong-goi": "knee push-up: lowers the chest close to the mat, straight line from knees to head",
    "squat-tay-khong": "bodyweight squat: hips go back and down until the thighs are parallel to the floor, heels flat",
}

GYM_NAME = {
    "day-nguc-ta-don": "barbell bench press",
    "day-nguc-doc-len": "incline dumbbell press",
    "day-nguc-may": "machine chest press",
    "ep-nguc-may": "pec deck fly",
    "ep-nguc-cap": "high cable chest fly",
    "day-vai-may": "machine shoulder press",
    "day-vai-ta-don": "standing barbell overhead press",
    "day-vai-ngoi": "seated dumbbell shoulder press",
    "nang-vai-ngang-cap": "one-arm cable lateral raise",
    "keo-xa-may": "wide-grip lat pulldown",
    "keo-xa-may-hep": "close-grip lat pulldown",
    "hit-xa-tro-luc": "assisted pull-up, the knee platform rising with the body",
    "keo-cap-ngoi": "seated cable row",
    "cheo-cap-1-tay": "one-arm standing cable row",
    "cheo-ta-tua-ghe": "chest-supported dumbbell row",
    "keo-cap-thang-tay": "straight-arm cable pulldown",
    "keo-cap-mat": "cable face pull",
    "bay-vai-sau-may": "reverse pec deck fly",
    "cuon-tay-cap": "cable biceps curl",
    "cuon-tay-ghe-doc": "incline dumbbell curl",
    "day-cap-tay-sau": "cable triceps pushdown",
    "duoi-cap-qua-dau": "overhead cable triceps extension",
    "squat-ta-don": "barbell back squat",
    "squat-smith": "Smith machine squat, the bar sliding vertically on its rails",
    "dap-dui-may": "leg press, the platform sliding on its rails",
    "da-dui-truoc-may": "leg extension",
    "deadlift-ta-don": "barbell deadlift",
    "keo-cap-qua-hang": "cable pull-through",
    "cuon-dui-sau-may": "leg curl",
    "duoi-lung-ghe": "back extension",
    "lunge-di-bo": "dumbbell lunge step",
    "split-squat-smith": "Smith machine split squat",
    "hip-thrust-smith": "Smith machine hip thrust",
    "da-mong-cap": "cable glute kickback",
    "dang-hong-may": "seated hip abduction, knees pushing apart",
    "dang-hong-cap": "cable hip abduction",
    "nhon-bap-chan-may": "standing machine calf raise, only the ankles move",
    "nhon-dap-dui": "calf press on the leg press, only the ankles move",
    "gap-bung-cap": "kneeling cable crunch",
    "nang-goi-ghe-treo": "captain's chair knee raise",
    "pallof": "the two hands stay clasped on the same handle in the center of the chest in every frame and move straight forward as the elbows straighten, then back; the arms never open to the sides",
    "chat-cui-cap": "high-to-low cable wood chop",
    "cheo-thuyen-may": "rowing machine stroke, the seat sliding on the rail",
    "rdl-hai-ta-don": "dumbbell Romanian deadlift",
    "squat-truoc-ta-don": "barbell front squat",
    "cuon-bua-day-cap": "rope cable hammer curl",
    "nam-duoi-tay-sau-ta-don": "lying barbell triceps extension, upper arms still",
    "nang-vai-ngang-ngoi": "seated dumbbell lateral raise",
    "nhon-bap-chan-smith": "Smith machine calf raise on a step, only the ankles move",
    "chat-cui-cap-tu-duoi": "low-to-high cable wood chop",
    "keo-nguoi-ngang-smith": "inverted row under the bar, body straight",
    "keo-xa-may-tay-ngua": "underhand lat pulldown",
    "ep-nguc-cap-tu-duoi": "low-to-high cable chest fly",
    "day-vai-may-smith": "seated Smith machine shoulder press",
    "lan-bung-thanh-don": "barbell ab rollout on the knees",
}

CYCLIC = {
    "buoc-nang-goi": "keeps marching on the spot, knees lifting to hip height one after the other, arms swinging naturally",
    "da-chan-luan-phien": "keeps doing small flutter kicks, straight legs moving in opposite directions, back flat on the mat",
    "xach-ta-di-bo": "keeps walking on the spot at a natural pace, the dumbbell hanging still in the same hand",
    "di-bo-doc": "keeps walking uphill at a natural pace, the treadmill belt moving, alternating legs and arms",
    "dap-xe-may": "keeps pedalling smoothly in full circles, feet staying on the pedals",
    "may-elip": "keeps striding smoothly on the elliptical, feet staying on the pedals, arms moving with the handles",
}

COMMON = (
    "Same face, same outfit, same body, correct anatomy with five fingers, "
    "locked static camera, no zoom, no cuts, same plain warm cream background, no text, no arrows, nobody else."
)


def yoga_batch(slugs, g):
    who = "man" if g == "M" else "woman"
    lines = " ".join(f"Video {i}: start frame = @Y{g}-{s}.jpg Motion: {YOGA_EXIT[s]}." for i, s in enumerate(slugs, 1))
    return (
        f"Generate exactly {len(slugs)} videos, one per image listed, with Veo 3.1 Lite, 4 seconds, 720p, 16:9, no audio, 1 output each, START FRAME ONLY. "
        f"The start frame is the attached image, used unchanged; never substitute another image. "
        f"In every video the same {who} first holds the pose steady with natural breathing for about one second, then moves slowly and with full control as described: {lines} "
        f"The mat stays in place. {COMMON} I approve the credit cost, 5 credits per video."
    )


def gym_batch(items):
    lines = []
    for g, s in items:
        if s in CYCLIC:
            t = CYCLIC[s]
        elif s in HOME:
            t = HOME[s]
        else:
            t = GYM_NAME[s]
        # Đi bộ, đạp xe, elip: khung đầu trùng khung cuối để lặp liền mạch, không phát ngược
        end = "A" if s in CYCLIC else "B"
        lines.append(f"Video {len(lines) + 1}: start frame = @G{g}-{s}-A.jpg end frame = @G{g}-{s}-{end}.jpg Motion: {t}.")
    return (
        f"Generate exactly {len(items)} videos, one per pair listed, with Veo 3.1 Lite, 4 seconds, 720p, 16:9, no audio, 1 output each, using START FRAME + END FRAME. "
        f"The frames are the attached images, used unchanged; never substitute another image. "
        f"Each video is a slow, controlled fitness demonstration of one repetition by the same person with correct form (when start and end are the same file, show exactly one full continuous cycle that returns to the same position): {' '.join(lines)} "
        f"Machines, benches and feet stay planted, only the parts of the machine that should move do move, weights stay in the hands, cables stay straight and attached. {COMMON} I approve the credit cost, 5 credits per video."
    )


def batches(ny=8, ng=8):
    slugs = list(YOGA_EXIT)
    out = [yoga_batch(slugs[i:i + ny], g) for g in "MF" for i in range(0, len(slugs), ny)]
    items = [("M", s) for s in list(HOME) + list(GYM)] + [("F", s) for s in GYM]
    return out, [gym_batch(items[i:i + ng]) for i in range(0, len(items), ng)]


def main():
    if sys.argv[1] == "json":
        y, g = batches()
        Path(sys.argv[2]).write_text(json.dumps({"y": y, "g": g}, ensure_ascii=False), encoding="utf-8")
        print(len(y), len(g))
        return
    kind, n = sys.argv[1], int(sys.argv[2])
    if kind == "yoga":
        slugs = list(YOGA_EXIT)
        for g in "MF":
            for i in range(0, len(slugs), n):
                print(yoga_batch(slugs[i:i + n], g), end="\n\n")
    else:
        items = [("M", s) for s in list(HOME) + list(GYM)] + [("F", s) for s in GYM]
        for i in range(0, len(items), n):
            print(gym_batch(items[i:i + n]), end="\n\n")


if __name__ == "__main__":
    main()
