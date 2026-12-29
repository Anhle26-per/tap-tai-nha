# Khuôn chung cho Gym và Yoga (nam, nữ)

> Nhiều phiên làm song song, nên ai cũng phải theo đúng khuôn này. Cần đổi khuôn thì báo phiên chính, không tự đổi.

## 1. Ai sửa file nào (không sửa file của phiên khác)
| Phần | File được sửa |
|---|---|
| Gym (nội dung + bộ tạo lịch) | `data/catalog.json`, `data/media.json`, `data/program_rules.json`, `app/generator.js`, bảng `BY_NAME`/`BY_PATTERN` trong `app/buddy.js`, `tools/test_gym.js`, `tools/test_generator.js` |
| Yoga (nội dung + bộ tạo lịch) | `data/yoga.json`, `app/yoga.js`, `tools/test_yoga.js` |
| Giao diện | `app/app.js`, `app/style.css`, `app/index.html`, `app/programs.js` |
| Hình | thêm file trong `app/img/exercises/`, `app/img/exercises/f/`, `app/img/yoga/`, `app/img/yoga/f/`, `assets/` |
| Phiên chính | `app/data.js`, `app/sw.js`, `tools/build_data.py`, `README.md`, `docs/`, gộp nhánh |

- `app/data.js` là file sinh ra: cứ chạy `PYTHONIOENCODING=utf-8 python tools/build_data.py` để thử, nhưng **đừng commit** nó (`git checkout app/data.js` trước khi commit).
- Commit trên nhánh của mình, **không push**, không gắn tag, không nâng cache.
- Giữ `localStorage` `tlt_state_v1` (`v: 1`). Lịch tại nhà và lịch Tết phải chạy y như cũ.
- Repo public: không ghi số đo, email hay thông tin riêng của người dùng vào code, dữ liệu thử, ghi chú hay lời commit.

## 2. Gym
- Bài gym nằm chung `catalog.json`/`media.json`, có `"place": "gym"`. Danh sách 46 bài và `slug` đã chốt.
- Lịch gym: `params.place = 'gym'`; không có `place` là lịch tại nhà. `isEligible` đã chặn bài gym lọt vào lịch nhà.
- Dụng cụ gym: mã trong `program_rules.json` → `gymEquipmentLabels`, cộng các mã cũ (`dumbbell`, `dumbbell_pair`, `barbell`, `bench`, `band`, `pullup_bar`, `mat`). Thiếu bất kỳ dụng cụ nào thì lịch tự đổi bài.
- `program_rules.json` → `gymPresets`: `[{ id, label, equipment: [...] }]` (đủ máy, phòng nhỏ, chỉ tạ tự do) để giao diện hiện nút chọn nhanh.
- `createProgram`, `buildDay`, `swapCandidates`... giữ nguyên chữ ký. Ngày gym trả đúng cấu trúc ngày hiện tại; `one_dumbbell` và `full_kit` giống nhau để giao diện ẩn nút đổi chế độ.
- Hàm mới `Generator.weightStep(name, kg, params, catalog, weights)` → `{ next, prev }` (số kg hoặc `null`): nấc tăng, giảm tạ của bài đó ở nơi đang tập.
- Bài gym chưa có hình vẫn được xếp lịch; giao diện hiện chữ hướng dẫn (`cue`, `mistakes`) thay hình.

## 3. Yoga
`APP_DATA.yoga = { propLabels, goalLabels, poses }`. Tên 42 tư thế và `slug` đã chốt. `build_data.py` tự gắn `img`, `video`, `img_f`, `video_f` khi có file.

```js
Yoga.normalizeParams(raw) → params
params = { kind: 'yoga', name, startDate, weeks: 4|13|26|52, gender, level: 'beginner'|'novice'|'intermediate'|'advanced',
  goal: 'flexibility'|'strength'|'relax'|'back_care', daysPerWeek: 2..6, trainingDays: [0..6], minutes: 15|20|30|45|60,
  props: ['mat','block','strap','bolster','chair'], limitations: ['knee','lower_back','shoulder','wrist','neck'],
  cycleCare: bool, pregnant: bool, age, weightKg, heightCm, seed }
Yoga.createProgram(raw, yogaData) → { kind: 'yoga', params, endDate, blocks, warnings }
Yoga.buildDay(program, date, yogaData) → day | null      // null = ngoài lịch
Yoga.quickSession(raw, yogaData) → day                   // một buổi lẻ, không cần lịch
day = { date, week, phase, kind: 'yoga', session: 'Yoga'|'Nghỉ', title, blocks: [block] }
block = { type: 'yoga_flow', part: 'breath'|'warmup'|'flow'|'peak'|'cooldown', title, text, minutes, steps: [step] }
step = { kind: 'work'|'rest', pose, side: null|'left'|'right', name, secs, meta, cue, breath: { in, out }, prop: null | { id, text } }
```
- `step` đưa thẳng được vào `startGuidedSequence` (dùng `kind, secs, name, meta`); `pose` là khóa trong `poses`, `name` là chữ hiện ra.
- Lịch yoga lưu chung `S.programs.items`, có `kind: 'yoga'`. Lịch cũ không có `kind` là lịch tập tạ.
- `pregnant: true`: không xếp lịch thường, chỉ trả `warnings` khuyên tập theo người hướng dẫn và ý kiến bác sĩ, `blocks: []`.

## 4. Hình
- WebP ngang 800×450, nền kem `#f7f3ed`, đúng hai nhân vật mẫu trong `assets/flow_refs/` (nam và nữ). Mô tả phong cách: `docs/BAI_TAP_MOI_VA_FLOW.md` mục 1–2.
- Gym: hai tư thế cạnh nhau (bắt đầu, kết thúc). Yoga: một tư thế duy nhất, thấy trọn người.
- Đường dẫn: `app/img/exercises/<slug>.webp`, bản nữ `app/img/exercises/f/<slug>.webp`; yoga `app/img/yoga/<slug>.webp`, bản nữ `app/img/yoga/f/<slug>.webp`.
