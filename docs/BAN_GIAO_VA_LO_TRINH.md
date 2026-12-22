# Bàn giao & Lộ trình phát triển — Tập đến Tết 2027 (`tap-tai-nha`)

> File này là **sổ bàn giao sống** dùng chung giữa **Claude**, **Antigravity** và các AI coding agent khác. Trước khi bắt đầu làm việc mới, hãy đọc mục **Nhật ký bàn giao gần nhất**. Trước khi `git push`, hãy cập nhật thêm 1 mục ngắn vào đầu phần nhật ký.

---

## Nhật ký bàn giao gần nhất

### 2026-12-22 — `v2.4.0` (Antigravity bàn giao → Claude)
- **Commit code gần nhất:** `2a78c9a` trên `main` · Tag & Release: `v2.4.0`
- **Live PWA:** `https://anhle26-per.github.io/tap-tai-nha/` (Service Worker cache `tap-den-tet-v6`)
- **Đã xong:**
  - Trọn bộ **50/50 ảnh 3D `.webp`** (`0.58 MB`) và **50/50 video chuyển động 3D thật `.mp4`** (`720p`, `4 giây`, tổng **`17.86 MB`**) tạo từ Google Flow (`Veo 3.1 - Lite`).
  - Trình phát hợp nhất `app/pose_player.js` + `app/ui.js` (Play/Pause, tốc độ `0.5× / 1× / 1.5×`, thanh tua `0–100%`, chặn vuốt nhầm đổi ngày, chuyển nhanh `2 tư thế`, fallback HiDPI Canvas 60fps nếu thiếu video).
  - Sửa `app/sw.js` chỉ cache phản hồi HTTP `200` (tránh lỗi Cache API với `206 Partial Content` từ `<video>`).
  - Đã QA mobile `390×844` (0 console error, 0 lỗi HTTP ≥ 400); GitHub Pages & Release `v2.4.0` đều xanh.
- **Việc tiếp theo:** người dùng chưa thêm lịch Gym/Yoga; khi bắt đầu, làm theo lộ trình ở mục **Kế hoạch phát triển** bên dưới và [KIEN_TRUC_MO_RONG.md](KIEN_TRUC_MO_RONG.md).
- **Lưu ý nhỏ:** bài `Floor press 1 tay` ở khoảng `76%` quả tạ hơi mờ nhẹ do `Veo 3.1 - Lite` nội suy; có thể tạo lại riêng 1 clip nếu muốn.

---

## 1. Hiện trạng kỹ thuật (`v2.4.0`)

- **Repository:** `https://github.com/Anhle26-per/tap-tai-nha` (nhánh chính `main`)
- **Release mới nhất:** `https://github.com/Anhle26-per/tap-tai-nha/releases/tag/v2.4.0`
- **Stack:** Vanilla HTML/CSS/JS, offline-first PWA, **không cần bước build Node**.
- **Tự động hóa CI/CD:**
  - `.github/workflows/pages.yml`: tự đăng thư mục `app/` lên GitHub Pages mỗi lần đẩy lên `main`.
  - `.github/workflows/release.yml`: tự tạo/cập nhật GitHub Release mỗi lần đẩy annotated tag `v*`.
- **Các nhóm tính năng đã hoàn thiện:**
  - **Hôm nay & Giáo án 55 ngày (14/12/2026 – 06/02/2027):** 2 chế độ *1 quả tạ / Đủ dụng cụ*, tự gợi ý tăng tạ (double progression), vẽ SVG lắp bánh tạ hai đầu, tự tính 2 hiệp làm nóng `50% / 75%`, đánh dấu **Trái/Phải (`T / P`)** tự hoàn thành hiệp cho bài `per_side`, thanh tiến độ dính trên đầu (Sticky Bar), tự thu gọn bài đã xong, vuốt ngang đổi ngày.
  - **Thư viện 3D & Video:** tab `Động tác` lọc theo buổi/dụng cụ và tìm kiếm không dấu; đủ 50/50 ảnh `.webp` và 50/50 video `.mp4` thật.
  - **Đồng hồ tập luyện:** nghỉ giữa hiệp có tiếng bíp/rung, Cardio 40/20, Plank/Plank nghiêng/Hollow hold, giãn cơ 7 tư thế × 35s vòng tròn SVG, dẫn nhịp chậm `3-2-1`.
  - **Trợ lý bù buổi thông minh:** tự phát hiện buổi lỡ trong tuần, xem trước lịch 7 ngày để bù vào ngày nghỉ / ưu tiên thân trên & tay / đánh dấu *Nghỉ chủ động*, nút *"Không tập?"*.
  - **Theo dõi hằng ngày & Tiến độ:** đếm nhanh Đạm & Nước tự tick *Đủ đạm*, ghi chú buổi tập & RPE, vòng tròn tiến độ 55 ngày, thẻ *Tổng kết tuần này*, biểu đồ SVG cân nặng/vòng bụng có đường mục tiêu trước Tết, thêm ngày đo bất kỳ, ảnh 3 góc lưu cục bộ bằng IndexedDB + thanh trượt Before/After.
  - **Tiện ích PWA:** giao diện *Theo máy / Sáng / Tối* chống chớp trắng, xuất lịch nhắc giờ tập `.ics` (`app/ics.js`), sao lưu/khôi phục JSON kèm nhắc sao lưu sau 7 ngày.

---

## 2. Cấu trúc mã nguồn & luồng dữ liệu

| Đường dẫn | Vai trò |
|---|---|
| `app/` | Toàn bộ PWA tĩnh được deploy lên GitHub Pages |
| `app/index.html` | Khung HTML, script chống chớp Dark Mode, thứ tự nạp JS |
| `app/style.css` | Biến màu Light/Dark, layout mobile, hiệu ứng & micro-interactions |
| `app/ui.js` | Icon SVG, khung `renderPoseViewer`, progress ring SVG, pháo giấy Tết |
| `app/pose_player.js` | Trình phát video MP4 hợp nhất + fallback Canvas 60fps căn trục sàn |
| `app/programs.js` | Đăng ký chương trình (`tet-2027`, `gym`, `yoga`) và `EquipmentResolver` |
| `app/ics.js` | Sinh file lịch nhắc tập `.ics` (RFC 5545) |
| `app/app.js` | State, logic lịch/dời buổi, double progression, render 5 tab (`BLOCK_RENDERERS`) |
| `app/data.js` | Bundle dữ liệu gộp từ `data/*.json` — **không sửa tay** |
| `app/sw.js` | Service Worker chiến lược network-first (`CACHE = 'tap-den-tet-v6'`) |
| `app/img/exercises/` | 50 ảnh `.webp` (`800×450`, `0.58 MB`) |
| `app/video/exercises/` | 50 video `.mp4` (`720p`, `4s`, `17.86 MB`) |
| `data/*.json` | Nguồn chuẩn: `plan.json`, `exercises.json`, `weights.json`, `media.json` |
| `tools/build_data.py` | Gộp `data/*.json` thành `app/data.js` |
| `tools/optimize_images.py` | Cắt/nén ảnh nguồn sang `.webp` `800×450` |
| `tools/analyze_poses.py` | Phân tích 2 tư thế, khóa sàn, phát hiện mũi tên đỏ rời → ghi `pose` vào `media.json` |
| `tools/export_flow_keyframes.py` | Xuất cặp keyframe Start/End `1280×720` sạch (theo lô hoặc từng bài) cho Google Flow |
| `docs/KIEN_TRUC_MO_RONG.md` | Chi tiết schema mở rộng cho Gym (Nam/Nữ) và Yoga (Nam/Nữ) |

**Lưu trữ phía người dùng (100% cục bộ, không gửi lên mạng):**
- `localStorage` key: `tlt_state_v1` (phiên bản schema `v: 1`), `S.profile = { programId, gender, equipment, reminderTime }`.
- `IndexedDB` DB: `tlt_photos_v1` (ảnh tiến độ 3 góc).

---

## 3. Kế hoạch định hình phát triển tiếp theo

### Giai đoạn 1 — Mở rộng mục **Gym (Nam / Nữ)** thích nghi theo dụng cụ thiếu
- Bổ sung bộ chọn chương trình (*Tập tại nhà / Gym Nam / Gym Nữ*) và checklist dụng cụ thực tế (`barbell`, `dumbbells`, `bench`, `cable`, `pullup_bar`, `bands`, ...).
- Khi người dùng bỏ tick **bất kỳ 1 dụng cụ nào**, `EquipmentResolver.resolveExerciseVariant(block, ctx)` tự động đổi sang biến thể phù hợp hoặc tái phân bổ bài thay thế cùng nhóm cơ — vẫn giữ nguyên double progression, tính tạ và trợ lý bù buổi.
- Tách dữ liệu giáo án theo chương trình (ví dụ `data_gym.js` / nạp JSON theo `programId`) để không làm phình `app/data.js`.

### Giai đoạn 2 — Mở rộng mục **Yoga (Nam / Nữ)**
- Thêm block renderer `pose_hold` và `yoga_flow` vào `BLOCK_RENDERERS` (`app/app.js`).
- Tái sử dụng màn đếm ngược vòng tròn SVG (`startGuidedSequence`) kèm dẫn nhịp hít–thở, tự báo đổi bên trái/phải và gợi ý biến thể khi thiếu gạch/dây Yoga (`mat`, `block`, `strap`).

### Giai đoạn 3 — Quy trình sản xuất ảnh & video 3D cho bài mới
- Với bài **Gym/Yoga mới** (chưa có ảnh trên ổ cứng), có thể tạo **trực tiếp** trong Google Flow (`/image` → `/animate` với `Veo 3.1 - Lite`) giữ đồng nhất phong cách manơcanh xám nền kem + tô đỏ nhóm cơ mục tiêu rồi tải thẳng về repo.
- Cân nhắc thêm tùy chọn **tải cache offline chọn lọc theo chương trình** đang tập để giữ dung lượng nhẹ trên điện thoại khi số bài tăng lên.

---

## 4. Nguyên tắc bắt buộc khi phát triển & bàn giao

1. **Ngôn ngữ:** trao đổi người dùng và văn bản UI bằng **tiếng Việt**; tên biến/code bằng **tiếng Anh**.
2. **Dữ liệu nguồn:** sửa ở `data/*.json` rồi chạy `python tools/build_data.py` — tuyệt đối không sửa tay `app/data.js`.
3. **Tương thích ngược:** giữ nguyên `localStorage` key `tlt_state_v1` (`v: 1`) và `normalizeState()` để không mất dữ liệu hay hỏng file sao lưu JSON cũ.
4. **Service Worker:** mỗi khi thêm/sửa file trong `app/`, nâng đồng bộ `CACHE` trong `app/sw.js` và `CACHE_NAME` trong `app/app.js`, liệt kê đủ file mới trong `SHELL`, và **giữ nguyên điều kiện `res.ok && res.status === 200`** khi ghi cache.
5. **Kiểm thử trước khi phát hành:** chạy `node -c` cho toàn bộ file JS trong `app/` và QA mobile (`390×844`, 0 console error, 0 HTTP ≥ 400).
6. **Phát hành GitHub:** dùng annotated tag `vX.Y.Z` viết từ file UTF-8 (tránh lỗi font PowerShell 5.1) để `.github/workflows/release.yml` tự tạo Release đầy đủ ghi chú.
7. **Quyền riêng tư:** repo **public** — tuyệt đối không commit mật khẩu, API key, token, hay file sao lưu/số đo cá nhân (`excel/` đã được gitignore).
8. **Bàn giao 2 chiều:** sau khi hoàn tất mỗi đợt thay đổi, cập nhật mục **Nhật ký bàn giao gần nhất** ở đầu file này trước khi `git push`.
