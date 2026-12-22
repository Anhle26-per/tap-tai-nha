# Thiết kế bộ tạo lịch tập tùy biến (`v3.0`)

> Tài liệu do Claude viết để Antigravity làm theo. Phiếu giao việc tương ứng nằm trong `docs/BAN_GIAO_VA_LO_TRINH.md` (mục "Phiếu giao việc `v3.0`").
> Danh sách bài mới và lệnh tạo ảnh, video: `docs/BAI_TAP_MOI_VA_FLOW.md`.

## 1. Mục tiêu
- Người dùng tự tạo lịch tập **1 tháng / 3 tháng / 6 tháng / 1 năm**, thay cho giáo án cố định 55 ngày.
- Bài tập, số hiệp, số lần và mức tạ gợi ý thay đổi theo **giới tính, cân nặng, chiều cao, trình độ, mục tiêu, dụng cụ** và số buổi mỗi tuần.
- Lịch Tết (`tet-2027`, 14/12/2026–06/02/2027) **vẫn chạy như cũ**. Mặc định lịch mới bắt đầu **thứ 2, 08/02/2027**.
- Đợt này **chỉ làm tập tại nhà**. Gym và Yoga làm sau, nhưng mã dụng cụ và cấu trúc dữ liệu phải để sẵn chỗ.
- Mỗi bài có **ảnh và video riêng cho nam và nữ** (xem file bài tập mới). Bản nữ chưa có thì dùng tạm bản nam.

## 2. Thông số người dùng nhập (`params`)
```js
{
  name: 'Lịch 3 tháng sau Tết',      // người dùng sửa được
  startDate: '2027-02-08',           // luôn đẩy về thứ 2 gần nhất (từ hôm đó trở đi)
  weeks: 4 | 13 | 26 | 52,           // 1 / 3 / 6 / 12 tháng
  gender: 'male' | 'female',
  weightKg: Number, heightCm: Number,
  level: 'beginner' | 'novice' | 'intermediate',   // Mới tập / Dưới 1 năm / Trên 1 năm
  goal: 'fat_loss' | 'muscle' | 'fitness' | 'glutes',
  daysPerWeek: 3 | 4 | 5 | 6,
  trainingDays: [1, 3, 5],           // 0 = CN, 1 = T2 ... 6 = T7; độ dài = daysPerWeek
  minutes: 30 | 45 | 60,
  equipment: ['bodyweight', 'mat', 'dumbbell', 'dumbbell_pair', 'barbell', 'bench', 'band', 'pullup_bar'],
  maxDumbbellKg: 14.5,               // tạ đơn nặng nhất đang có
  age: Number | null,                // không bắt buộc
  limitations: ['knee', 'lower_back', 'shoulder', 'wrist'],  // chỗ đang đau, có thể rỗng
  focus: ['abs', 'arms'],            // tối đa 2: abs, chest, back, shoulders, arms, glutes, legs
  seed: Number                       // để tạo lại đúng y như cũ
}
```
- `trainingDays` mặc định: 3 buổi → T2, T4, T6; 4 buổi → T2, T3, T5, T6; 5 buổi → T2–T6; 6 buổi → T2–T7.
- `bodyweight` luôn có, không bỏ tick được.
- Mã dụng cụ Gym sau này (`cable`, `machine`, `rack`, `adjustable_bench`...) chỉ cần thêm vào danh sách, không đổi cấu trúc.

## 3. Thư viện bài (`data/catalog.json`)
Mỗi bài (cả 50 bài cũ lẫn bài mới) có thêm thẻ để bộ tạo lịch chọn được:
```json
"Goblet squat": {
  "pattern": "squat",
  "level": 1,
  "requires": ["dumbbell"],
  "impact": "low",
  "kind": "compound",
  "start_ratio": 0.18,
  "per_side": false,
  "harder": "Bulgarian split squat (ôm tạ)",
  "easier": "Squat tay không",
  "muscle_groups": { "primary": ["quads", "glutes"], "secondary": ["core"] },
  "stress": ["knee"]
}
```
- Khóa là **tên bài đúng như trong `media.json`**, để log và lịch sử tăng tạ của lịch Tết nối tiếp sang lịch mới.
- `pattern`: `horizontal_push`, `vertical_push`, `horizontal_pull`, `vertical_pull`, `squat`, `hinge`, `lunge`, `glute_bridge`, `hip_abduction`, `glute_iso`, `calf`, `biceps`, `triceps`, `lateral_delt`, `rear_delt`, `back_ext`, `core_anti_ext`, `core_anti_rot`, `core_rot`, `core_flex`, `core_anti_lat`, `conditioning`.
- `level`: 1 dễ, 2 vừa, 3 khó. `impact`: `low` / `high` (có bật nhảy). `kind`: `compound` / `isolation` / `core` / `conditioning`.
- `requires`: mã dụng cụ bắt buộc. Bài "Đủ dụng cụ" cũ dùng `dumbbell_pair` hoặc `barbell`.
- `start_ratio`: mức tạ gợi ý = tỉ lệ × cân nặng (cho nam mới tập). Bài tay không thì `null`. Bảng hệ số cho 50 bài cũ ở mục 10.
- `muscle_groups`: nhóm cơ để tính khối lượng tuần (mục 11.2). Mã nhóm: `chest`, `back`, `shoulders`, `biceps`, `triceps`, `quads`, `hamstrings`, `glutes`, `calves`, `abs`.
- `stress`: khớp chịu tải nhiều (`knee`, `lower_back`, `shoulder`, `wrist`), dùng cho mục 11.4.
- `ready`: **không ghi tay**. `build_data.py` tự đặt `true` khi có đủ ảnh và video bản nam trong `app/`. Bộ tạo lịch chỉ chọn bài `ready`.
- `build_data.py` gộp `catalog.json` vào `app/data.js` (giống `media.json`), và **báo lỗi** nếu có bài trong catalog mà không có trong media hoặc ngược lại.

## 4. Luật tạo lịch (`data/program_rules.json`)
Luật để ở dạng dữ liệu, sửa được mà không đụng code.

### 4.1 Chia buổi trong tuần
Mỗi buổi là một danh sách **ô** (`slot`). Mỗi ô ghi `pattern` cần lấy; ô có thể ghi nhiều pattern dạng `"vertical_pull|horizontal_pull"` (ưu tiên cái đầu nếu có dụng cụ).

| Số buổi | `fat_loss`, `muscle`, `fitness` | `glutes` |
|---|---|---|
| 3 | Toàn thân A · Toàn thân B · Toàn thân C | Mông + Chân A · Thân trên · Mông + Chân B |
| 4 | Thân trên A · Thân dưới A · Thân trên B · Thân dưới B | Mông · Thân trên · Chân sau + Mông · Thân trên + Bụng |
| 5 | Đẩy · Kéo · Chân · Thân trên · Cardio + Bụng | Mông · Thân trên · Chân · Thân trên · Mông + Cardio |
| 6 | Đẩy · Kéo · Chân · Đẩy · Kéo · Chân | Mông · Thân trên · Chân · Mông · Thân trên · Cardio + Bụng |

Ô mẫu (thứ tự = độ ưu tiên; buổi ngắn thì cắt từ cuối):
- Toàn thân A: `squat`, `horizontal_push`, `horizontal_pull`, `hinge`, `lateral_delt`, `core_anti_ext`
- Toàn thân B: `hinge`, `vertical_push`, `vertical_pull|horizontal_pull`, `lunge`, `biceps`, `core_rot`
- Toàn thân C: `lunge`, `horizontal_push`, `horizontal_pull`, `glute_bridge`, `triceps`, `core_flex`
- Thân trên A: `horizontal_push`, `horizontal_pull`, `vertical_push`, `rear_delt`, `biceps`, `triceps`, `core_anti_ext`
- Thân trên B: `vertical_pull|horizontal_pull`, `horizontal_push`, `lateral_delt`, `horizontal_pull`, `triceps`, `biceps`, `core_rot`
- Thân dưới A: `squat`, `hinge`, `lunge`, `glute_bridge`, `calf`, `core_flex`
- Thân dưới B: `hinge`, `lunge`, `squat`, `hip_abduction`, `core_anti_lat`, `core_anti_ext`
- Mông: `glute_bridge`, `hinge`, `lunge`, `hip_abduction`, `glute_iso`, `core_anti_ext`
- Chân sau + Mông: `hinge`, `glute_bridge`, `lunge`, `hip_abduction`, `calf`
- Đẩy, Kéo, Chân: theo đúng nhóm của lịch Tết hiện tại (`Đẩy` / `Kéo` / `Chân` trong `media.json`).
- Cardio + Bụng: 2–3 bài `conditioning` dạng vòng + 3 bài bụng khác pattern nhau.

### 4.2 Số ô theo thời lượng buổi
- 30 phút: 4 ô đầu. Mục tiêu `fat_loss` thì ô thứ 4 đổi thành vòng `conditioning` 6 phút.
- 45 phút: 5–6 ô. `fat_loss` có thêm vòng kết thúc 6–8 phút.
- 60 phút: tất cả các ô. `fat_loss` có vòng kết thúc 10 phút. Các mục tiêu khác có 1 vòng bụng.
- Khởi động 8–10 phút và giãn cơ 5 phút giữ như lịch Tết.

### 4.3 Hiệp, số lần, nghỉ
| Mục tiêu | Bài nhiều khớp (`compound`) | Bài đơn khớp, bụng |
|---|---|---|
| `fat_loss` | 3 × 12–15, nghỉ 60 s | 2–3 × 15–20, nghỉ 45 s |
| `muscle` | 4 × 8–12, nghỉ 90 s | 3 × 10–15, nghỉ 60 s |
| `fitness` | 3 × 10–12, nghỉ 75 s | 3 × 12–15, nghỉ 60 s |
| `glutes` | phần thân dưới 4 × 10–15, nghỉ 75 s; thân trên 3 × 10–12 | 3 × 15–20, nghỉ 45 s |

- `beginner`: bớt 1 hiệp ở 2 tuần đầu tiên của lịch.
- Bài tay không không có số lần trên (`amrap_leave_in_reserve`) thì giữ kiểu "chừa 2 lần" như lịch Tết.
- Tăng tạ: giữ nguyên **double progression** đang có (`docs/QUY_TAC_TAP.md`, bảng nấc trong `weights.json`).

### 4.4 Chu kỳ 4 tuần
- Mỗi 4 tuần là một chu kỳ: tuần 1 làm quen, tuần 2–3 tăng dần, **tuần 4 giảm tải** (mỗi bài bớt 1 hiệp, giữ mức tạ, bỏ vòng kết thúc).
- Lịch 1 tháng (4 tuần): **không** có tuần giảm tải; tuần 4 là "tuần kiểm tra" (ghi lại số lần tối đa ở hiệp cuối).
- Tuần cuối của mọi lịch cũng là tuần kiểm tra.
- **Đổi bài phụ mỗi 8 tuần** (một "khối"). Bài chính (`compound` đầu buổi) giữ nguyên cả lịch để thấy tạ tăng; chỉ đổi khi người dùng lên trình (mục 4.6).
- Lịch dài có tên giai đoạn để hiện trên màn Hôm nay và Lịch:
  - 13 tuần: Nền tảng (1–4) · Tăng tiến (5–8) · Bứt phá (9–13)
  - 26 tuần: thêm Định hình (14–26)
  - 52 tuần: Nền tảng (1–8) · Tăng cơ (9–20) · Sức mạnh (21–32) · Định hình (33–44) · Hoàn thiện (45–52)

### 4.5 Chọn bài cho từng ô
Với mỗi ô, lọc bài trong catalog:
1. `ready === true`, đủ `requires` trong `equipment`, đúng `pattern`.
2. Không quá trình độ: `level <= ` (beginner 1 · novice 2 · intermediate 3). Khối đầu tiên của `beginner` chỉ lấy `level 1` nếu có.
3. Quy tắc theo cơ thể (mục 5).
4. Không trùng bài đã chọn trong cùng buổi. Trong cùng tuần, tránh lặp bài phụ nếu còn bài khác.
5. Chấm điểm và chọn điểm cao nhất; hòa thì dùng `seed` để chọn (hàm random có seed, ví dụ `mulberry32`):
   - có tạ (khi người dùng có tạ) +2, `level` đúng bằng trình độ +1;
   - `gender === 'female'` và `pattern` thuộc `glute_bridge`, `hip_abduction`, `glute_iso`, `lunge`: +1;
   - mục tiêu `glutes` và bài thân dưới: +2; mục tiêu `muscle` và `compound`: +1;
   - đã dùng ở khối trước (với bài phụ): −3, để đổi bài.
6. Không có bài nào hợp thì bỏ ô đó và ghi vào `warnings` để màn xem trước báo cho người dùng (ví dụ "Chưa có xà đơn nên thay kéo xà bằng chèo tạ").

### 4.6 Lên trình bài tay không
- Đầu mỗi khối 8 tuần, với bài có `harder`: nếu **2 buổi gần nhất** của bài đó đều đạt số lần trên ở mọi hiệp (hoặc hơn 15 lần với kiểu "chừa 2 lần"), khối mới dùng bài `harder`.
- Ngược lại, nếu 2 buổi gần nhất không đạt số lần dưới mà bài có `easier`, khối mới dùng bài `easier`.
- Chỉ đổi khi người dùng đã có log. Không có log thì giữ nguyên.

## 5. Tùy biến theo cân nặng, chiều cao, giới tính
- **BMI** = cân / (cao/100)². Chỉ dùng để chọn bài và gợi ý, **không hiện như một lời phán xét**.
  - BMI ≥ 30: bỏ bài `impact: 'high'`; ô `horizontal_push` khối đầu dùng "Hít đất tựa bàn"; cardio dùng bài bước, không nhảy.
  - 27,5 ≤ BMI < 30: khối đầu tiên không dùng bài `impact: 'high'`.
  - BMI < 18,5 mà chọn `fat_loss`: màn xem trước gợi ý nhẹ "Nên chọn Tăng cơ hoặc Khỏe và giữ dáng", vẫn cho giữ.
- **Mức tạ gợi ý** cho bài có `start_ratio`:
  - `kg = start_ratio × weightKg × gender_factor × level_factor`
  - `gender_factor`: nam 1; nữ 0,6 với bài thân trên, 0,8 với bài thân dưới (`squat`, `hinge`, `lunge`, `glute_bridge`, `calf`).
  - `level_factor`: beginner 1 · novice 1,15 · intermediate 1,3.
  - Làm tròn **xuống** nấc gần nhất trong `weights.json` và không vượt `maxDumbbellKg`. Nếu đã chạm `maxDumbbellKg` thì ghi "dùng tạ nặng nhất, làm chậm 3 giây lúc hạ".
  - Hiện là "Gợi ý thử: 10 kg. Hiệp đầu thấy nặng quá thì giảm 1 nấc". **Log thật luôn thắng gợi ý**: bài đã có log (kể cả từ lịch Tết) thì dùng mức tạ từ log như hiện nay.
- **Đạm và nước** (gợi ý khi tạo lịch, người dùng sửa được trong Thêm):
  - Nếu **BMI ≥ 27,5**, tính đạm theo **cân tham chiếu** = `25 × (chiều cao m)²` (không tính theo cân thật); ngược lại tính theo cân thật.
  - Đạm = cân (hoặc cân tham chiếu) × (2,0 nếu `fat_loss`; 1,8 nếu `muscle` hoặc `glutes`; 1,6 nếu `fitness`), làm tròn 5 g. (Ví dụ Nam 95 kg / 170 cm giảm mỡ → khoảng 145 g.)
  - Nước = **cân thật** × 35 ml, làm tròn 250 ml.
- **Mục tiêu cân** (placeholder ô mục tiêu ở Tiến độ, thay số cố định `vd: 54`):
  - `fat_loss`: cân − 0,25 kg × số tuần, không giảm quá 8 % cân hiện tại.
  - `muscle`: cân + 0,15 kg × số tuần.
  - `fitness`, `glutes`: giữ cân hiện tại.
- **Cân lại mỗi 4 tuần**: đầu mỗi chu kỳ, màn Hôm nay nhắc ghi số đo. Có cân mới thì tính lại đạm, nước và mức tạ gợi ý cho bài **chưa có log**. **Không** tạo lại lịch.

## 6. Lưu dữ liệu (giữ `tlt_state_v1`, `v: 1`)
```js
S.programs = {
  activeId: 'tet-2027' | '<id>',
  items: {
    '<id>': {
      id, name, createdAt, genVersion: 1,
      params,                                   // như mục 2
      blocks: [                                 // mỗi khối 8 tuần, bài đã chọn
        { fromWeek: 1, picks: { 'Toàn thân A': ['Goblet squat', 'Hít đất', ...], ... } }
      ],
      warnings: []
    }
  }
}
```
- **Không lưu từng ngày**: ngày được dựng lại từ `params` + `blocks` + số tuần. Lịch 52 tuần chỉ tốn vài KB.
- `blocks` được tạo **một lần khi bấm "Bắt đầu lịch này"** và chỉ thêm khối mới khi tới tuần đầu của khối đó (để mục 4.6 dùng được log thật). Thêm bài mới vào catalog **không làm đổi** các khối đã chọn.
- `normalizeState()` thêm mặc định `programs: { activeId: 'tet-2027', items: {} }`. File sao lưu cũ không có `programs` vẫn nhập được.
- `S.profile` thêm `weightKg`, `heightCm`, `level` (chỉ nằm trên điện thoại, như mọi dữ liệu khác).
- `S.logs`, `S.moves`, `S.skipped` giữ theo ngày như cũ, dùng chung cho mọi lịch.

## 7. Thay đổi trong code
- File mới `app/generator.js`: **chỉ hàm thuần**, không đụng DOM hay `localStorage`, gắn vào `window.Generator` (giống `programs.js`). Hàm chính:
  - `createProgram(params, catalog, rules, logs) → { blocks, warnings }`
  - `buildDay(program, date, catalog, rules) → day | null`: trả **đúng cấu trúc một ngày trong `plan.json`** (`session`, `title`, `phase`, `week`, `blocks` có `one_dumbbell` / `full_kit`...). Nhờ vậy `BLOCK_RENDERERS`, bộ đếm, màn Hôm nay dùng lại được mà không viết lại.
    - Người có cả `dumbbell` và `dumbbell_pair`/`barbell`: `one_dumbbell` lấy bài 1 quả, `full_kit` lấy bài đủ dụng cụ cùng pattern. Người chỉ có một loại thì hai chế độ giống nhau và **ẩn nút đổi chế độ**.
  - `startWeightHint(name, params, catalog, weights) → string | null`
  - `nutritionTargets(params) → { proteinG, waterMl }`
- `app/app.js`:
  - Thêm `getDay(date)`: lịch đang chọn là lịch tự tạo và `date` nằm trong khoảng của nó thì gọi `Generator.buildDay`, không thì dùng `DAY_BY_DATE` của lịch Tết; ngoài cả hai thì `null`. Thay **mọi chỗ** đọc `DAY_BY_DATE[...]` trực tiếp (hiện có khoảng 21 chỗ) bằng `getDay`.
  - `PLAN_START`, `PLAN_END`, `inPlan()`, `TET` dùng cho tính toán lịch đổi thành hàm theo lịch đang chọn (`activeRange()`). Vòng tròn đếm ngược Tết chỉ hiện khi đang ở lịch Tết.
  - `shiftOnce`, `buildWeekPlan`, `buildRecoveryOptions` dùng `getDay` và `activeRange()`. `NO_TRAIN_DATES` chỉ áp dụng cho lịch Tết.
  - Màn Lịch: lịch dài hơn 8 tuần thì xem **theo tháng**, có nút tháng trước / tháng sau, ô ngày tô màu như hiện tại, ghi tên giai đoạn ở đầu tháng.
  - `ICS.downloadWorkoutICS`: với lịch tự tạo, chỉ nhắc vào `trainingDays` (dùng `BYDAY`), hết hạn ở ngày cuối lịch.
- `app/sw.js`: thêm `generator.js` vào `SHELL`, nâng cache.

## 8. Giao diện
- **Thêm → "Tạo lịch tập mới"** (và banner ở màn Hôm nay từ 07/02/2027, hoặc khi người dùng đang ở ngày ngoài mọi lịch).
- Trình hướng dẫn 4 bước, mỗi bước một màn, có nút Quay lại:
  1. **Về bạn**: Nam / Nữ, cân (kg), cao (cm), tuổi (không bắt buộc), trình độ, chỗ đang đau (gối · lưng dưới · vai · cổ tay, có thể bỏ trống). Điền sẵn từ `S.profile` và số đo gần nhất trong `S.measures`.
  2. **Mục tiêu**: 4 thẻ (Giảm mỡ, có cơ bụng · Tăng cơ, lên dáng · Khỏe và giữ dáng · Mông đùi săn chắc), vùng muốn ưu tiên (tối đa 2), thời lượng 1 / 3 / 6 / 12 tháng, ngày bắt đầu.
  3. **Lịch tuần**: số buổi 3–6, chọn thứ trong tuần (số thứ chọn phải bằng số buổi), thời gian mỗi buổi 30 / 45 / 60 phút.
  4. **Dụng cụ**: tick các dụng cụ, ô "Tạ đơn nặng nhất (kg)".
- **Màn xem trước**: tên lịch (sửa được), ngày bắt đầu → kết thúc, các giai đoạn, **tuần 1 mẫu** (dùng `renderWeekPreview` có sẵn), danh sách bài theo buổi kèm ảnh nhỏ, đạm và nước gợi ý, các `warnings`. Nút **"Bắt đầu lịch này"** và **"Đổi bài khác"** (đổi `seed`).
- **Thêm → "Lịch của tôi"**: danh sách lịch đã tạo và lịch Tết, lịch đang dùng có dấu, nút Dùng lịch này / Đổi tên / Xóa (`confirm`, chỉ xóa lịch, **không xóa log**).
- Giữ tông màu, phông, thẻ, nút, sheet hiện tại; mobile 390×844 trước tiên.

## 9. Kiểm thử bắt buộc: `tools/test_generator.js`
Chạy bằng `node tools/test_generator.js`, không cần cài gói. Nạp `app/data.js` và `app/generator.js` bằng `vm`, tạo lịch cho **mọi tổ hợp**: 2 giới tính × 4 mục tiêu × 4 thời lượng × 4 số buổi × 3 bộ dụng cụ (chỉ tay không · 1 quả tạ · đủ dụng cụ + ghế + dây + xà) × BMI 20 và 31. Mỗi lịch phải:
1. Đúng `daysPerWeek` buổi mỗi tuần, chỉ rơi vào `trainingDays`; ngày khác là Nghỉ.
2. Không có bài thiếu dụng cụ, bài chưa `ready`, hay bài `impact: 'high'` khi BMI ≥ 30.
3. Tuần giảm tải đúng vị trí (4, 8, 12...; không có ở lịch 4 tuần), hiệp ít hơn tuần trước 1.
4. Mỗi 2 tuần có đủ đẩy, kéo, chân (`squat` hoặc `hinge` hoặc `lunge`) và bụng.
5. Cùng `params` và `seed` thì ra **đúng y** kết quả (so JSON).
6. `buildDay` trả cấu trúc đủ các trường mà `app.js` đọc (`session`, `title`, `blocks[].type`, `one_dumbbell.name`, `sets`...).
7. Ngày cuối lịch = `startDate + weeks × 7 − 1`.
8. Khối lượng tuần (tuần thường, không tính tuần giảm tải) của từng nhóm cơ nằm trong khoảng mục 11.2; nhóm ưu tiên cao hơn nhóm khác cùng loại.
9. Không có nhóm cơ nào bị tập nặng (≥ 4 hiệp) **hai ngày liền**; bài `impact: 'high'` không quá 2 buổi mỗi tuần và không liền nhau; mỗi tuần có ít nhất 1 ngày nghỉ hẳn.
10. Tổng hiệp kéo ≥ tổng hiệp đẩy trong tuần (tính `back` + vai sau so với `chest` + vai trước).
11. Thời gian ước tính mỗi buổi (mục 11.3) nằm trong `minutes` ± 5 phút.
12. Có `limitations` thì không có bài nào mang `stress` tương ứng; bài trong `S.profile.excluded` không bao giờ xuất hiện.
13. Thử 3 người cùng mọi lựa chọn trừ cơ thể (Nam 55 kg/170 cm · Nam 100 kg/170 cm · Nữ 50 kg/155 cm): mức tạ gợi ý, bài hít đất và bài xà khởi điểm phải khác nhau đúng như mục 5 và 11.5.
In ra số lịch đã thử và số lỗi; có lỗi thì thoát mã 1. Thêm bước này vào phần "Kiểm thử" trong sổ bàn giao.

## 10. Hệ số `start_ratio` cho bài cũ
Lấy từ gợi ý tạ khởi điểm đang có trong `plan.json` (nam mới tập). Bài không có trong bảng: tay không thì `null`; bài 2 quả thì lấy hệ số bài 1 quả tương ứng × 0,85 (mỗi tay).

| Bài | Hệ số | Bài | Hệ số |
|---|---|---|---|
| Floor press 1 tay | 0,15 | Chèo tạ 1 tay | 0,20 |
| Đẩy vai 1 tay | 0,11 | Pullover nằm sàn | 0,13 |
| Nâng vai ngang 1 tay | 0,05 | Bay vai sau 1 tay | 0,045 |
| Duỗi tay sau qua đầu | 0,12 | Cuốn tay 1 tay | 0,11 |
| Goblet squat | 0,18 | Cuốn búa 1 tay | 0,12 |
| RDL ôm 1 quả | 0,20 | Đẩy vai Arnold 1 tay | 0,09 |
| Bulgarian split squat (ôm tạ) | 0,10 | Nâng tạ trước mặt | 0,08 |
| Hip thrust tạ đơn | 0,24 | Cuốn tay tập trung | 0,09 |
| Nhón bắp chân 1 chân | 0,14 | Kickback tay sau | 0,05 |

Bài tạ đòn (`RDL tạ đòn`, `Hip thrust tạ đòn`, `Cuốn tạ đòn`, `Chèo tạ đòn cúi người`): hệ số bài tạ đơn tương ứng × 1,6, làm tròn nấc tạ đòn.

## 11. Phân bổ hợp lý & cá nhân hóa sâu (bổ sung theo yêu cầu người dùng)
> Người dùng nhấn mạnh: lịch phải **phân bổ hợp lý** và **tùy theo cân nặng, chiều cao và lựa chọn của từng người**. Các luật dưới đây là bắt buộc, có kiểm thử ở mục 9 (từ ý 8 trở đi).

### 11.1 Xếp buổi vào các ngày trong tuần
- Sau khi có danh sách buổi (mục 4.1), xếp vào `trainingDays` sao cho **các buổi cùng vùng cách nhau xa nhất** (ví dụ 4 buổi T2, T3, T5, T6 → Thân trên · Thân dưới · Thân trên · Thân dưới; buổi Cardio + Bụng đặt **giữa** hai buổi chân).
- Một nhóm cơ đã tập nặng (≥ 4 hiệp) thì hôm sau nhóm đó tối đa 2 hiệp nhẹ. Lịch Toàn thân mà người dùng chọn 3 ngày liền nhau: buổi giữa đổi sang thiên thân trên + bụng, bớt chân.
- Tuần tối thiểu 1 ngày nghỉ hẳn: trình hướng dẫn **không cho chọn 7 ngày**. Chọn từ 4 ngày liền nhau trở lên thì báo nhẹ "Nên xen 1 ngày nghỉ để cơ hồi phục" và gợi ý bộ ngày tốt hơn (vẫn cho giữ).
- Thân dưới nặng tối đa 2 buổi mỗi tuần (mục tiêu `glutes` được 3 buổi, có ngày nghỉ xen giữa). Bài `impact: 'high'` tối đa 2 buổi mỗi tuần, không liền nhau.
- Trong buổi: bài nhiều khớp trước, bài đơn khớp sau, bụng gần cuối, vòng `conditioning` cuối cùng. Bài cùng nhóm cơ không đứng liền nhau trừ khi là superset có chủ ý.

### 11.2 Khối lượng mỗi nhóm cơ mỗi tuần
Đếm hiệp: nhóm `primary` tính 1 hiệp, `secondary` tính 0,5.

| Trình độ | Nhóm bình thường | Nhóm ưu tiên (`focus`) | Mục tiêu `glutes`: mông + đùi sau |
|---|---|---|---|
| beginner | 6–10 | 9–12 | 9–14 |
| novice | 8–14 | 12–16 | 12–18 |
| intermediate | 10–16 | 14–20 | 14–20 |

- `abs` theo bảng như nhóm khác; mục tiêu `fat_loss` cộng 2 hiệp bụng mỗi tuần.
- Sau khi chọn bài, chỉnh số hiệp mỗi bài trong khoảng 2–5 để đưa từng nhóm vào khoảng: thiếu thì thêm hiệp cho bài của nhóm đó (ưu tiên bài đơn khớp), thừa thì bớt. Không đủ chỗ thì ghi `warnings`.
- Tổng hiệp kéo (lưng + vai sau) ≥ tổng hiệp đẩy (ngực + vai trước), để vai khỏe và dáng thẳng.

### 11.3 Ước tính thời gian buổi
- Mỗi hiệp = thời gian làm (số lần trên × 3 giây; bài `per_side` nhân 2; bài giữ tĩnh lấy số giây) + thời gian nghỉ. Mỗi bài thêm 60 giây chuẩn bị. Cộng khởi động 8 phút, giãn cơ 5 phút, vòng kết thúc nếu có.
- Dài hơn `minutes` + 5: bớt hiệp bài đơn khớp ngoài nhóm ưu tiên, rồi bỏ ô cuối. Ngắn hơn `minutes` − 5: thêm 1 hiệp cho nhóm ưu tiên hoặc thêm ô tiếp theo trong mẫu.
- Hiện thời gian ước tính trên thẻ buổi ("≈ 44 phút").

### 11.4 Chỗ đang đau, tuổi
- Mỗi `limitations` loại các bài có `stress` tương ứng, thay bằng bài cùng `pattern` không có `stress` đó:
  - `knee`: bỏ nhảy, lunge sâu, Bulgarian; ưu tiên cầu mông, gập hông, squat nông.
  - `lower_back`: bỏ gập hông có tạ nặng, chèo cúi người; ưu tiên cầu mông, chèo tựa ghế, bird dog.
  - `shoulder`: bỏ đẩy qua đầu, hít đất pike, chống đẩy ghế, pullover; ưu tiên floor press, dây kháng lực.
  - `wrist`: bỏ hít đất và plank chống tay; thay plank cẳng tay, floor press.
- Có `limitations` thì màn xem trước ghi: "Lịch đã tránh các bài nặng cho [gối]. Đau tăng khi tập thì dừng bài đó và nên đi khám."
- `age ≥ 50`: không có bài `impact: 'high'`, khởi động 12 phút, nghỉ giữa hiệp +15 giây. `age < 18`: trình độ tối đa `novice`, mức tạ gợi ý × 0,8, không có tuần kiểm tra tối đa.

### 11.5 Cân nặng và chiều cao ảnh hưởng tới đâu
Chiều cao chỉ dùng để tính BMI cùng cân nặng; app **không** đoán gì khác từ chiều cao. Cụ thể:
- **Bài dùng sức nặng cơ thể** (hít đất, xà): người càng nặng so với chiều cao thì bắt đầu ở bài dễ hơn.
  - Hít đất khởi điểm: BMI ≥ 30 → Hít đất tựa bàn; BMI ≥ 25 hoặc nữ mới tập → Hít đất chống gối; còn lại → Hít đất.
  - Xà đơn khởi điểm: BMI ≥ 27,5 hoặc cân ≥ 85 kg → Treo xà co vai; mới tập → Kéo xà âm; trên 1 năm và BMI < 25 → Hít xà.
- **Bài có tạ**: mức tạ gợi ý theo cân (mục 5).
- **Cardio và bước chân** (thói quen "8.000 bước" đổi thành mục tiêu riêng):
  - `fat_loss`: 8.000–10.000 bước; BMI ≥ 30 bắt đầu 6.000 bước, mỗi tuần +500 tới 10.000.
  - Mục tiêu khác: 7.000–8.000 bước.
  - Tổng phút cardio mỗi tuần (gồm vòng kết thúc và buổi Cardio): `fat_loss` 90–150 · `fitness` 60–90 · `glutes` 45–75 · `muscle` 30–60.
- **Tốc độ đổi cân an toàn**: người dùng tự nhập cân mục tiêu mà cần giảm hơn 1 % cân mỗi tuần (hoặc tăng hơn 0,5 %) thì báo "Mục tiêu hơi gấp, nên đặt khoảng X kg" (X theo mục 5).

### 11.6 Lựa chọn riêng của từng người
- **Đổi bài**: ở màn xem trước và màn Hôm nay, mỗi bài có nút "Đổi bài" → hiện các bài cùng `pattern`, đủ dụng cụ, hợp trình độ và chỗ đau. Chọn xong lưu vào `program.overrides[blockIndex][session][slotIndex] = name`, áp dụng cho cả khối 8 tuần.
- **Không muốn tập bài này nữa**: lưu vào `S.profile.excluded` (danh sách tên bài); mọi khối và lịch sau không chọn lại.
- **Đổi ngày tập giữa chừng**: "Lịch của tôi → Đổi ngày tập" cho chọn lại `trainingDays`, áp dụng **từ tuần sau**; ngày đã tập và log giữ nguyên.
- **Đổi dụng cụ, chỗ đau, vùng ưu tiên giữa chừng**: áp dụng từ khối kế tiếp; muốn ngay thì nút "Áp dụng từ tuần sau" tạo lại các khối chưa tới.
- Mọi lựa chọn trên đều đi qua lại các luật 11.1–11.5 và bước chỉnh khối lượng.

### 11.7 Lưu thêm
- `params` thêm `age`, `limitations`, `focus` (mục 2). `program` thêm `overrides: {}`. `S.profile` thêm `excluded: []`, `stepsTarget`.
- `normalizeState()` đặt mặc định cho các trường mới; file sao lưu cũ vẫn nhập được.
