# CLAUDE.md: Tập cùng Tin (`tap-tai-nha`)

Hãy trả lời người dùng bằng **tiếng Việt**. Tên biến và code dùng tiếng Anh.

> **Đọc đầu tiên mỗi phiên mới:** [docs/BAN_GIAO_VA_LO_TRINH.md](docs/BAN_GIAO_VA_LO_TRINH.md) (trạng thái mới nhất, nhật ký bàn giao 2 chiều giữa Claude & Antigravity, cấu trúc file, lộ trình **Gym/Yoga** và quy tắc bắt buộc).

## Trạng thái hiện tại (`v2.4.0`)
- App đã hoàn thiện và live tại `https://anhle26-per.github.io/tap-tai-nha/` (offline-first PWA, HTML/CSS/JS thuần, không cần build Node).
- **Động tác nào cũng có video, đủ nam và nữ** (474 video, 61 MB): `app/video/exercises/` (165 nam, 165 nữ ở `f/`), `app/video/yoga/` (72 nam, 72 nữ ở `f/`). Ảnh ở `app/img/exercises/`, `app/img/yoga/`. Thêm bài mới thì phải có đủ ảnh, video cả hai bản và lời huấn luyện viên. Hình cho circuit và giãn cơ khai báo ở `data/demos.json`.
- **Huấn luyện viên giọng nói:** giọng thu sẵn nam và nữ miền Nam, hô khớp nhịp video. Kịch bản ở `app/coach.js`, bộ phát ở `app/voice.js`, tiếng ở `app/audio/`; lời ở `data/coach.json` (Việt) và `data/coach_en.json` (Anh). `app/coach_data*.js`, `app/voice_data.js` là tệp sinh ra, không sửa tay. Cài đặt ở `S.coach`, ngôn ngữ ở `S.coach.lang`. Thêm bài hoặc sửa lời thì phải thu lại bằng `tools/voice/` và `node tools/test_voice.js` phải 0 lỗi.
- **Giao diện (v29):** tập ở màn `#train` (mỗi lúc một bài, `TRN`, `trainSync()`), trang Hôm nay chỉ là danh sách. Một màu nhấn `--cta`; video, ảnh được nhân màu lên nền `--room`, ảnh nhỏ bọc trong `<i class="pic">`. Đừng quay lại kiểu mỗi buổi một màu.
- **Nhạc nền:** `app/music.js`, `app/audio/music/` (CC0), cài đặt ở `S.music`, kiểm bằng `node tools/test_music.js`.
- **Tập nhanh và thành tích:** `app/quick.js` (xếp buổi 5, 10, 15 phút), `app/wins.js` (kỷ lục, huy hiệu, thử thách tuần), kiểm bằng `node tools/test_quick.js`.
- **Khởi động có dẫn:** `app/warmup.js` (`WARM.build`), nối ở `warmPlan()` trong `app/app.js`; kiểm bằng `node tools/test_warmup.js`. Huy hiệu là tấm `app/img/badges.webp`, tạo bằng `tools/art/badges.py`, thứ tự phải khớp `BADGES` trong `app/wins.js`.
- **Món ăn, tổng kết, nhóm bạn:** `app/food.js`, `WINS.nextPlan/gains` cùng `chapterSheet()` trong `app/app.js`, `app/circle.js`; kiểm bằng `node tools/test_social.js`. Nhóm bạn đang ẩn (`circles: false` trong `app/account_config.js`), chỉ bật sau khi đăng `firebase/firestore.rules` mới và `node tools/live_account.js nhom` 0 lỗi.
- **Hướng dẫn người mới:** `app/guide.js` (`TOURS`, `FAQ`), trạng thái `S.guide`. Đổi tên lớp, dời nút hay đổi tính năng thì sửa nơi chỉ và lời trong tệp này.
- **Lịch đang dùng (`S.programs.activeId`):** `'none'` là chưa chọn lịch (mặc định của người mới, không trang nào được hiện bài tập), `'tet-2027'` là lịch Tết làm sẵn, còn lại là id lịch tự tạo. Hỏi bằng `noPlan()`, `tetOn(date)`, `tetUsed()`, đừng mặc định là lịch Tết.
- **Linh thú tên Tin** (trước là Lân), người dùng đổi được tên ở Thêm (`buddyName()`).
- **Kiểm thử e2e:** `node tools/e2e/run.js [man-hinh,huong-dan,tap,lich,theo-doi,tai-khoan]`; sửa giao diện hay luồng nào thì chạy lại tệp của luồng đó, phải 0 hỏng. Thêm tính năng thì thêm ca.
- Kiến trúc mở rộng cho **Gym (Nam/Nữ)** và **Yoga (Nam/Nữ)** đã đặt sẵn tại `app/programs.js` (`EquipmentResolver`) và `BLOCK_RENDERERS` trong `app/app.js` — xem chi tiết ở [docs/KIEN_TRUC_MO_RONG.md](docs/KIEN_TRUC_MO_RONG.md).

## Bối cảnh giáo án 55 ngày (14/12/2026 – 06/02/2027)
- Trọng tâm **thân trên, tay và bụng**; chân vừa phải 1 buổi/tuần.
- 2 chế độ dụng cụ theo ngày: **1 quả tạ** (tối đa 14,5 kg) và **Đủ dụng cụ** (2 quả tạ + tạ đòn).
- Bối cảnh gốc: `docs/BOI_CANH.md`. Quy tắc tập & tăng tạ: `docs/QUY_TAC_TAP.md`.

## Quy tắc cốt lõi
1. **Dữ liệu nguồn:** sửa trong `data/*.json` rồi chạy `python tools/build_data.py` để sinh lại `app/data.js` (**không sửa tay `app/data.js`**).
2. **Tương thích ngược:** giữ nguyên `localStorage` key `tlt_state_v1` (`v: 1`) và `normalizeState()`.
3. **Service Worker:** khi thêm/sửa file trong `app/`, nâng đồng bộ `CACHE` trong `app/sw.js` & `CACHE_NAME` trong `app/app.js`, giữ điều kiện `res.ok && res.status === 200` khi ghi cache.
4. **Kiểm thử & Bảo mật:** chạy `node -c` cho các file JS và QA mobile `390×844` trước khi gắn tag release `v*`; không commit secrets hoặc dữ liệu cá nhân (repo **public**).
5. **Bàn giao 2 chiều:** trước mỗi lần `git push`, hãy cập nhật mục **Nhật ký bàn giao gần nhất** ở đầu file `docs/BAN_GIAO_VA_LO_TRINH.md` để AI tiếp theo đọc được ngay sau khi `git pull`.
