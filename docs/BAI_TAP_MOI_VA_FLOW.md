# Bài tập mới & lệnh tạo ảnh, video người thật bằng AI (Google Flow)

> Tài liệu do Claude viết để Antigravity làm theo. Đi kèm `docs/THIET_KE_BO_TAO_LICH.md`.
> Mục tiêu: thư viện đủ bài để bộ tạo lịch xếp được cho người chỉ tập tay không, có dây kháng lực, có xà đơn, và cho mục tiêu mông đùi. Mỗi bài có **bản nam và bản nữ**.

## 1. Phong cách mới: người thật do AI tạo (thay manơcanh xám)
> Người dùng chốt ngày 22/12/2026: **bỏ manơcanh xám, dùng người thật do AI tạo trong Google Flow**, áp dụng cho cả bài mới lẫn 50 bài cũ (bài cũ làm lại ở đợt 3).

- **Hai nhân vật cố định cho cả app**: một nam (`Huy`) và một nữ (`Lan`). Đây là người **do AI tạo**, không lấy theo ảnh hay khuôn mặt của người thật, người nổi tiếng hay người dùng.
  - Người Việt Nam khoảng 25–30 tuổi, dáng **khỏe tự nhiên, săn chắc vừa phải** (không phải vận động viên thể hình), để người mới tập thấy gần gũi.
  - Nam: áo thun ôm màu xám than, quần short thể thao đen, giày tập màu xám nhạt.
  - Nữ: áo bra thể thao xám than, quần short thể thao đen (hoặc legging ngắn qua gối), giày tập xám nhạt, tóc buộc đuôi ngựa gọn.
  - Trang phục, màu giày, kiểu tóc **giữ y hệt** ở mọi bài.
- Bố cục **giữ như cũ** để các tool vẫn chạy: ảnh ngang 16:9, **hai tư thế đặt cạnh nhau** (trái là tư thế bắt đầu, phải là tư thế cuối), cùng kích thước, cùng một đường sàn; một mũi tên cong nhỏ màu đỏ ở **rãnh giữa** hai tư thế.
- Nền phòng tập trơn màu kem ấm `#f7f3ed`, ánh sáng studio mềm, bóng đổ nhẹ. Không cửa sổ, cây cảnh hay đồ vật khác.
- **Không tô đỏ cơ** lên người thật (nhìn kỳ và AI hay vẽ sai). Nhóm cơ vẫn hiện bằng chữ như hiện tại (`muscles` trong `media.json`).
- Dụng cụ: tạ đơn lục giác màu đen; ghế tập phẳng màu đen; thảm tập xám; dây kháng lực màu đen; xà đơn kim loại xám đen.
- Không chữ, không logo, không hình xăm, không trang sức.

### 1.1 Tạo ảnh mẫu nhân vật trước (làm một lần)
1. Trong Flow, tạo cho mỗi nhân vật **một ảnh mẫu toàn thân** (đứng thẳng, nhìn chính diện và nhìn ngang) theo mô tả ở trên. Chọn ảnh ưng nhất.
2. Lưu vào `assets/flow_refs/huy_front.png`, `huy_side.png`, `lan_front.png`, `lan_side.png` (thư mục **ngoài** `app/`, không đưa lên trang web).
3. Mọi ảnh bài tập sau đó đều đưa ảnh mẫu này vào Flow làm **ảnh tham chiếu nhân vật** (Ingredients / reference), để khuôn mặt, dáng người, trang phục giống nhau ở mọi bài.
4. Ghi vào bàn giao lệnh đã dùng để tạo ảnh mẫu, để sau này làm bài mới vẫn ra đúng nhân vật.

## 2. Lệnh tạo ảnh (Google Flow, kèm ảnh mẫu nhân vật)
Thay `{...}` bằng thông tin từng bài ở mục 4.

**Bản nam (Huy)**
```
Photorealistic fitness instruction photo, 16:9, plain warm cream studio background (#f7f3ed), soft studio lighting, soft floor shadow. The same man from the reference images (Vietnamese, late 20s, naturally fit build, charcoal fitted t-shirt, black athletic shorts, light grey training shoes) appears twice side by side, shown from {view}. LEFT: start position — {start}. RIGHT: end position — {end}. Correct, safe exercise form with realistic anatomy and hands. Equipment: {equipment_en}. One small curved red arrow in the empty gap between the two poses shows the direction of movement. Both poses share the same scale and the same floor line. No text, no logo, no tattoos, no jewelry, no other objects.
```

**Bản nữ (Lan)**: dùng đúng lệnh trên, chỉ thay câu mô tả người:
```
... The same woman from the reference images (Vietnamese, late 20s, naturally fit build, neat ponytail, charcoal sports bra, black athletic shorts, light grey training shoes) appears twice side by side, shown from {view}. ...
```
Mẹo: tạo bản nam trước, rồi đưa thêm ảnh bản nam vào làm tham chiếu bố cục khi tạo bản nữ ("same composition, same camera angle, same equipment position").

**Kiểm từng ảnh trước khi dùng:** đúng tư thế bắt đầu và kết thúc; đủ 5 ngón tay; tạ nằm đúng trong tay; lưng, gối, khuỷu đúng kỹ thuật (lưng thẳng khi gập hông, gối không chụm vào trong); hai người trong ảnh cùng là một nhân vật; khuôn mặt giống ảnh mẫu.

## 3. Lệnh tạo video (Flow → Frames to Video, `Veo 3.1 - Lite`, 720p, 4 giây)
- Lấy cặp khung Start/End bằng `tools/export_flow_keyframes.py` như 50 bài cũ, rồi tạo video từ hai khung đó.
- Lệnh video mới (thay câu manơcanh trong `build_prompt()`):
```
Smooth, slow, controlled fitness demonstration video of the same {man|woman} performing one clean repetition from the start frame to the end frame with correct form. Keep the face, outfit and body identical to the frames. Feet and equipment stay planted. Locked static camera, plain warm cream studio background, realistic motion and anatomy, no text, no arrows, no camera movement.
```
- Bài giữ tĩnh (`plank`, `plank-nghieng`, `hollow-hold`, `treo-xa-co-vai`...) dùng câu "holding a rock-steady isometric position with gentle natural breathing" thay cho "performing one clean repetition".
- Video có mặt hoặc tay bị biến dạng, đổi người giữa chừng, tạ xuyên qua tay: **tạo lại**, không dùng.
- Mỗi video nên dưới **600 KB**. Lớn hơn thì nén lại (ví dụ `ffmpeg -crf 30`, bỏ tiếng).

## 4. Danh sách 43 bài mới
Cột **Đầu → Cuối** viết sẵn tiếng Anh để dán vào `{start}` và `{end}`. `view`: `side` = nhìn ngang, `3/4` = chéo ba phần tư, `front` = chính diện.

### 4.1 Tay không (16 bài)
| # | slug | Tên | Nhóm | Cơ | pattern · level · impact | view | Đầu → Cuối |
|---|---|---|---|---|---|---|---|
| 1 | `hit-dat-tua-ban` | Hít đất tựa bàn | Đẩy | Ngực, Vai trước, Tay sau | horizontal_push · 1 · low | side | hands on the edge of a low bench, arms straight, body in a straight inclined line → chest lowered to the bench edge, elbows at 45° |
| 2 | `hit-dat-chong-goi` | Hít đất chống gối | Đẩy | Ngực, Vai trước, Tay sau | horizontal_push · 1 · low | side | knees on a mat, arms straight, straight line from knees to head → chest lowered close to the floor, elbows at 45° |
| 3 | `squat-tay-khong` | Squat tay không | Chân | Đùi trước, Mông | squat · 1 · low | 3/4 | standing tall, feet shoulder-width, arms forward → deep squat with thighs parallel to the floor, arms extended forward |
| 4 | `lunge-lui` | Lunge lùi | Chân | Đùi trước, Mông | lunge · 1 · low | side | standing tall, hands on hips → one leg stepped back, both knees at 90°, back knee just above the floor |
| 5 | `cau-mong` | Cầu mông | Chân | Mông, Đùi sau | glute_bridge · 1 · low | side | lying on the back on a mat, knees bent, feet flat → hips lifted, straight line from knees to shoulders |
| 6 | `cau-mong-1-chan` | Cầu mông 1 chân | Chân | Mông, Đùi sau | glute_bridge · 2 · low | side | lying on the back, one foot flat, other leg extended straight → hips lifted on one leg, extended leg in line with the thigh |
| 7 | `da-chan-sau` | Đá chân sau tư thế bò | Mông | Mông | glute_iso · 1 · low | side | on all fours on a mat → one leg lifted back with the knee bent 90°, sole facing the ceiling, thigh parallel to the floor |
| 8 | `nang-chan-nam-nghieng` | Nâng chân nằm nghiêng | Mông | Mông nhỡ | hip_abduction · 1 · low | front | lying on the side on a mat, legs straight and stacked, head on the lower arm → top leg raised about 45° |
| 9 | `mo-hong-nam-nghieng` | Mở hông nằm nghiêng | Mông | Mông nhỡ | hip_abduction · 1 · low | front | lying on the side, knees bent 45°, feet together → top knee opened up like a clamshell, feet still touching |
| 10 | `superman` | Superman | Kéo | Lưng dưới, Mông | back_ext · 1 · low | side | lying face down, arms extended forward → arms, chest and legs lifted off the floor |
| 11 | `bird-dog` | Bird dog | Bụng | Cơ lõi, Lưng dưới | core_anti_rot · 1 · low | side | on all fours on a mat → one arm and the opposite leg extended straight, parallel to the floor |
| 12 | `buoc-chan-sang-ngang` | Bước chân sang ngang | Circuit | Toàn thân | conditioning · 1 · low | front | standing, feet together, arms down → one foot stepped out to the side, both arms raised overhead |
| 13 | `burpee-buoc` | Burpee bước lùi | Circuit | Toàn thân | conditioning · 2 · low | side | standing tall → high plank after stepping the feet back one at a time |
| 14 | `squat-nhay` | Squat nhảy | Circuit | Đùi trước, Mông, Bắp chân | conditioning · 2 · **high** | 3/4 | deep squat, arms swung back → jumping in the air, feet off the floor, arms up |
| 15 | `dap-xe-tren-khong` | Đạp xe trên không | Bụng | Liên sườn, Bụng | core_rot · 2 · low | 3/4 | lying on the back, hands behind the head, knees bent 90° in the air → one elbow twisting to the opposite knee, other leg extended |
| 16 | `da-chan-luan-phien` | Đá chân luân phiên | Bụng | Bụng dưới | core_flex · 2 · low | side | lying on the back, hands under the hips, straight legs lifted a little off the floor → one leg higher and one lower in a scissor motion |

### 4.2 Tạ đơn (7 bài)
| # | slug | Tên | Nhóm | Cơ | pattern · level · requires | ratio | view | Đầu → Cuối |
|---|---|---|---|---|---|---|---|---|
| 17 | `sumo-squat-om-ta` | Sumo squat ôm tạ | Chân | Đùi trong, Mông, Đùi trước | squat · 1 · dumbbell | 0,18 | front | wide stance, toes out, one dumbbell held vertically with both hands between the legs → deep squat, dumbbell close to the floor, chest up |
| 18 | `lunge-lui-om-ta` | Lunge lùi ôm tạ | Chân | Đùi trước, Mông | lunge · 2 · dumbbell | 0,12 | side | standing, dumbbell held at the chest (goblet) → reverse lunge, both knees 90° |
| 19 | `buoc-len-ghe-om-ta` | Bước lên ghế ôm tạ | Chân | Đùi trước, Mông | lunge · 2 · dumbbell, bench | 0,10 | side | one foot on a sturdy low bench, dumbbell at the chest → standing tall on the bench on that leg, other knee raised |
| 20 | `rdl-1-chan` | RDL 1 chân tạ đơn | Chân | Đùi sau, Mông | hinge · 3 · dumbbell | 0,12 | side | standing on one leg, dumbbell in the opposite hand → torso hinged parallel to the floor, free leg extended straight back, dumbbell near the shin |
| 21 | `cau-mong-om-ta` | Cầu mông ôm tạ | Chân | Mông, Đùi sau | glute_bridge · 1 · dumbbell | 0,20 | side | lying on the back on a mat, knees bent, dumbbell resting on the hips → hips lifted, straight line knees to shoulders |
| 22 | `xach-ta-di-bo` | Xách tạ đi bộ 1 bên | Bụng | Cơ lõi, Liên sườn, Cẳng tay | core_anti_lat · 1 · dumbbell | 0,20 | front | standing tall, a dumbbell in one hand at the side → mid walking step, torso still upright and level |
| 23 | `cheo-ta-cui-nguoi-2-qua` | Chèo tạ cúi người 2 quả | Kéo | Xô, Lưng giữa, Tay trước | horizontal_pull · 2 · dumbbell_pair | 0,15 | side | torso hinged 45°, two dumbbells hanging under the shoulders → both dumbbells rowed to the lower ribs, elbows back |

### 4.3 Dây kháng lực (3 bài)
| # | slug | Tên | Nhóm | Cơ | pattern · level · requires | view | Đầu → Cuối |
|---|---|---|---|---|---|---|---|
| 24 | `keo-day-ngoi` | Kéo dây ngồi | Kéo | Xô, Lưng giữa, Tay trước | horizontal_pull · 1 · band, mat | side | sitting on a mat with legs straight, band looped around the feet, arms straight forward → elbows pulled back, hands at the waist |
| 25 | `tach-day-truoc-nguc` | Tách dây trước ngực | Kéo | Vai sau, Lưng giữa | rear_delt · 1 · band | front | standing, arms straight forward at shoulder height holding the band → arms spread wide, band touching the chest |
| 26 | `di-ngang-voi-day` | Đi ngang với dây | Mông | Mông nhỡ, Mông | hip_abduction · 1 · band | front | small loop band above the knees, half squat, feet hip-width → wide side step in the same half squat |

### 4.4 Xà đơn (4 bài)
| # | slug | Tên | Nhóm | Cơ | pattern · level · requires | kind | view | Đầu → Cuối |
|---|---|---|---|---|---|---|---|---|
| 27 | `treo-xa-co-vai` | Treo xà co vai | Kéo | Xô, Lưng trên, Cẳng tay | vertical_pull · 1 · pullup_bar | rep | side | hanging from the bar with straight arms, shoulders relaxed up → arms still straight, shoulder blades pulled down, chest slightly up |
| 28 | `keo-xa-am` | Kéo xà âm | Kéo | Xô, Tay trước | vertical_pull · 2 · pullup_bar | rep | side | chin above the bar, elbows bent → lowered slowly to straight arms |
| 29 | `hit-xa` | Hít xà | Kéo | Xô, Tay trước, Lưng giữa | vertical_pull · 3 · pullup_bar | rep | side | dead hang, overhand grip → chin over the bar |
| 30 | `nang-goi-treo-xa` | Nâng gối treo xà | Bụng | Bụng dưới, Cơ lõi | core_flex · 2 · pullup_bar | rep | side | hanging from the bar with straight legs → knees raised to hip height |

### 4.5 Bổ sung để lấp chỗ trống (13 bài)
Claude rà theo dụng cụ: người chỉ tập tay không chưa có bài đẩy vai, bắp chân, gập hông; người có dây kháng lực chưa có bài tay, vai, mông. Các bài dưới lấp những chỗ đó.

| # | slug | Tên | Nhóm | Cơ | pattern · level · impact · requires | view | Đầu → Cuối |
|---|---|---|---|---|---|---|---|
| 31 | `hit-dat-pike` | Hít đất pike | Đẩy | Vai trước, Tay sau | vertical_push · 2 · low · — | side | hips high in an inverted V, hands and feet on the floor, arms straight → elbows bent, top of the head lowered close to the floor between the hands |
| 32 | `nhon-bap-chan-tay-khong` | Nhón bắp chân tay không | Chân | Bắp chân | calf · 1 · low · — | side | standing tall, feet hip-width, one hand lightly touching a wall → up on the toes, heels high |
| 33 | `gap-hong-tay-khong` | Gập hông tay không | Chân | Đùi sau, Mông, Lưng dưới | hinge · 1 · low · — | side | standing tall, hands crossed on the chest, knees soft → hips pushed back, flat back hinged nearly parallel to the floor |
| 34 | `lunge-cheo-sau` | Lunge chéo sau | Chân | Mông, Mông nhỡ, Đùi trước | lunge · 2 · low · — | front | standing tall, hands on hips → one leg stepped diagonally behind the other (curtsy), both knees bent |
| 35 | `lunge-ngang` | Lunge ngang | Chân | Đùi trong, Mông, Đùi trước | lunge · 2 · low · — | front | standing with feet together, hands clasped at the chest → wide step to one side, that knee bent and hips back, other leg straight |
| 36 | `buoc-nang-goi` | Bước nâng gối tại chỗ | Circuit | Toàn thân, Cơ lõi | conditioning · 1 · low · — | side | standing tall, arms bent at the sides → marching in place, one knee raised to hip height, opposite arm forward |
| 37 | `chay-nang-goi` | Chạy nâng gối cao | Circuit | Toàn thân, Đùi trước | conditioning · 2 · **high** · — | side | running in place, one knee driven up to hip height → the other knee up, both feet briefly off the floor |
| 38 | `cuon-tay-voi-day` | Cuốn tay với dây | Tay | Tay trước | biceps · 1 · low · band | front | standing on the band, arms straight down holding the handles → elbows bent, hands curled up to the shoulders, elbows at the sides |
| 39 | `duoi-tay-sau-voi-day` | Duỗi tay sau với dây | Tay | Tay sau | triceps · 1 · low · band | side | standing on the band, both hands behind the head, elbows bent and pointing up → arms extended straight overhead |
| 40 | `nang-vai-ngang-voi-day` | Nâng vai ngang với dây | Tay | Vai giữa | lateral_delt · 1 · low · band | front | standing on the band, arms down at the sides holding the ends → arms raised out to the sides to shoulder height, elbows soft |
| 41 | `day-vai-voi-day` | Đẩy vai với dây | Đẩy | Vai trước, Tay sau | vertical_push · 1 · low · band | front | standing on the band, hands at shoulder height, elbows bent → arms pressed straight overhead |
| 42 | `da-chan-sau-voi-day` | Đá chân sau với dây | Mông | Mông | glute_iso · 2 · low · band, mat | side | on all fours on a mat, band looped around one foot and held under the hands → that leg kicked straight back to hip height |
| 43 | `day-nguc-tren-ghe-2-qua` | Đẩy ngực trên ghế 2 quả | Đẩy | Ngực, Vai trước, Tay sau | horizontal_push · 2 · low · dumbbell_pair, bench | side | lying on a flat bench, two dumbbells pressed up over the chest → dumbbells lowered to chest level, elbows at 45° |

Bài 43 có `start_ratio` 0,13 (mỗi tay). Các bài 31–42 không có tạ nên `start_ratio: null`.

Chuỗi dễ → khó (điền `easier` / `harder` trong `catalog.json`):
- Hít đất → Hít đất pike (cho ô đẩy vai khi không có tạ, không phải bài khó hơn của ô đẩy ngực)
- Nhón bắp chân tay không → Nhón bắp chân 1 chân
- Gập hông tay không → RDL ôm 1 quả
- Lunge lùi → Lunge chéo sau; Squat tay không → Lunge ngang
- Bước nâng gối tại chỗ → Chạy nâng gối cao
- Floor press 2 quả → Đẩy ngực trên ghế 2 quả
- Hít đất tựa bàn → Hít đất chống gối → Hít đất → Hít đất kim cương
- Squat tay không → Goblet squat → Bulgarian split squat (ôm tạ)
- Cầu mông → Cầu mông 1 chân; Cầu mông → Cầu mông ôm tạ → Hip thrust tạ đơn
- Lunge lùi → Lunge lùi ôm tạ → Bước lên ghế ôm tạ
- RDL ôm 1 quả → RDL 1 chân tạ đơn
- Treo xà co vai → Kéo xà âm → Hít xà
- Nâng chân co gối → Nâng gối treo xà

## 5. Cách làm cho từng bài
1. Tạo ảnh bản nam trong Flow theo mục 2 (kèm ảnh mẫu nhân vật Huy), chọn ảnh đúng tư thế nhất và qua được phần "Kiểm từng ảnh" ở mục 2.
2. Lưu PNG, chạy `tools/optimize_images.py` ra `app/img/exercises/<slug>.webp`.
3. Chạy `tools/analyze_poses.py` để điền `pose` (khung hai tư thế, vùng mũi tên) vào `data/media.json`. Tool này viết cho manơcanh xám: thử trước trên 2–3 ảnh người thật, tách sai (do áo, giày, tóc) thì chỉnh ngưỡng màu nền trong tool trước khi chạy hàng loạt.
4. `tools/export_flow_keyframes.py --slugs <slug>` ra cặp khung Start/End, rồi tạo video theo mục 3, lưu `app/video/exercises/<slug>.mp4`.
5. Làm bản nữ (nhân vật Lan) giống bước 1–4 nhưng lưu vào `app/img/exercises/f/<slug>.webp` và `app/video/exercises/f/<slug>.mp4`. `pose` của bản nữ ghi vào khóa `pose_f`.
6. Thêm mục vào `data/media.json` (`slug`, `img`, `video`, `img_f`, `video_f`, `pose`, `pose_f`, `muscles`, `group`, `equipment`, `cue`, `mistakes`) và `data/catalog.json` (mục 3 bản thiết kế), rồi chạy `python tools/build_data.py`.
7. Lời dặn `cue` và lỗi hay gặp `mistakes` viết tiếng Việt ngắn gọn giống bài cũ.

Cần sửa nhỏ trong tool:
- `export_flow_keyframes.py` và `analyze_poses.py` thêm `--gender f` để đọc ảnh trong `f/` và ghi `pose_f`.
- `MUSCLE_EN` thêm `"Mông nhỡ": "gluteus medius"`, `"Đùi trong": "inner thighs"`.
- `build_data.py` đặt `ready` (bản nam đủ ảnh + video) và `ready_f` (bản nữ đủ ảnh + video) trong catalog.

## 6. App chọn ảnh, video theo giới tính
- `S.profile.gender === 'female'` và bài có `img_f` / `video_f` → dùng bản nữ, không có thì dùng bản nam.
- Nút "Tải sẵn ảnh 3D" đổi tên thành "Tải sẵn ảnh bài tập" và chỉ tải bộ ảnh của giới tính đang chọn.
- Thư viện Động tác thêm bộ lọc dụng cụ (Tay không · Tạ đơn · Dây · Xà đơn) và hiện huy hiệu "Mới" cho 43 bài mới.

## 7. Làm lại 50 bài cũ bằng người thật (bản nam + bản nữ)
Ảnh, video manơcanh hiện có vẫn dùng tạm cho tới khi bài đó có bản người thật. Bản nam mới **ghi đè đúng đường dẫn cũ** (`app/img/exercises/<slug>.webp`, `app/video/exercises/<slug>.mp4`), bản nữ lưu vào `f/`. Làm theo mục 5 cho từng bài, mỗi bài làm luôn cả nam lẫn nữ để không bị lệch kiểu giữa hai bản.

Thứ tự ưu tiên (bài hay được xếp vào lịch trước):
1. Thân dưới và mông: Goblet squat, Hip thrust tạ đơn, RDL ôm 1 quả, Bulgarian split squat (ôm tạ), Nhón bắp chân 1 chân, RDL tạ đòn, Hip thrust tạ đòn, Bulgarian split squat 2 quả.
2. Bụng: Plank, Plank nghiêng, Dead bug, Crunch, Nâng chân co gối, Nâng chân thẳng, Reverse crunch, Hollow hold, Plank chạm vai, Crunch ôm tạ, Russian twist, Chặt củi.
3. Thân trên tạ đơn 1 quả: các bài nhóm Đẩy, Kéo, Tay có `equipment: 1 quả tạ`.
4. Phần còn lại.

Khi cả 50 bài đã xong: xóa nhánh lệnh manơcanh trong `build_prompt()`, cập nhật `README.md` và `CLAUDE.md` (chỗ ghi "ảnh 3D", "Veo 3.1") cho đúng kiểu mới.
