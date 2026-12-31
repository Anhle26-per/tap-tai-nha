"""Bản nữ cho động tác tại nhà, circuit và giãn cơ (Google Flow).

Mỗi động tác: đưa khung đầu và khung cuối của video nam (`GM-<slug>-p1.jpg`, `-p2.jpg`), Flow vẽ lại
thành người mẫu nữ (0 tín dụng), rồi làm video khóa cả hai khung (Veo 3.1 Lite, 4 giây, 5 tín dụng).
Động tác lặp đều (LOOP) chỉ cần một khung: khung đầu trùng khung cuối.

    python assets/flow_prompts/home_female.py <thư mục khung nam> <thư mục ra> [<số động tác mỗi lượt>]

Ra các tệp fNN.json: {"slugs", "img", "vid", "n_img", "n_vid", "files"}.
"""
import base64
import json
import sys
from pathlib import Path

REF = "GF-rdl-hai-ta-don-A.jpg"  # ảnh mẫu không có máy tập, nếu không Flow chép luôn cái máy
STAND = "same camera angle and same place as the second frame, "

# slug: (chuyển động, sửa khung đầu, sửa khung cuối); "" = giữ đúng dáng của khung nam
MOVE = {
    "bay-vai-sau-1-tay": ("the arm with the dumbbell rises out to the side to shoulder height, back stays flat", "", ""),
    "bay-vai-sau-2-qua": ("both arms rise out to the sides like wings, torso stays hinged forward", "", ""),
    "bird-dog": ("one arm reaches forward and the opposite leg reaches back, up to horizontal only", "", ""),
    "bo-cau": ("one knee slides forward under the chest while the other leg stretches back, then the forearms lower to the floor", "", ""),
    "bulgarian-split-squat-1-qua": ("lowers straight down on the front leg, the rear foot stays on the bench", "", ""),
    "bulgarian-split-squat-2-qua": ("lowers straight down on the front leg, the rear foot stays on the bench, both dumbbells hang at the sides", "", ""),
    "buoc-chan-sang-ngang": ("steps one foot out to the side", "", ""),
    "buoc-len-ghe-om-ta": ("steps up onto the low platform until she stands on it", "", "standing tall with both feet on top of the platform"),
    "burpee": ("squats down, puts the hands on the floor and steps back into the high plank", "", ""),
    "burpee-buoc": ("bends down, puts both hands on the mat, then steps the feet back one after the other into the high plank", "", ""),
    "cau-mong": ("only the hips lift, head and shoulders stay on the mat", "", ""),
    "cau-mong-1-chan": ("only the hips lift, the other leg stays straight", "", ""),
    "cau-mong-om-ta": ("only the hips and the dumbbell lift, head and shoulders stay on the mat", "", "hips clearly lifted, shoulders, hips and knees in one straight line"),
    "chat-cui": ("swings the dumbbell diagonally across the body in one controlled arc", "bent slightly, both hands holding one dumbbell beside the outer hip on the left of the picture", "standing tall and rotated, both hands holding the same dumbbell with nearly straight arms above the opposite shoulder on the right of the picture"),
    "cheo-ta-1-tay": ("pulls the dumbbell straight up to the waist, elbow close to the body", "", ""),
    "cheo-ta-cui-nguoi-2-qua": ("pulls both dumbbells to the waist, torso stays hinged forward at the same angle", "", "torso still hinged forward exactly as in the first frame, both dumbbells pulled beside the waist, elbows behind the back"),
    "cheo-ta-don-cui-nguoi": ("pulls the barbell to the belly, torso stays hinged forward", "", ""),
    "chong-day-ghe": ("bends the elbows and lowers the hips in front of the bench", "arms straight, hands on the edge of the bench, hips just in front of the bench, off the seat", "elbows bent 90 degrees, hips lowered in front of the bench"),
    "crunch": ("curls the shoulders off the mat", "", ""),
    "crunch-om-ta": ("curls the shoulders off the mat while hugging the dumbbell", "", ""),
    "cuon-bua-1-tay": ("curls the dumbbell up with a neutral thumb-up grip, elbow still", "", ""),
    "cuon-bua-2-qua": ("curls both dumbbells up together with a neutral thumb-up grip, elbows still", "", "both dumbbells raised to the shoulders evenly, elbows at the sides"),
    "cuon-ta-don": ("curls the barbell up to the chest, elbows still at the sides", "", ""),
    "cuon-tay-1-tay": ("curls the dumbbell up to the shoulder, elbow still", "", ""),
    "cuon-tay-tap-trung": ("curls the dumbbell up, the elbow stays against the inner thigh", "", ""),
    "cuon-tay-voi-day": ("curls both hands up to the shoulders, stretching the band", "", ""),
    "da-chan-sau": ("one bent leg kicks up and back until the thigh is horizontal", "", ""),
    "da-chan-sau-voi-day": ("pushes the leg with the band straight back", "", ""),
    "dap-xe-tren-khong": ("switches legs in one smooth pedalling movement while the torso twists", "", "shoulders lifted, one elbow twisted toward the opposite bent knee, the other leg straight just above the mat"),
    "day-nguc-tren-ghe-2-qua": ("lowers both dumbbells beside the chest", "", ""),
    "day-vai-1-tay": ("presses the dumbbell straight overhead", "", ""),
    "day-vai-arnold-1-tay": ("rotates the palm outward while pressing the dumbbell overhead", "", ""),
    "day-vai-arnold-2-qua": ("rotates the palms outward while pressing both dumbbells overhead", "", ""),
    "day-vai-dung-2-qua": ("presses both dumbbells straight overhead", "", ""),
    "day-vai-voi-day": ("presses both hands straight overhead, stretching the band, both feet stay on the band", "", ""),
    "dead-bug": ("one straight arm lowers behind the head while the opposite leg straightens just above the mat, lower back flat", "", ""),
    "di-ngang-voi-day": ("takes one wide side step in a half squat, the loop band stays around the thighs", "", "same half squat height, feet stepped wider apart, torso upright"),
    "duoi-tay-sau-qua-dau": ("straightens the elbows and lifts the single dumbbell overhead, upper arms stay beside the ears", "seen from the side, elbows pointing up and bent, both hands holding one single dumbbell behind the head", STAND.replace("second", "first") + "both arms completely straight overhead, both hands holding the same single dumbbell"),
    "duoi-tay-sau-voi-day": ("straightens the elbows overhead, stretching the band", "", ""),
    "em-be": ("folds slowly forward into child's pose", "", "child's pose: hips on the heels, forehead on the floor, both arms stretched forward on the floor"),
    "floor-press-1-tay": ("presses the dumbbell straight up", "", ""),
    "floor-press-2-qua": ("presses both dumbbells straight up", "", ""),
    "gap-hong-tay-khong": ("pushes the hips back and hinges forward with a flat back", "", ""),
    "gian-dui-sau": ("folds slowly forward toward the toes, legs straight", "", ""),
    "gian-dui-truoc": ("bends one knee and pulls the heel to the buttock", "", ""),
    "gian-nguc": ("puts the forearm on the door frame and steps forward to open the chest", "", ""),
    "gian-vai": ("pulls the straight arm closer across the chest with the other forearm", "", ""),
    "goblet-squat": ("squats down with an upright torso, the dumbbell stays at the chest", "", ""),
    "hip-thrust-ta-don": ("only the hips lift with the dumbbell, shoulder blades stay on the bench edge", "", ""),
    "hip-thrust-ta-don-barbell": ("only the hips lift with the barbell, shoulder blades stay on the bench edge", "", "same camera as the first frame, head fully visible, upper back on the bench edge, hips lifted to a flat table, the barbell lying across the hip crease held by both hands, knees bent 90 degrees"),
    "hit-dat": ("lowers the chest toward the mat, body in one straight line", "", ""),
    "hit-dat-chong-goi": ("lowers the chest toward the mat, knees stay on the mat", "", ""),
    "hit-dat-kim-cuong": ("lowers the chest to the hands, elbows close to the body", "", ""),
    "hit-dat-pike": ("bends the elbows and lowers the head toward the mat, hips stay high", "", ""),
    "hit-dat-tua-ban": ("lowers the chest to the bench edge, body in one straight line", "", ""),
    "hit-xa": ("pulls up until the chin is over the bar", "", ""),
    "hollow-hold": ("lifts the shoulders and straight legs into the hollow body hold", "", ""),
    "keo-day-ngoi": ("pulls the band to the waist, torso stays upright", "", ""),
    "keo-xa-am": ("lowers the body slowly until the arms are straight", "", "dead hang from the same bar, arms completely straight, body hanging vertically straight down"),
    "kickback-2-qua": ("straightens both elbows backward, upper arms still", "", "both arms straight back beside the body, one dumbbell in each hand, both the same"),
    "kickback-tay-sau": ("straightens the elbow backward, upper arm still", "", "the working arm completely straight back beside the hip"),
    "lunge-cheo-sau": ("steps one leg diagonally behind the other and lowers into the curtsy lunge", "", "curtsy lunge bottom seen from the front: one leg crossed diagonally far behind the other, both knees bent, hips square, hands on the hips"),
    "lunge-lui": ("steps one foot back and lowers into the lunge", "", ""),
    "lunge-lui-om-ta": ("steps one foot back and lowers into the lunge, the dumbbell stays at the chest", "", ""),
    "lunge-ngang": ("one wide side step, then sits back over that leg, the other leg stays straight", "", "side lunge bottom: feet very wide apart, one knee deeply bent, the other leg completely straight"),
    "mo-hong-nam-nghieng": ("the top knee opens up like a clam shell, the feet stay together", "hips and knees bent, both knees together and stacked, both feet together", "only the top knee opened toward the ceiling, the feet still touching"),
    "nam-sap-chu-y-t": ("moves the lifted arms from a Y to a T position, thumbs up", "arms lifted in a Y position", "same mat and same camera as the first frame, arms lifted straight out to the sides in a T position"),
    "nang-chan-co-goi": ("brings both bent knees up over the hips", "", ""),
    "nang-chan-nam-nghieng": ("lifts the straight top leg", "", ""),
    "nang-chan-thang": ("lifts both straight legs to vertical", "", ""),
    "nang-goi-treo-xa": ("lifts both knees to the chest while hanging", "", ""),
    "nang-ta-truoc-mat": ("raises the dumbbell straight in front to shoulder height", "", ""),
    "nang-vai-ngang-1-tay": ("raises the dumbbell out to the side to shoulder height", "", ""),
    "nang-vai-ngang-2-qua": ("raises both dumbbells out to the sides to shoulder height", "", ""),
    "nang-vai-ngang-voi-day": ("raises both hands out to the sides, stretching the band", "", ""),
    "nhon-bap-chan-1-chan": ("only the heel of the standing foot rises, knee straight", "", "the heel of the standing foot lifted high, standing on the ball of that foot"),
    "nhon-bap-chan-tay-khong": ("only the heels rise, knees stay straight, both feet stay on the same spot", "", "both heels lifted high, standing on the balls of both feet"),
    "plank-nghieng": ("lifts the hips into one straight line", "hip lowered close to the mat", "hips lifted, body in one straight line"),
    "pullover-nam-san": ("lowers the dumbbell in an arc behind the head with nearly straight arms", "", ""),
    "ran-ho-mang": ("presses the chest up into cobra, hips stay on the floor", "", ""),
    "rdl-1-chan": ("hinges at the hips while the free leg rises straight behind", "", ""),
    "rdl-om-1-qua": ("pushes the hips back and slides the dumbbell down along the thighs with a flat back", STAND + "standing tall, both hands holding one dumbbell in front of the thighs", "both hands holding one dumbbell close to the shins, flat back, hips pushed back"),
    "rdl-ta-don": ("pushes the hips back and slides the barbell down along the thighs with a flat back", STAND + "standing tall with straight arms, the barbell in front of the thighs", ""),
    "renegade-row": ("pulls one dumbbell to the waist, hips stay level", "", ""),
    "reverse-crunch": ("curls the hips off the mat, knees toward the chest", "", ""),
    "russian-twist": ("turns the torso and moves the dumbbell from one hip to the other", "", "same camera, same mat position and same direction of the legs as the first frame, torso turned to the other side with the dumbbell beside the other hip"),
    "squat-tay-khong": ("squats down with the arms forward", "", ""),
    "sumo-squat-om-ta": ("squats straight down with wide feet, the dumbbell hangs between the legs", "", ""),
    "superman": ("arms, chest and legs lift together off the mat, the hands never push on the mat", "lying flat on the belly, arms stretched forward on the mat, legs on the mat", "arms, chest and legs lifted off the mat, only the belly and hips touch it"),
    "swing-ta-don": ("snaps the hips forward and swings the dumbbell up to chest height", "", ""),
    "tach-day-truoc-nguc": ("pulls the band apart with straight arms", "", ""),
    "thruster-2-qua": ("stands up from the squat and presses both dumbbells overhead", "", ""),
    "treo-xa-co-vai": ("arms stay straight, only the shoulder blades pull down so the body rises slightly", "dead hang, shoulders relaxed up beside the ears", "same hang with straight arms, shoulders pulled down away from the ears, neck long"),
}

# Động tác lặp đều: khung đầu = khung cuối
LOOP = {
    "bat-nhay": "jumping jacks at a natural pace: jumps feet apart with arms overhead, jumps back to the start pose, twice",
    "buoc-nang-goi": "marches on the spot, knees lifting to hip height one after the other, arms swinging",
    "chay-nang-goi": "runs on the spot with high knees, alternating legs, arms swinging",
    "da-chan-luan-phien": "small flutter kicks, straight legs moving in opposite directions, back flat on the mat",
    "leo-nui": "mountain climbers: knees drive to the chest one after the other, hands stay planted",
    "plank": "holds the forearm plank completely still, only breathing",
    "plank-cham-vai": "from the high plank one hand taps the opposite shoulder and returns, then the other hand does the same, hips level",
    "squat-nhay": "squats down, jumps straight up, lands softly and stands tall again in the start pose",
    "xach-ta-di-bo": "walks on the spot at a natural pace, the dumbbell hanging still in the same hand",
}
WHO = (
    "the woman of the character reference (same face, neat black ponytail, plain charcoal grey sports top, high-waisted black athletic shorts to mid-thigh, light grey training shoes)"
)
SCENE = (
    "Keep the pose, camera angle, size and place in the picture and the equipment of the reference image; if the reference shows a grey mannequin with red muscles, make a real woman with normal skin, no red marks. "
    "Exactly one woman, whole body and equipment completely visible with wide empty margins, realistic anatomy, two arms, two legs, five fingers per hand, plain seamless warm cream background #f7f3ed, soft floor shadow, photorealistic, no text, no arrows, no other people. "
    "The two images of one exercise must match: same scale, same camera, same equipment place."
)


def build(slugs, folder):
    img, vid, files, n, v = [], [], {}, 0, 0
    for s in slugs:
        loop = s in LOOP
        a, b = ("", "") if loop else MOVE[s][1:]
        name = f"GM-{s}-p%d.jpg"
        first = name % (2 if STAND in a else 1)
        n += 1
        i1 = n
        img.append(f"Image {n}: redraw {first} with the woman" + (f", pose: {a}." if a else "."))
        files[first] = None
        if not loop:
            n += 1
            img.append(f"Image {n}: redraw {name % 2} with the woman, same scene as image {i1}" + (f", pose: {b}." if b else "."))
            files[name % 2] = None
        v += 1
        vid.append(f"Video {v}: start frame = image {i1}, end frame = " + (f"the same image {i1}; {LOOP[s]}." if loop else f"image {n}; {MOVE[s][0]}."))
    for f in files:
        s, k = f[3:-4].rsplit("-p", 1)
        files[f] = base64.b64encode((Path(folder) / f"{s}-{k}.jpg").read_bytes()).decode()
    return {
        "slugs": slugs, "n_img": n, "n_vid": v, "files": files,
        "img": f"Generate exactly {n} separate images with Nano Banana, 16:9, 1 output each, do not make any video yet. Character reference: {REF} (take only the person from it, never its equipment). Every image shows {WHO}. {' '.join(img)} {SCENE}",
        "vid": f"Now generate exactly {v} videos with Veo 3.1 Lite, 4 seconds, 720p, 16:9, no audio, 1 output each, START FRAME AND END FRAME, using the images you just generated, unchanged. "
               f"Slow, controlled fitness demonstration going directly from the start pose to the end pose, starting to move right away, then holding still. {' '.join(vid)} "
               "Same woman, same outfit, correct anatomy, weights and bands stay in the hands, equipment stays planted, whole body inside the picture, locked static camera, no zoom, no cuts, "
               "same plain warm cream background, no text, nobody else. I approve the credit cost, 5 credits per video.",
    }


def main():
    folder, out = sys.argv[1], Path(sys.argv[2])
    size = int(sys.argv[3]) if len(sys.argv) > 3 else 6
    slugs = sorted([*MOVE, *LOOP])
    have = {p.stem[:-2] for p in Path(folder).glob("*-1.jpg")}
    assert have == set(slugs), have ^ set(slugs)
    out.mkdir(exist_ok=True)
    for i in range(0, len(slugs), size):
        d = build(slugs[i:i + size], folder)
        p = out / f"f{i // size:02d}.json"
        p.write_text(json.dumps(d, ensure_ascii=False), encoding="utf-8")
        print(p.name, d["n_img"], d["n_vid"], p.stat().st_size // 1024, "KB", ",".join(d["slugs"]))


if __name__ == "__main__":
    main()
