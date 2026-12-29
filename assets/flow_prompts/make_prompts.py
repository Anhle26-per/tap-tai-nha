"""Sinh câu lệnh Google Flow cho 46 bài gym và 42 tư thế yoga (nam, nữ).

    python assets/flow_prompts/make_prompts.py            # ghi prompts.json
    python assets/flow_prompts/make_prompts.py gym m day-nguc-may   # in một câu lệnh
Kèm ảnh mẫu nhân vật trong assets/flow_refs/ khi dán vào Flow.
"""
import json
import sys
from pathlib import Path

# slug: (view, equipment, start, end)
GYM = {
"day-nguc-ta-don": ("side", "a flat black bench inside a black power rack with a barbell loaded with one black plate per side", "lying on his back on the bench, eyes under the bar, feet flat on the floor, holding the barbell with straight arms directly above the shoulders, overhand grip slightly wider than the shoulders, thumbs wrapped around the bar", "same lying position, barbell lowered to touch the mid chest, elbows tucked about 45-60 degrees from the torso, forearms vertical, feet still flat"),
"day-nguc-doc-len": ("side", "a black adjustable bench with the backrest inclined 30 degrees and two black hex dumbbells", "lying back on the incline bench, head and back supported, feet flat on the floor, both dumbbells pressed up with straight arms above the upper chest", "same position, both dumbbells lowered to the sides of the upper chest, elbows bent and slightly below the bench line, forearms vertical"),
"day-nguc-may": ("side", "a seated chest press machine: upright seat with back pad, weight stack, two horizontal handles at mid-chest height", "sitting with the back flat against the pad, feet flat on the floor, hands on the handles beside the chest, elbows bent", "same seated position, handles pushed straight forward, arms almost straight at chest height, shoulders still against the pad"),
"ep-nguc-may": ("front three-quarter", "a pec deck fly machine: upright seat with back pad, weight stack, two swinging arms with vertical handles", "sitting with the back against the pad, arms opened wide to the sides at chest height, elbows slightly bent, hands on the vertical handles", "same seated position, both handles brought together in front of the chest, arms rounded, elbows slightly bent"),
"ep-nguc-cap": ("front", "a dual cable crossover station: one tall pulley column on the left and one on the right of the person, high pulleys, one D-handle in each hand, a straight tight cable from each hand to its own pulley", "standing in a small staggered stance between the columns, slight forward lean, arms opened wide to the sides just below shoulder height, elbows slightly bent, palms facing forward", "same stance, both hands brought together in front of the lower chest, elbows still slightly bent"),
"day-vai-may": ("side", "a seated shoulder press machine: upright seat with tall back pad, weight stack, two handles at shoulder height", "sitting with the back against the pad, feet flat, hands on the handles beside the shoulders, elbows bent under the hands", "same seated position, handles pressed overhead, arms almost straight above the shoulders"),
"day-vai-ta-don": ("side", "a barbell with one small black plate per side", "standing tall, feet hip-width, barbell resting at the upper chest and front of the shoulders, hands just outside the shoulders, elbows slightly in front of the bar", "standing tall, barbell pressed straight overhead with straight arms over the middle of the feet, ribs down, lower back not arched"),
"day-vai-ngoi": ("front three-quarter", "a black adjustable bench with the backrest almost upright and two black hex dumbbells", "sitting with the back against the backrest, feet flat, a dumbbell in each hand at ear height, elbows bent 90 degrees, palms facing forward", "same seated position, both dumbbells pressed overhead, arms almost straight"),
"nang-vai-ngang-cap": ("front", "one cable column with the pulley at the lowest position near the floor and one D-handle with a straight tight cable", "standing side-on to the column, the hand farther from the column holds the handle in front of the thigh, the cable passing in front of the legs, other hand on the hip", "same stance, that arm raised out to the side, away from the column, up to shoulder height, elbow slightly bent, torso upright"),
"keo-xa-may": ("side", "a lat pulldown machine: seat, thigh pads over the thighs, weight stack, long wide bar hanging from a high pulley by one cable", "sitting with thighs under the pads, arms fully extended overhead, wide overhand grip on the long bar, back straight", "same seat, bar pulled down to the upper chest in front of the face, elbows pointing down, chest up, torso leaning back only slightly"),
"keo-xa-may-hep": ("side", "a lat pulldown machine: seat, thigh pads over the thighs, weight stack, a short narrow V-shaped close-grip handle hanging from a high pulley by one cable", "sitting with thighs under the pads, arms fully extended overhead, both hands close together on the narrow handle, palms facing each other", "same seat, narrow handle pulled down to the upper chest, elbows close to the ribs, chest up"),
"hit-xa-tro-luc": ("side", "an assisted pull-up machine: tall frame with overhead pull-up handles, a padded knee platform and weight stack", "kneeling on the padded knee platform, arms fully extended overhead holding the pull-up handles, body straight, platform low", "still kneeling on the platform which has risen, body pulled up, chin above the handles, elbows bent and pointing down"),
"keo-cap-ngoi": ("side", "a seated cable row machine: long low bench, footplate, weight stack, low pulley, close-grip V-handle on one straight cable", "sitting on the bench, feet on the footplate, knees slightly bent, back straight and vertical, arms extended forward holding the handle", "same seat, handle pulled to the waist, elbows behind the torso close to the ribs, shoulder blades squeezed, back vertical"),
"cheo-cap-1-tay": ("side", "one cable column with the pulley at waist height and one D-handle with a straight tight horizontal cable", "standing facing the column in a staggered stance, knees soft, one arm extended straight forward holding the handle, other hand on the hip", "same stance, handle pulled to the side of the waist, elbow behind the back, torso upright and not twisted"),
"cheo-ta-tua-ghe": ("side", "a black adjustable bench with the backrest inclined about 40 degrees and two black hex dumbbells", "lying face down with the chest supported on the inclined backrest, toes on the floor, both arms hanging straight down holding the dumbbells", "same chest-supported position, both dumbbells rowed up beside the lower ribs, elbows above the back line, chest still on the pad"),
"keo-cap-thang-tay": ("side", "one tall cable column with a high pulley and a short straight bar on one straight tight cable", "standing facing the column, hips slightly hinged, knees soft, both straight arms extended forward and up holding the bar at forehead height", "same stance, bar pulled down in an arc to the front of the thighs with the arms still straight, back flat"),
"keo-cap-mat": ("side", "one cable column with the pulley at face height and a black rope attachment with two ends on one straight tight cable", "standing facing the column, both arms extended straight forward holding the two rope ends", "same stance, rope pulled to the face, hands beside the ears, elbows high and out at shoulder height, rope ends split apart"),
"bay-vai-sau-may": ("rear three-quarter", "a reverse pec deck fly machine: seat, chest pad, weight stack, two swinging arms with handles", "sitting facing the machine with the chest against the pad, both arms extended forward holding the handles at shoulder height", "same seated position, both arms opened wide out to the sides at shoulder height, elbows slightly bent, chest still on the pad"),
"cuon-tay-cap": ("side", "one cable column with the pulley at the lowest position near the floor and a short straight bar on one straight tight cable", "standing tall facing the column, arms straight down, underhand grip on the bar in front of the thighs", "same stance, bar curled up to the upper chest, elbows staying beside the ribs, torso upright"),
"cuon-tay-ghe-doc": ("side", "a black adjustable bench with the backrest inclined about 55 degrees and two black hex dumbbells", "sitting back on the incline bench, back and head supported, feet flat, both arms hanging straight down behind the torso line, palms facing forward", "same position, both dumbbells curled up to the front of the shoulders, elbows still pointing down"),
"day-cap-tay-sau": ("side", "one tall cable column with a high pulley and a short straight bar on one straight tight cable", "standing facing the column, elbows tucked beside the ribs and bent about 90 degrees, forearms horizontal, hands on top of the bar at chest height", "same stance, bar pushed down to the front of the thighs, arms straight, elbows still beside the ribs"),
"duoi-cap-qua-dau": ("side", "one cable column with a black rope attachment on one straight tight cable running from the pulley behind the person", "standing with the back to the column in a staggered stance, slight forward lean, elbows beside the head pointing forward, both hands holding the rope behind the head", "same stance, both arms extended straight forward and up overhead, rope in both hands, upper arms still beside the head"),
"squat-ta-don": ("side", "a barbell with one black plate per side", "standing tall, feet shoulder-width, barbell resting across the upper back on the trapezius, both hands gripping the bar just outside the shoulders", "deep squat, thighs parallel to the floor, heels flat, knees in line with the toes, back flat, chest up, barbell still on the upper back over the middle of the feet"),
"squat-smith": ("side", "a Smith machine: tall frame with two vertical guide rails and a barbell fixed to the rails, one black plate per side", "standing inside the Smith machine, feet slightly in front, the guided bar across the upper back, hands gripping the bar", "squatting with thighs parallel to the floor, heels flat, back flat, the bar lower on the same vertical rails"),
"dap-dui-may": ("side", "a 45-degree leg press machine: reclined seat, large angled foot platform on a sled with black plates", "sitting reclined, back and hips flat on the pads, feet shoulder-width on the platform, legs extended with the knees slightly soft", "same seat, platform lowered, knees bent about 90 degrees toward the chest, lower back still flat on the pad, heels flat on the platform"),
"da-dui-truoc-may": ("side", "a leg extension machine: seat with back pad, weight stack, padded roller lever in front of the ankles", "sitting with the back against the pad, hands holding the side handles, knees bent 90 degrees, the roller pad on the front of the lower shins", "same seat, both legs extended straight forward, the roller pad still on the shins"),
"deadlift-ta-don": ("side", "a barbell with one large black plate per side", "barbell with plates touching the floor over the middle of the feet, hips hinged back, knees slightly bent, flat back, shoulders just over the bar, both arms straight gripping the bar outside the shins", "standing tall, hips and knees fully extended, barbell held at the front of the thighs with straight arms, shoulders back, not leaning backwards"),
"keo-cap-qua-hang": ("side", "one cable column with the pulley near the floor behind the person and a black rope attachment on one straight cable", "standing with the back to the column, feet wider than the hips, hips hinged far back, flat back, soft knees, both hands holding the rope between the thighs, the cable passing between the legs to the low pulley behind", "standing tall, hips fully extended, glutes squeezed, rope held in front of the hips with straight arms, cable still passing between the legs"),
"cuon-dui-sau-may": ("side", "a seated leg curl machine: seat with back pad, thigh pad over the thighs, weight stack, padded roller lever behind the ankles", "sitting with the back against the pad, legs extended straight forward, roller pad behind the lower calves, hands on the handles", "same seat, knees bent past 90 degrees, heels pulled down and under the seat, thighs still"),
"duoi-lung-ghe": ("side", "a 45-degree back extension bench: angled thigh pads, footplate and ankle rollers", "thighs on the angled pads, ankles hooked under the rollers, arms crossed on the chest, torso hinged down at the hips with a flat back", "same bench, torso raised until head, hips and heels make one straight diagonal line, no over-arching of the back, arms crossed on the chest"),
"lunge-di-bo": ("side", "two black hex dumbbells", "standing tall, a dumbbell in each hand hanging at the sides, feet together", "long step forward, both knees bent 90 degrees, back knee just above the floor, front heel flat, torso upright, dumbbells hanging at the sides"),
"split-squat-smith": ("side", "a Smith machine: tall frame with two vertical guide rails and a barbell fixed to the rails, one small black plate per side", "standing in a long split stance inside the Smith machine, one foot in front and one behind on its toes, the guided bar across the upper back, legs almost straight", "same foot positions, both knees bent 90 degrees, back knee just above the floor, torso upright, the bar lower on the same rails"),
"hip-thrust-smith": ("side", "a Smith machine with a guided barbell carrying one black plate per side and a thick black pad on the bar, plus a flat black bench", "shoulder blades resting on the edge of the bench, hips low near the floor, knees bent, feet flat, the padded bar across the hip crease, hands on the bar", "same setup, hips lifted until the body is a straight horizontal line from shoulders to knees, shins vertical, chin tucked"),
"da-mong-cap": ("side", "one cable column with the pulley near the floor and a black ankle cuff on one straight cable", "standing facing the column, both hands lightly holding the column frame, slight forward lean, the cuffed leg beside the standing leg", "same stance, the cuffed leg kicked straight back behind the body with the glute squeezed, hips level, lower back not arched"),
"dang-hong-may": ("front three-quarter", "a hip abductor machine: seat with back pad, weight stack, two padded levers on the outside of the knees", "sitting upright with the back against the pad, knees together bent 90 degrees, the pads against the outer sides of the knees, hands on the side handles", "same seat, knees pushed apart in a moderate opening against the outer pads, feet on the footrests"),
"dang-hong-cap": ("front", "one cable column with the pulley near the floor and a black ankle cuff on one straight cable", "standing tall side-on to the column, one hand holding the column frame, feet together, cuff on the ankle of the leg farther from the column", "same stance, the cuffed straight leg raised out to the side away from the column about 35 degrees, torso upright, hips level"),
"nhon-bap-chan-may": ("side", "a standing calf raise machine: two shoulder pads, weight stack, raised foot step", "standing with the shoulders under the pads, balls of the feet on the edge of the step, heels dropped below the step, legs straight", "same position, risen high on the toes, heels well above the step, legs straight"),
"nhon-dap-dui": ("side", "a 45-degree leg press machine: reclined seat, large angled foot platform on a sled with black plates", "sitting reclined, legs extended with knees slightly soft, only the balls of the feet on the lower edge of the platform, toes pulled back toward the shins, heels free", "same seat and same leg angle, toes pushing the platform away, ankles fully pointed"),
"gap-bung-cap": ("side", "one tall cable column with a high pulley, a black rope attachment on one straight tight cable, and a grey mat", "kneeling on the mat facing the column, hips above the knees, torso upright, both hands holding the rope beside the head", "same kneeling position, torso curled down by rounding the upper back, elbows toward the thighs, rope still beside the head, hips still high"),
"nang-goi-ghe-treo": ("side", "a captain's chair leg raise station: tall frame with a back pad and two padded forearm rests", "forearms on the padded armrests, hands gripping the handles, back against the pad, both legs hanging straight down, feet off the floor", "same support, both knees raised together to hip height, knees bent 90 degrees, back against the pad"),
"pallof": ("front", "one cable column with the pulley at chest height at the side of the person and one D-handle on one straight tight horizontal cable", "standing side-on to the column, feet shoulder-width, knees soft, both hands holding the handle against the middle of the chest", "same stance, both arms pressed straight forward from the chest, torso and hips square and not rotated"),
"chat-cui-cap": ("front", "one tall cable column with a high pulley at the side of the person and one D-handle on one straight tight cable", "standing side-on to the column, feet wide, both straight arms reaching up and across toward the high pulley, both hands on the handle", "torso rotated away from the column, both straight arms pulled diagonally down to the outside of the opposite knee, knees slightly bent, back straight"),
"di-bo-doc": ("side", "a treadmill with the deck clearly inclined uphill", "walking uphill mid-stride, one foot landing in front, opposite arm swinging forward, torso upright, hands off the rails", "the next stride with the other foot in front and the other arm forward, torso upright, hands off the rails"),
"dap-xe-may": ("side", "an upright stationary exercise bike", "sitting on the saddle, hands on the handlebar, back straight, near leg almost extended with the pedal at the bottom, knee slightly soft", "same seat, near leg bent with the knee high and the pedal at the top"),
"cheo-thuyen-may": ("side", "a rowing machine: long rail, sliding seat, footplates, flywheel, handle on a chain", "the catch: seat close to the front, knees fully bent, shins vertical, arms straight forward holding the handle, back flat leaning slightly forward", "the finish: legs extended along the rail, torso leaning slightly back, handle pulled to the lower ribs, elbows behind the body"),
"may-elip": ("side", "an elliptical cross trainer with foot pedals and two moving arm handles", "standing upright on the pedals, near foot forward and far foot back, hands on the moving handles, opposite arm forward", "same machine, the pedals swapped: near foot back and far foot forward, arms swapped as well"),
}

# slug: (view, pose, props)
YOGA = {
"tu-the-nui": ("front", "mountain pose: standing tall, feet together, arms relaxed beside the body with palms facing forward, shoulders relaxed", ""),
"vuon-tay-len": ("front three-quarter", "upward salute: standing tall, feet together, both arms stretched straight overhead, palms facing each other, shoulders away from the ears", ""),
"gap-nguoi": ("side", "standing forward fold: feet hip-width, hips folded deeply, torso hanging down close to the legs, knees slightly soft, hands touching the mat beside the feet, head relaxed down", ""),
"nang-nua-lung": ("side", "half lift: hips hinged 90 degrees, long flat back parallel to the floor, fingertips on the shins, legs straight, neck in line with the spine, looking slightly forward", ""),
"plank-cao": ("side", "high plank: hands under the shoulders, arms straight, body in one straight line from head to heels, on the toes, hips neither sagging nor raised", ""),
"chaturanga": ("side", "chaturanga: low plank hovering just above the mat, elbows bent 90 degrees and hugging the ribs, upper arms parallel to the floor, body straight from head to heels, on the toes, chest not touching the floor", ""),
"ran-ho-mang": ("side", "low cobra pose: lying face down, legs extended with tops of the feet on the mat, hips and thighs on the mat, hands under the shoulders, elbows bent close to the ribs, chest lifted gently, neck long", ""),
"cho-ngua-mat": ("side", "upward-facing dog: arms straight with hands under the shoulders, chest open, thighs and knees lifted off the mat, only the hands and the tops of the feet touching the mat, shoulders away from the ears", ""),
"cho-up-mat": ("side", "downward-facing dog: hands and feet on the mat, hips lifted high in an inverted V shape, arms and spine in one straight line, legs almost straight, heels reaching to the mat, head between the arms", ""),
"em-be": ("side", "child's pose: kneeling, hips resting on the heels, torso folded over the thighs, forehead on the mat, arms stretched forward on the mat", ""),
"meo-bo": ("side", "cow pose of the cat-cow stretch: on all fours, wrists under the shoulders, knees under the hips, belly lowered, back gently arched, chest and head lifted", ""),
"lunge-thap": ("side", "low lunge: front foot flat with the knee over the ankle, back knee and top of the back foot on the mat, hips sinking forward, torso upright, both arms raised overhead", ""),
"chien-binh-1": ("side", "warrior one: front knee bent 90 degrees over the ankle, back leg straight with the heel on the mat and the foot turned out 45 degrees, hips and chest facing the front knee, both arms raised overhead", ""),
"chien-binh-2": ("front", "warrior two: wide stance, one knee bent 90 degrees over the ankle, other leg straight, torso upright facing the camera, arms extended horizontally to both sides at shoulder height, looking over the front hand", ""),
"chien-binh-3": ("side", "warrior three: balancing on one straight leg, torso and the lifted back leg in one horizontal line parallel to the floor, both arms extended forward, hips level", ""),
"tam-giac": ("front", "triangle pose: wide stance, both legs straight, torso tilted sideways over the front leg, lower hand on the front shin, other arm pointing straight up, chest open to the camera", ""),
"goc-nghieng": ("front", "extended side angle pose: wide stance, front knee bent 90 degrees, back leg straight, front forearm resting on the front thigh, top arm extended over the ear making a straight diagonal line from the back heel to the fingertips, chest open to the camera", ""),
"tu-the-ghe": ("side", "chair pose: feet together, knees bent, hips sitting back as if on an invisible chair, heels flat, back straight, both arms raised beside the ears", ""),
"ghe-xoay": ("front three-quarter", "revolved chair pose: feet and knees together, knees bent in a chair pose, palms pressed together at the chest, torso twisted so that one elbow is hooked outside the opposite thigh, back long", ""),
"cai-cay": ("front", "tree pose: balancing on one straight leg, sole of the other foot pressed on the inner thigh above the knee, bent knee opened to the side, palms together in front of the chest", ""),
"dai-bang": ("front", "eagle pose: balancing on one slightly bent leg, the other thigh crossed over it with the foot hooked behind the calf, arms crossed and wrapped in front of the face with the elbows at shoulder height", ""),
"nu-than": ("front", "goddess pose: wide stance, toes turned out, knees bent over the toes, thighs near parallel to the floor, torso upright, arms bent 90 degrees at shoulder height with palms forward", ""),
"gap-chan-rong": ("front three-quarter", "wide-legged standing forward fold: legs very wide and straight, feet parallel, torso folded forward from the hips with a long back, hands on the mat under the shoulders, head hanging down", ""),
"plank-nghieng-yoga": ("front", "side plank: supported on one straight arm with the hand under the shoulder, body in one straight diagonal line, feet stacked, hips lifted, top arm pointing straight up, body facing the camera", ""),
"chau-chau": ("side", "locust pose: lying face down on the belly, chest, arms and straight legs lifted off the mat, arms extended back beside the hips, neck long", ""),
"canh-cung": ("side", "bow pose: lying on the belly, knees bent, both hands holding the ankles from outside, chest and thighs lifted off the mat, body curved like a bow", ""),
"lac-da": ("side", "camel pose: kneeling with knees hip-width, thighs vertical, hips over the knees, chest lifted and arched back, both hands on the heels, neck comfortable", ""),
"con-thuyen": ("side", "boat pose: balancing on the sit bones, straight legs raised at about 45 degrees, back straight leaning back so the body makes a V shape, arms extended forward parallel to the floor beside the knees", ""),
"bo-cau": ("side three-quarter", "pigeon pose: front leg bent on the mat with the shin in front of the hips, back leg extended straight behind on the mat, hips square, torso upright, fingertips on the mat beside the hips", ""),
"con-buom": ("front three-quarter", "bound angle butterfly pose: sitting upright, soles of the feet together, knees opened out to the sides toward the mat, hands holding the feet, back straight", ""),
"ngoi-gap-truoc": ("side", "seated forward fold: sitting with both legs straight together in front, folded forward from the hips with a long back, hands holding the feet", ""),
"ngoi-gap-mot-chan": ("side three-quarter", "head-to-knee forward fold: sitting, one leg extended straight, the other knee bent to the side with the sole against the inner thigh, folded over the straight leg with a long back, hands holding the foot", ""),
"ngoi-van-minh": ("front three-quarter", "seated spinal twist: sitting upright, one leg folded on the mat, the other foot placed flat outside the opposite thigh with the knee pointing up, torso twisted toward the raised knee, opposite elbow outside that knee, other hand on the mat behind", ""),
"mat-bo": ("rear three-quarter", "cow face pose: sitting upright with one knee stacked on top of the other, one arm reaching over the shoulder and the other arm reaching up behind the back, the fingers of both hands clasped between the shoulder blades", ""),
"cay-cau-yoga": ("side", "bridge pose: lying on the back, knees bent, feet flat hip-width, hips lifted high, shoulders, head and arms on the mat, straight line from knees to shoulders", ""),
"dung-tren-vai": ("side", "supported shoulderstand: shoulders, upper arms and back of the head on the mat, hands supporting the middle back, torso and both straight legs pointing vertically up, feet together", ""),
"nam-van-minh": ("front, seen slightly from above", "supine spinal twist: lying on the back, both shoulders on the mat, arms open in a T, one knee bent and dropped across the body to the opposite side, other leg straight, head turned away from the knee", ""),
"em-be-vui-ve": ("strict side", "happy baby pose: lying on the back, both knees bent and drawn toward the armpits, soles facing the ceiling, hands holding the outer edges of the feet, lower back and head on the mat", ""),
"nam-keo-chan": ("side", "reclined hamstring stretch: lying on the back, one straight leg raised vertically with a yoga strap looped around the sole of the foot, both hands holding the strap, the other leg straight on the mat, head and shoulders relaxed", "one light grey cotton yoga strap"),
"gac-chan-tuong": ("side", "legs up the wall: lying on the back with the hips close to a plain cream wall, both straight legs resting vertically against the wall, arms relaxed at the sides with palms up", "one plain cream wall at the edge of the picture"),
"ngoi-tho": ("front", "easy seated breathing pose: sitting cross-legged, back straight, hands resting on the knees, shoulders relaxed, eyes closed, calm face", ""),
"thu-gian": ("side, seen slightly from above", "corpse pose: lying flat on the back, legs relaxed slightly apart, arms a little away from the body with palms up, eyes closed", ""),
}

WHO = {
    "m": ("man", "Vietnamese, late 20s, short black hair, naturally fit build, plain charcoal grey crew-neck t-shirt, black athletic shorts to just above the knee", "he"),
    "f": ("woman", "Vietnamese, late 20s, neat black ponytail, naturally fit build, plain charcoal grey sports bra top, high-waisted black athletic shorts to mid-thigh", "she"),
}
FEM = [(" his ", " her "), ("his ", "her ")]


def fem(text):
    for a, b in FEM:
        text = text.replace(a, b)
    return text


def gym_prompt(slug, g):
    view, equip, start, end = GYM[slug]
    noun, look, _ = WHO[g]
    if g == "f":
        start, end = fem(start), fem(end)
    return (
        f"Photorealistic fitness instruction photo, wide 16:9, plain warm cream seamless studio background (#f7f3ed), soft studio lighting, soft floor shadow. "
        f"Exactly the same {noun} from the reference images ({look}, light grey training shoes) appears exactly twice, side by side, full body, seen from the {view}, both facing the same direction. "
        f"LEFT HALF, start position: {start}. RIGHT HALF, end position: {end}. "
        f"Equipment, shown complete and identical in both halves, mechanically correct and matte black: {equip}. "
        f"Leave a clear empty gap in the centre with one small curved red arrow. Same scale, same floor line, nothing cropped, wide margins. "
        f"Correct safe exercise form, realistic anatomy, two arms and two legs per person, five fingers per hand. "
        f"No text, no numbers, no logo, no tattoos, no jewelry, no mirrors, no other people, no other objects."
    )


def yoga_prompt(slug, g):
    view, pose, prop = YOGA[slug]
    noun, look, _ = WHO[g]
    extra = f" Prop: {prop}." if prop else ""
    return (
        f"Photorealistic yoga instruction photo, wide 16:9, plain warm cream seamless studio background (#f7f3ed), soft studio lighting, soft floor shadow. "
        f"Exactly the same {noun} from the reference images ({look}), but barefoot, appears once, alone, centred, on a plain grey yoga mat, whole body visible from head to toes, seen from the {view}. "
        f"Pose: {pose}.{extra} "
        f"Correct alignment, calm natural expression, realistic anatomy, two arms, two legs, five fingers per hand and five toes per foot, modest sportswear that stays in place. Nothing cropped, wide margins. "
        f"No text, no logo, no tattoos, no jewelry, no arrows, no other people, no other objects."
    )


def main():
    if len(sys.argv) == 4:
        kind, g, slug = sys.argv[1:]
        print((gym_prompt if kind == "gym" else yoga_prompt)(slug, g))
        return
    out = {}
    for g in "mf":
        out[f"gym_{g}"] = {s: gym_prompt(s, g) for s in GYM}
        out[f"yoga_{g}"] = {s: yoga_prompt(s, g) for s in YOGA}
    p = Path(__file__).with_name("prompts.json")
    p.write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print({k: len(v) for k, v in out.items()})


if __name__ == "__main__":
    main()
