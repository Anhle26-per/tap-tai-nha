# Bài tập mới & lệnh tạo ảnh, video 3D (Google Flow)

> Tài liệu do Claude viết để Antigravity làm theo. Đi kèm `docs/THIET_KE_BO_TAO_LICH.md`.
> Mục tiêu: thư viện đủ bài để bộ tạo lịch xếp được cho người chỉ tập tay không, có dây kháng lực, có xà đơn, và cho mục tiêu mông đùi. Mỗi bài có **bản nam và bản nữ**.

## 1. Phong cách phải giữ giống 50 bài cũ
- Ảnh ngang 16:9, **hai tư thế đặt cạnh nhau**: bên trái là tư thế bắt đầu, bên phải là tư thế cuối. Cùng kích thước, cùng một đường sàn.
- Manơcanh 3D màu xám, mặt trơn không có nét mặt, đi chân trần. Nền kem ấm `#f7f3ed`, bóng đổ nhẹ.
- Nhóm cơ chính tô **đỏ** có thớ cơ, phần còn lại xám. Một mũi tên cong nhỏ màu đỏ chỉ hướng chuyển động, đặt ở **rãnh giữa** hai tư thế (để `export_flow_keyframes.py` xóa được).
- Tạ đơn lục giác màu đen; ghế gỗ tối thấp; thảm tập xám; dây kháng lực màu đen; xà đơn kim loại xám đen.
- Không chữ, không logo, không đồ vật khác.
- **Bản nam**: quần short thể thao đen, ngực trần (giống ảnh cũ).
- **Bản nữ**: dáng nữ, tóc búi gọn cùng chất liệu xám, áo bra thể thao đen và quần short thể thao đen. Góc nhìn, bố cục, ánh sáng **y hệt bản nam cùng bài**, để hai bản như một bộ.

## 2. Lệnh tạo ảnh (Google Flow `/image`)
Thay `{...}` bằng thông tin từng bài ở mục 4.

**Bản nam**
```
3D fitness instructional illustration, 16:9, clean warm cream studio background (#f7f3ed) with a soft floor shadow. Two figures of the same smooth grey anatomical male mannequin with a featureless face, barefoot, wearing black athletic shorts, shown from {view}. LEFT figure: start position — {start}. RIGHT figure: end position — {end}. The {muscles_en} are highlighted in red with visible muscle fibers; every other body part stays plain matte grey. Equipment: {equipment_en}. One small curved red arrow in the empty gap between the two figures shows the direction of movement. Both figures share the same scale and the same floor line. No text, no logo, no other objects.
```

**Bản nữ**: dùng đúng lệnh trên, chỉ thay câu mô tả người:
```
... Two figures of the same smooth grey anatomical female mannequin with a featureless face and hair in a neat bun of the same grey material, barefoot, wearing a black sports bra and black athletic shorts, shown from {view}. ...
```
Mẹo: tạo bản nam trước, rồi đưa ảnh bản nam vào Flow làm ảnh tham chiếu khi tạo bản nữ ("same composition, same camera angle, same equipment position").

## 3. Lệnh tạo video (Flow → Frames to Video, `Veo 3.1 - Lite`, 720p, 4 giây)
- Lấy cặp khung Start/End bằng `tools/export_flow_keyframes.py` như 50 bài cũ.
- Lệnh: dùng hàm `build_prompt()` có sẵn. Bản nữ thay `grey anatomical mannequin` bằng `grey anatomical female mannequin with hair in a neat bun`.
- Bài giữ tĩnh (`kind: hold` ở bảng dưới) dùng nhánh lệnh "isometric" như `plank`.
- Mỗi video nên dưới **600 KB**. Lớn hơn thì nén lại (ví dụ `ffmpeg -crf 30`, bỏ tiếng).

## 4. Danh sách 30 bài mới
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

Chuỗi dễ → khó (điền `easier` / `harder` trong `catalog.json`):
- Hít đất tựa bàn → Hít đất chống gối → Hít đất → Hít đất kim cương
- Squat tay không → Goblet squat → Bulgarian split squat (ôm tạ)
- Cầu mông → Cầu mông 1 chân; Cầu mông → Cầu mông ôm tạ → Hip thrust tạ đơn
- Lunge lùi → Lunge lùi ôm tạ → Bước lên ghế ôm tạ
- RDL ôm 1 quả → RDL 1 chân tạ đơn
- Treo xà co vai → Kéo xà âm → Hít xà
- Nâng chân co gối → Nâng gối treo xà

## 5. Cách làm cho từng bài
1. Tạo ảnh bản nam trong Flow theo mục 2, chọn ảnh đúng tư thế nhất. Kiểm: đúng tư thế bắt đầu, kết thúc; cơ tô đỏ đúng; không thừa ngón tay hay tạ.
2. Lưu PNG, chạy `tools/optimize_images.py` ra `app/img/exercises/<slug>.webp`.
3. Chạy `tools/analyze_poses.py` để điền `pose` (khung hai tư thế, vùng mũi tên) vào `data/media.json`.
4. `tools/export_flow_keyframes.py --slugs <slug>` ra cặp khung Start/End, rồi tạo video theo mục 3, lưu `app/video/exercises/<slug>.mp4`.
5. Làm bản nữ giống bước 1–4 nhưng lưu vào `app/img/exercises/f/<slug>.webp` và `app/video/exercises/f/<slug>.mp4`. `pose` của bản nữ ghi vào khóa `pose_f`.
6. Thêm mục vào `data/media.json` (`slug`, `img`, `video`, `img_f`, `video_f`, `pose`, `pose_f`, `muscles`, `group`, `equipment`, `cue`, `mistakes`) và `data/catalog.json` (mục 3 bản thiết kế), rồi chạy `python tools/build_data.py`.
7. Lời dặn `cue` và lỗi hay gặp `mistakes` viết tiếng Việt ngắn gọn giống bài cũ.

Cần sửa nhỏ trong tool:
- `export_flow_keyframes.py` và `analyze_poses.py` thêm `--gender f` để đọc ảnh trong `f/` và ghi `pose_f`.
- `MUSCLE_EN` thêm `"Mông nhỡ": "gluteus medius"`, `"Đùi trong": "inner thighs"`.
- `build_data.py` đặt `ready` (bản nam đủ ảnh + video) và `ready_f` (bản nữ đủ ảnh + video) trong catalog.

## 6. App chọn ảnh, video theo giới tính
- `S.profile.gender === 'female'` và bài có `img_f` / `video_f` → dùng bản nữ, không có thì dùng bản nam.
- Nút "Tải sẵn ảnh 3D" chỉ tải bộ ảnh của giới tính đang chọn.
- Thư viện Động tác thêm bộ lọc dụng cụ (Tay không · Tạ đơn · Dây · Xà đơn) và hiện huy hiệu "Mới" cho 30 bài mới.

## 7. Bản nữ cho 50 bài cũ
Làm theo mục 5 bước 5 cho từng bài cũ. Ưu tiên theo thứ tự dưới (bài nữ hay được xếp vào lịch trước):
1. Thân dưới và mông: Goblet squat, Hip thrust tạ đơn, RDL ôm 1 quả, Bulgarian split squat (ôm tạ), Nhón bắp chân 1 chân, RDL tạ đòn, Hip thrust tạ đòn, Bulgarian split squat 2 quả.
2. Bụng: Plank, Plank nghiêng, Dead bug, Crunch, Nâng chân co gối, Nâng chân thẳng, Reverse crunch, Hollow hold, Plank chạm vai, Crunch ôm tạ, Russian twist, Chặt củi.
3. Thân trên tạ đơn 1 quả: các bài nhóm Đẩy, Kéo, Tay có `equipment: 1 quả tạ`.
4. Phần còn lại.
