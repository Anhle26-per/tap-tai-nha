"""Câu lệnh làm lại các video sai kỹ thuật của đợt đầu, mô tả chặt hơn.

    python assets/flow_prompts/redo.py <kết quả.json>
"""
import json
import sys
from pathlib import Path

import video_prompts as vp

YOGA_REDO = {
    "F-cay-cau-yoga": "lowers the hips slowly straight down until the whole back and the hips rest flat on the mat; the head, shoulders and arms stay lying on the mat the whole time and never lift",
    "F-ran-ho-mang": "bends the elbows and sinks the chest DOWN toward the mat until the chest and forehead rest on the mat; the hips, thighs and feet stay on the mat the whole time, never a push-up, never a plank",
    "M-ran-ho-mang": "bends the elbows and sinks the chest DOWN toward the mat until the chest and forehead rest on the mat; the hips, thighs and feet stay on the mat the whole time, never a push-up, never a plank",
    "M-con-ca": "stays lying face up the whole time: the arch of the back flattens slowly until the back and the back of the head rest on the mat, face toward the ceiling; never turns over",
    "M-dom-dom": "keeps both hands on the mat, bends the knees and lowers both feet slowly to the mat beside the hands into a low squat; the legs only go down, never up",
    "F-tam-giac": "rises slowly with straight legs until standing upright in the wide stance, arms open to the sides, then lowers the arms; bare wrists, no bracelet, no watch, nothing on the arms",
    "F-qua-nghieng": "keeps both hands on the mat and lowers both bent legs together slowly DOWN until the feet touch the mat, ending in a low squat with the hands on the mat; the legs never go up",
}
GYM_REDO = {
    "F-nhon-dap-dui": "calf press on the leg press: both legs stay straight in every frame, the knees never bend, only the ankles point and flex, the platform moves just a few centimetres",
    "F-nhon-bap-chan-smith": "standing calf raise under the guided bar: knees stay straight, only the heels rise high and the body goes up a few centimetres, no squat",
    "F-gap-bung-cap": "kneeling cable crunch: hips stay fixed above the knees, never leaning back; the upper back rounds and the elbows go down toward the thighs, hands with the rope stay beside the head",
    "M-gap-bung-cap": "kneeling cable crunch: hips stay fixed above the knees, never leaning back; the upper back rounds and the elbows go down toward the thighs, hands with the rope stay beside the head",
    "M-keo-cap-mat": "cable face pull: from straight arms the rope travels horizontally straight to the face, elbows high at shoulder height in every frame, hands never go below the chin",
    "M-duoi-cap-qua-dau": "overhead rope triceps extension: elbows stay beside the head, the hands go from behind the head straight forward and up until the arms are straight; hands never go below the head",
    "M-ep-nguc-cap-tu-duoi": "low to high cable fly: both hands travel from beside the hips forward and up in one smooth arc and meet in front of the upper chest; the arms never open wide to the sides",
    "F-hip-thrust-smith": "Smith machine hip thrust: the shoulder blades stay on the bench, the bar stays on the hips in every frame and rises only as high as the hips, until the body is a straight line from shoulders to knees; hands stay on the bar at the hips",
    "M-hip-thrust-smith": "Smith machine hip thrust: the shoulder blades stay on the bench, the bar stays on the hips in every frame and rises only as high as the hips, until the body is a straight line from shoulders to knees; hands stay on the bar at the hips",
}


def main():
    out = []
    for g in "FM":
        part = {k[2:]: v for k, v in YOGA_REDO.items() if k[0] == g}
        vp.YOGA_EXIT.update(part)
        out.append([len(part), vp.yoga_batch(list(part), g)])
    lines = []
    for k, t in GYM_REDO.items():
        vp.GYM_NAME[k[2:]] = t
        lines.append((k[0], k[2:]))
    out.append([4, vp.gym_batch([x for x in lines if x[0] == "F"])])
    out.append([5, vp.gym_batch([x for x in lines if x[0] == "M"])])
    Path(sys.argv[1]).write_text(json.dumps(out, ensure_ascii=False), encoding="utf-8")
    print([x[0] for x in out])


if __name__ == "__main__":
    main()
