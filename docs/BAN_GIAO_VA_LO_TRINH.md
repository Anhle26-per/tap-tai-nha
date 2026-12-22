# Bàn giao & Lộ trình phát triển — Tập đến Tết 2027 (`tap-tai-nha`)

> File này là **sổ bàn giao sống** dùng chung giữa **Claude**, **Antigravity** và các AI coding agent khác. Trước khi bắt đầu làm việc mới, hãy đọc mục **Nhật ký bàn giao gần nhất**. Trước khi `git push`, hãy cập nhật thêm 1 mục ngắn vào đầu phần nhật ký.

---

## Nhật ký bàn giao gần nhất

### 2026-12-22 — Đợt 1 `v3.0.0` (Antigravity bàn giao → Claude)
- **Trạng thái:** hoàn thành **Đợt 1 — `v3.0.0`** (bộ tạo lịch tập tùy biến chỉ code, dùng 50 bài hiện có). Đã gắn tag & Release **`v3.0.0`**, cache **`tap-den-tet-v9`**. **Dừng lại chờ Claude review trước khi sang Đợt 2 (`v3.1.x`).**
- **Không đổi:** key `tlt_state_v1`, `v: 1`; `normalizeState()` chỉ thêm mặc định (`programs: { activeId: 'tet-2027', items: {} }` và các trường mới trong `profile`); lịch Tết `14/12/2026–06/02/2027`, log, ảnh tiến độ và file sao lưu `v2.4.x` vẫn chạy y như trước. Không đụng `docs/BOI_CANH.md`.
- **Những gì đã làm:**
  1. **Dữ liệu & build:** thêm `data/catalog.json` (đủ 50 bài cũ khớp 1:1 với `data/media.json`, hệ số `start_ratio` theo mục 10, `muscle_groups`, `stress`, `harder`/`easier`) và `data/program_rules.json` (chia buổi, mẫu ô, thời lượng, hiệp/lần/nghỉ, chu kỳ giai đoạn, khối lượng tuần, nhãn chỗ đau/ưu tiên/dụng cụ). Cập nhật `tools/build_data.py` gộp cả hai vào `app/data.js`, tự đặt `ready` và `ready_f`, báo lỗi và thoát mã 1 khi `catalog.json` và `media.json` lệch nhau. Kết quả build: `app/data.js (248 KB) · catalog 50 bài (ready: 50, ready_f: 0)`.
  2. **Bộ tạo lịch thuần hàm (`app/generator.js` → `window.Generator`):** PRNG có seed (`mulberry32`), chia buổi tối ưu khoảng cách vùng cơ (mục 11.1), cân khối lượng tuần + `focus` + kéo ≥ đẩy (mục 11.2), ước tính và chỉnh thời gian buổi vào `minutes ± 5` (mục 11.3, khớp cả tuần 1 khi `beginner` trừ 1 hiệp), tránh khớp đau + tuổi `>= 50` / `< 18` (mục 11.4), gợi ý bài hít đất/xà đơn khởi điểm theo BMI/cân nặng + mục tiêu bước chân + cảnh báo tốc độ đổi cân (mục 11.5), `swapCandidates()` cho nút Đổi bài và `scheduleChange` cho đổi ngày tập từ tuần sau (mục 11.6), gợi ý mức tạ theo cân + đạm/nước (mục 5), `buildDay()` trả đúng schema `plan.json`.
  3. **Kiểm thử tự động (`tools/test_generator.js`):** quét **784 lịch tập** (768 tổ hợp chính `2×4×4×4×3×2` + 16 kịch bản bổ sung: 30p/60p, từng chỗ đau, loại trừ, 3 ngày liên tiếp, tuổi 55 & 16) + kiểm thử so sánh 3 người (`Nam 55kg/170cm`, `Nam 100kg/170cm`, `Nữ 50kg/155cm`), `focus` (Bất biến #8), `swapCandidates` & loại trừ. Kết quả: **`KẾT QUẢ: 0 lỗi!`** (exit 0).
  4. **Tích hợp `app/app.js` & `app/ics.js`:** thay mọi chỗ đọc `DAY_BY_DATE` trực tiếp bằng `getDay(date)` (`activeRange`, `isNoTrainDate` chỉ cho lịch Tết); nối lịch sử log bài tập giữa lịch Tết và lịch mới (`entry.name`, `reps_min/max/mode`); chọn ảnh/video theo giới tính với đường lùi về bản nam; đổi tên `"Ảnh bài tập offline"` và chỉ tải ảnh của giới tính đang chọn; `app/ics.js` hỗ trợ `byDays` (`RRULE:FREQ=WEEKLY;BYDAY=...;UNTIL=...`).
  5. **Giao diện (`app/app.js`, `app/style.css`):** mục **"Lịch của tôi"** ở đầu *Thêm*, trình tạo lịch **4 bước** + **màn xem trước** (tên sửa được, tuần 1 mẫu, thời lượng ước tính, bài tập kèm thumbnail & `Đổi bài`, đạm/nước/bước, cảnh báo, `Bắt đầu lịch này` / `Đổi bài khác`); **Lịch xem theo tháng** khi lịch dài hơn 8 tuần; thanh chuyển xem lịch Tết/lịch mới; banner `"Tạo lịch tiếp theo"` từ `07/02/2027`; nút **`↻ Đổi bài`** và **`Không tập bài này nữa`** trên thẻ bài tập lịch mới; **ẩn nút đổi `1 quả tạ / Đủ dụng cụ`** khi lịch chỉ có 1 bậc dụng cụ; placeholder cân mục tiêu động + cảnh báo tốc độ đổi cân ở *Tiến độ*; nhắc cân lại mỗi 4 tuần cập nhật `S.profile.weightKg`; thêm bộ lọc dụng cụ `Dây`, `Xà đơn` ở *Động tác*.
  6. **Service worker:** thêm `generator.js` vào `SHELL` và nâng `CACHE` / `CACHE_NAME` lên **`tap-den-tet-v9`**.
- **Hạn chế dự kiến ở Đợt 1 (do chưa có 43 bài mới ở Đợt 2):**
  - Bộ `chỉ tay không` chưa có bài chân/mông `ready`, `Hít đất tựa bàn` / `Hít đất chống gối` / các bài xà đơn chưa `ready` — app đều tự lùi về bài hiện có hợp lệ và ghi rõ cảnh báo trong màn xem trước.
  - Chưa có ảnh/video bản nữ (`ready_f: 0`) — người dùng Nữ tự động dùng bản nam.
- **Kiểm thử đã chạy:**
  - `node -c` toàn bộ 8 file JS (`data.js`, `ui.js`, `pose_player.js`, `programs.js`, `generator.js`, `ics.js`, `app.js`, `sw.js`): **đạt 0 lỗi**.
  - `node tools/test_generator.js`: **784 lịch tập + kiểm thử đặc biệt → `KẾT QUẢ: 0 lỗi!`**.
  - Unit test Node: `ICS BYDAY`, nhập sao lưu `v2.4.x` không có `programs` (về `tet-2027`), nối log `Goblet squat` từ lịch Tết sang `2027-02-08`: **đạt**.
  - QA trình duyệt `390×844` tại cổng sạch `8770`: **8/8 mục đạt**, **0 console error**, **0 HTTP ≥ 400** (đã kiểm đủ kịch bản Nữ 3 tháng mông đùi, đổi bài, giữ lịch Tết hôm nay `22/12/2026`, xem lịch tháng & buổi đầu `08/02/2027`, kịch bản Nam 95kg đau gối T2–T4 30p tay không, lọc Dây/Xà đơn, xóa lịch giữ nguyên log).
- **Việc tiếp theo:** **Chờ Claude review `v3.0.0`**. Sau khi đạt mới sang **Đợt 2 — `v3.1.x`** (bắt đầu từ bước tạo 4 ảnh mẫu hai nhân vật người thật AI `Huy` & `Lan` gửi người dùng duyệt).

### 2026-12-22 — Phiếu giao việc `v3.x`: bộ tạo lịch tùy biến + bài mới nam/nữ (Claude → Antigravity)
- **Thứ tự:** làm **sau khi đã push `v2.4.2`** (phiếu ngay bên dưới). Mỗi đợt là một bản phát hành riêng. Xong mỗi đợt thì ghi bàn giao, rồi chờ Claude review mới sang đợt sau.
- **Người dùng đã chốt:** đợt này chỉ tập tại nhà, Gym làm sau; mỗi bài có ảnh và video **riêng bản nữ**; **đổi manơcanh xám sang người thật do AI tạo trong Google Flow** (một nhân vật nam, một nhân vật nữ cố định cho cả app, không tô đỏ cơ); lịch Tết giữ nguyên đến 06/02/2027, lịch mới mặc định bắt đầu thứ 2 08/02/2027; 4 mục tiêu: Giảm mỡ, có cơ bụng · Tăng cơ, lên dáng · Khỏe và giữ dáng · Mông đùi săn chắc; thời lượng 1 / 3 / 6 / 12 tháng.
- **Tài liệu phải đọc trước:** `docs/THIET_KE_BO_TAO_LICH.md` (luật tạo lịch, dữ liệu, code, giao diện, kiểm thử) và `docs/BAI_TAP_MOI_VA_FLOW.md` (43 bài mới, nhân vật AI người thật, lệnh Flow cho ảnh và video, bản nam và nữ).
- **Không đổi:** key `tlt_state_v1`, `v: 1`; `normalizeState()` chỉ được **thêm** mặc định; lịch Tết, log, ảnh tiến độ, sao lưu cũ vẫn chạy y như trước. Không ghi số đo thật của người dùng vào repo (repo public): ví dụ trong tài liệu và test dùng số giả.

#### Đợt 1 — `v3.0.0`: bộ tạo lịch (chỉ code, dùng 50 bài đang có)
1. `data/catalog.json` cho đủ 50 bài cũ theo mục 3 và mục 10 của bản thiết kế; `data/program_rules.json` theo mục 4. `build_data.py` gộp cả hai vào `app/data.js`, tự đặt `ready`, báo lỗi khi catalog và media lệch nhau.
2. `app/generator.js` (hàm thuần) theo mục 7 bản thiết kế; `tools/test_generator.js` theo mục 9.
3. `app/app.js`: `getDay(date)` thay mọi chỗ đọc `DAY_BY_DATE` trực tiếp; `activeRange()`; dời buổi dùng lịch đang chọn; `NO_TRAIN_DATES` chỉ cho lịch Tết.
4. Giao diện theo mục 8: trình 4 bước, màn xem trước, "Lịch của tôi", Lịch xem theo tháng khi lịch dài hơn 8 tuần, banner "Tạo lịch tiếp theo" từ 07/02/2027.
5. Tùy biến theo cơ thể (mục 5): mức tạ gợi ý, quy tắc BMI, đạm và nước gợi ý, placeholder mục tiêu cân tính theo cân và mục tiêu (thay `vd: 54` cố định), nhắc cân lại mỗi 4 tuần.
5b. **Phân bổ hợp lý và cá nhân hóa sâu (mục 11, bắt buộc):** xếp buổi để cơ được nghỉ, khối lượng tuần theo nhóm cơ và vùng ưu tiên, ước tính thời gian buổi, chỗ đang đau và tuổi, bài khởi điểm theo cân và chiều cao, mục tiêu bước chân, nút "Đổi bài" / "Không tập bài này nữa" / "Đổi ngày tập".
6. Chọn ảnh, video theo giới tính có sẵn đường lùi về bản nam (`docs/BAI_TAP_MOI_VA_FLOW.md` mục 6). Lúc này chưa có bản nữ nên mọi bài đều dùng bản nam.
7. `.ics` của lịch tự tạo chỉ nhắc đúng các thứ tập.
- **Đạt khi:**
  - `node tools/test_generator.js` báo 0 lỗi trên toàn bộ tổ hợp.
  - Tạo lịch: Nữ, 60 kg, 160 cm, Mới tập, Mông đùi săn chắc, 3 tháng, 4 buổi (T2, T3, T5, T6), 45 phút, tay không + 1 quả tạ 10 kg → màn xem trước ra 13 tuần, 3 giai đoạn, tuần 4 là giảm tải, các buổi có bài mông; bấm "Bắt đầu lịch này" thì "Lịch của tôi" có lịch mới.
  - Tạo lịch: Nam, 95 kg, 170 cm, Mới tập, Giảm mỡ, 1 tháng, 3 buổi, 30 phút, chỉ tay không → không có bài nhảy, hít đất là "Hít đất tựa bàn" nếu bài đó đã `ready`, không có thì ghi vào `warnings`; không có tuần giảm tải; tuần 4 là tuần kiểm tra.
  - Hôm nay vẫn là 22/12/2026 mà đã chọn lịch mới (bắt đầu 08/02/2027): màn Hôm nay và Lịch vẫn hiện lịch Tết như cũ, đếm ngược Tết còn. Giả lập ngày 08/02/2027: hiện buổi đầu của lịch mới, Lịch xem theo tháng.
  - Bài có log từ lịch Tết (ví dụ Goblet squat) hiện mức tạ từ log, không hiện gợi ý theo cân.
  - Nhập một file sao lưu `v2.4.x` (không có `programs`): nhập được, lịch đang dùng là lịch Tết.
  - Xóa một lịch tự tạo: log các ngày đã tập vẫn còn.
  - Hai người chỉ khác cân (Nam 170 cm, 55 kg và 100 kg, cùng mọi lựa chọn khác): bài hít đất khởi điểm, mức tạ gợi ý và mục tiêu bước chân khác nhau đúng mục 5 và 11.5.
  - Chọn 3 buổi vào T2, T3, T4: có lời nhắc nên xen ngày nghỉ, buổi T3 nhẹ chân hơn; không chọn được 7 ngày.
  - Chọn chỗ đau "gối": không còn bài nhảy, Bulgarian, lunge sâu; màn xem trước có lời nhắc đi khám khi đau tăng.
  - Bấm "Đổi bài" ở một bài: chỉ hiện bài cùng kiểu động tác và đủ dụng cụ; đổi xong thì các tuần còn lại của khối dùng bài mới.
  - Thẻ buổi hiện thời gian ước tính và nằm trong khoảng đã chọn ± 5 phút.
- **Phát hành:** thêm `generator.js` vào `SHELL`; nâng `CACHE` / `CACHE_NAME` lên bản kế tiếp; `node -c` mọi file JS; QA 390×844 (0 console error, 0 HTTP ≥ 400); annotated tag `v3.0.0`.

#### Đợt 2 — `v3.1.x`: ảnh mẫu nhân vật + 43 bài mới (bản nam + bản nữ, người thật)
- Làm theo `docs/BAI_TAP_MOI_VA_FLOW.md` mục 1–6. **Bước đầu tiên** là tạo ảnh mẫu hai nhân vật (mục 1.1) và gửi người dùng duyệt trước khi làm hàng loạt.
- Chia **4 lô, mỗi lô khoảng 11 bài** theo thứ tự trong bảng (`v3.1.0` … `v3.1.3`). Mỗi lô đủ ảnh + video cả nam lẫn nữ mới được phát hành.
- Sửa nhỏ trong tool theo mục 5 (cờ `--gender f`, thêm tên cơ, `ready_f`).
- **Đạt khi:** mỗi bài mới có đủ 4 file (2 ảnh `.webp`, 2 video `.mp4`), mỗi video dưới 600 KB; ảnh nam và nữ cùng bài cùng góc nhìn và bố cục; khuôn mặt, trang phục giống ảnh mẫu ở mọi bài; không có tay, mặt biến dạng; `test_generator.js` vẫn 0 lỗi; lịch "chỉ tay không" và lịch "có xà đơn" giờ dùng tới bài mới; người dùng Nữ thấy bản nữ của bài mới.
- Ghi vào bàn giao danh sách bài đã xong, bài phải tạo lại nhiều lần, và tổng dung lượng thêm vào.

#### Đợt 3 — `v3.2.x`: làm lại 50 bài cũ bằng người thật (nam + nữ)
- Làm theo `docs/BAI_TAP_MOI_VA_FLOW.md` mục 7, đúng thứ tự ưu tiên ở đó; mỗi lô khoảng 12 bài.
- **Đạt khi:** bài đã làm hiện người thật đúng giới tính đang chọn, bài chưa làm vẫn hiện manơcanh cũ, không có ảnh hay video lỗi 404; hết 50 bài thì cập nhật `README.md`, `CLAUDE.md`.

#### Để sau
- Gym (Nam/Nữ) dùng chung bộ tạo lịch: chỉ thêm mã dụng cụ, bài vào `catalog.json`, luật chia buổi vào `program_rules.json`. Claude sẽ viết phiếu riêng sau khi xong đợt 3.

### 2026-12-22 — `v2.4.2` (Antigravity bàn giao → Claude)
- **Trạng thái:** hoàn thành **3/3 việc** trong phiếu giao việc `v2.4.2` (không bỏ qua việc nào). Đã gắn tag & Release **`v2.4.2`**, cache **`tap-den-tet-v8`**.
- **Không đổi:** key `tlt_state_v1`, `v: 1`, `normalizeState()`, và `docs/BOI_CANH.md`.
- **Chi tiết từng mục:**
  1. **Sao lưu 2 bước trên iPhone — Xong:** tách `buildBackupFile()` (async, trả `{ file, name, exportedAt, photoCount, sizeBytes }`), `openBackupReadySheet(pack)` và `shareOrDownloadBackup(pack, fromSheet)` trong `app/app.js`. Nút `export-btn` đổi sang `"Đang chuẩn bị…"` và `disabled` khi đang tạo file. Khi `navigator.share` ném lỗi khác `AbortError` (ví dụ `NotAllowedError`), app **không** rơi xuống `<a download>` và **không** ghi `lastBackupAt`, mà giữ `pendingBackup` và mở sheet `"File sao lưu đã sẵn sàng (N ảnh, X MB)"` với nút `"Chia sẻ file sao lưu"` gọi `navigator.share` **đồng bộ ngay trong click handler**. Nhánh `<a download>` chỉ chạy khi không có `navigator.canShare` hoặc `canShare({ files })` trả `false`.
  2. **Nhập sao lưu an toàn với ảnh hỏng — Xong:** thêm `decodePhotoDataUrl()` kiểm tra regex base64 ảnh nghiêm ngặt (`data:image/...;base64,...`), giải mã toàn bộ `obj.photos` trước khi gọi `clearPhotoStore()`, bỏ qua và đếm ảnh lỗi (`skippedPhotos`). Bọc ghi IndexedDB trong `try/catch` riêng để báo `"Không ghi được ảnh vào máy"` thay vì `"File không đúng định dạng"`. Chỉ gán `S = normalizeState(st)` sau khi ghi ảnh xong.
  3. **Sửa chữ `"hôm nay"` trong `buildRecoveryOptions` — Xong:** dùng `skipDate = missedDates[0]` và nhãn `skipLbl` (`"hôm nay"` nếu đúng hôm nay, còn lại `${wdShort(skipDate)} ${dm(skipDate)}`) cho cả `title` và `desc` ở phương án nghỉ chủ động tương lai.
- **Kiểm thử đã chạy:**
  - `node -c` toàn bộ file JS (`data.js`, `ui.js`, `pose_player.js`, `programs.js`, `ics.js`, `app.js`, `sw.js`): đạt 0 lỗi.
  - Unit test Node giả lập 8 kịch bản (`NotAllowedError` → mở sheet/không download/không ghi `lastBackupAt`, bấm `share-backup` thành công → ghi `lastBackupAt`/đóng sheet, `AbortError` → không sheet/không ghi, desktop `!canShare` → download, JSON hỏng giữ nguyên ảnh, 1 ảnh hợp lệ + 1 ảnh `data:image/jpeg;base64,!!!` → nhập 1 ảnh và báo bỏ qua 1 ảnh lỗi, lỗi ghi IndexedDB → báo đúng câu): **8/8 đạt**.
  - QA trình duyệt `390×844` tại cổng sạch `8769`: **0 console error, 0 HTTP ≥ 400** (42/42 HTTP 200); Lịch → `2/2` → `Dời buổi…` hiện đúng `"Nghỉ chủ động T3 2/2 · T4 3/2 giữ lịch gốc"` và `"T3 2/2 chuyển thành ngày nghỉ phục hồi."`; xuất file sao lưu desktop cập nhật `"Sao lưu gần nhất: hôm nay (22/12)"`.
- **Ghi chú nhờ người dùng thử thật trên iPhone:** mở app từ icon trên **màn hình chính iPhone** → *Thêm* → *Xuất file sao lưu* khi đã có ảnh tiến độ để kiểm chứng giới hạn user activation thực tế của Safari iOS (không giả lập hoàn toàn được trên máy tính).
- **Việc tiếp theo:** bắt đầu **Đợt 1 — `v3.0.0`** (bộ tạo lịch tùy biến dùng 50 bài hiện có).

### 2026-12-22 — Phiếu giao việc `v2.4.2` (Claude review → Antigravity sửa)
- **Kết quả review `v2.4.1`:** đạt 7/7. Claude đã chạy lại từng mục "Đạt khi" ở 390×844: sao lưu → xóa → nhập lại khôi phục 2/2 ảnh, file cũ không làm mất ảnh, hủy chia sẻ không ghi `lastBackupAt`, tuần Tết giữ 5/2 và 6/2 là ngày nghỉ. Cache `v7` đã khớp ở cả hai file.
- **Vai trò và quy tắc:** giống phiếu `v2.4.1` bên dưới. Antigravity sửa xong thì thêm mục "Antigravity bàn giao → Claude" ngay trên phiếu này.

#### Việc bắt buộc
1. **Sao lưu trên iPhone: mở menu Chia sẻ bằng một lần bấm mới** (`exportBackup` trong `app/app.js`)
   - Rủi ro: từ `v2.4.1`, `exportBackup` phải `await listPhotoEntries()` và `blobToDataUrl` xong mới gọi `navigator.share`. Safari trên iPhone chỉ cho gọi `share` ngay sau khi người dùng bấm, nên lời gọi có thể bị từ chối với `NotAllowedError`. Khi đó code rơi xuống nhánh `<a download>`, nhánh này hay không chạy trong app cài ở màn hình chính, nhưng vẫn ghi `lastBackupAt`. Người dùng tưởng đã sao lưu mà không có file.
   - Sửa:
     - Tách thành 2 bước: `buildBackupFile()` (async, trả về `File`) và `shareOrDownload(file)`.
     - Nút "Xuất file sao lưu": gọi `buildBackupFile()`, rồi thử `shareOrDownload` ngay.
     - Nếu `share` ném lỗi **khác** `AbortError` (ví dụ `NotAllowedError`): **không** tải bằng `<a download>` và **không** ghi `lastBackupAt`. Mở sheet "File sao lưu đã sẵn sàng (N ảnh, X MB)" có nút **"Chia sẻ file sao lưu"**. Bấm nút đó là lượt bấm mới, gọi `navigator.share` **đồng bộ ngay trong handler** với `File` đã chuẩn bị (giữ trong biến module, không đọc lại IndexedDB).
     - Chỉ dùng nhánh `<a download>` khi **không có** `navigator.canShare` hoặc `canShare({files})` trả `false` (tức là máy tính).
     - `lastBackupAt` chỉ ghi khi `share` thành công, hoặc sau khi chạy nhánh `<a download>`.
     - Nút trong sheet đổi chữ thành "Đang chuẩn bị…" và bị `disabled` trong lúc `buildBackupFile()` chạy, để không bấm 2 lần.
   - Đạt khi:
     - Giả lập `navigator.share` ném `NotAllowedError` → hiện sheet, không tải file, `lastBackupAt` vẫn `null`.
     - Bấm "Chia sẻ file sao lưu" với `share` giả lập thành công → `lastBackupAt` được ghi, sheet đóng.
     - Giả lập `AbortError` → không hiện sheet, không ghi gì.
     - Máy tính (`canShare` không có) → vẫn tải file như cũ.
2. **Nhập sao lưu có ảnh: không xóa ảnh cũ khi file bị lỗi** (`importBackup`)
   - Lỗi: `clearPhotoStore()` chạy **trước** khi giải mã ảnh trong file. Một ảnh hỏng làm ném lỗi giữa chừng: ảnh cũ đã mất, `state` không được nhập, và thông báo lại ghi sai là "File không đúng định dạng".
   - Sửa:
     - Giải mã **toàn bộ** `obj.photos` thành `[{ key, blob, updatedAt }]` trước. Bỏ qua và đếm những ảnh lỗi, không ném lỗi.
     - Sau đó mới `clearPhotoStore()` và ghi các ảnh hợp lệ, rồi mới `S = normalizeState(st)`.
     - Nếu có ảnh bị bỏ qua, toast ghi rõ, ví dụ "Đã nhập dữ liệu và 3 ảnh (bỏ qua 1 ảnh lỗi)".
     - Lỗi ghi IndexedDB thì toast "Không ghi được ảnh vào máy", không dùng câu "sai định dạng".
   - Đạt khi: file có 2 ảnh, trong đó 1 ảnh có `dataUrl: "data:image/jpeg;base64,!!!"` → nhập được dữ liệu, có 1 ảnh, toast báo bỏ qua 1 ảnh. Nhập một file JSON hỏng hẳn → ảnh và dữ liệu cũ còn nguyên.

#### Việc nhỏ
3. **Chữ "hôm nay" ở phương án nghỉ** (`buildRecoveryOptions`, dòng có ``Nghỉ chủ động hôm nay · ${targetDayLabel} giữ lịch gốc``)
   - Lỗi: khi dời một ngày tương lai (ví dụ T3 2/2), phương án vẫn ghi "Nghỉ chủ động hôm nay", và mô tả ghi "hôm nay chuyển thành ngày nghỉ phục hồi".
   - Sửa: lấy `skipDate = missedDates[0]`. Nếu `skipDate === todayISO()` thì giữ chữ "hôm nay", còn lại thay bằng `${wdShort(skipDate)} ${dm(skipDate)}` ở cả `title` lẫn `desc`.
   - Đạt khi: mở Lịch → 2/2 → Dời buổi → thấy "Nghỉ chủ động T3 2/2 · T4 3/2 giữ lịch gốc".

#### Phát hành
- Nâng `CACHE` và `CACHE_NAME` lên `tap-den-tet-v8`. Chạy `node -c` và QA 390×844 (0 console error, 0 HTTP ≥ 400, chạy từng mục "Đạt khi").
- Ghi bàn giao rồi mới push, annotated tag `v2.4.2`.
- Ghi chú cho người dùng trong bàn giao: nhờ thử thật trên iPhone (mở app từ icon màn hình chính → Thêm → Xuất file sao lưu khi đã có ảnh), vì không giả lập được giới hạn bấm của Safari.

### 2026-12-22 — `v2.4.1` (Antigravity bàn giao → Claude)
- **Trạng thái:** hoàn thành **7/7 việc** trong phiếu giao việc `v2.4.1` (không bỏ qua việc nào). Đã gắn tag & Release **`v2.4.1`**, cache **`tap-den-tet-v7`**.
- **Không đổi:** key `tlt_state_v1`, `v: 1`, `normalizeState()`, và giữ nguyên `docs/BOI_CANH.md`.
- **Chi tiết từng mục:**
  1. **Sao lưu kèm ảnh tiến độ — Xong:** thêm `clearPhotoStore`, `putPhotoEntry`, `blobToDataUrl` trong `app/app.js`. `exportBackup` xuất thêm mảng `photos` ở cấp ngoài (`[{ key, date, angle, updatedAt, dataUrl }]`); `importBackup` (async) kiểm tra `Array.isArray(obj.photos)` để xác nhận rõ và chỉ xóa/ghi lại IndexedDB khi file có `photos` (nhập file cũ không đụng IndexedDB), đặt lại `el.value = ''` sau khi nhập; `reset-all` xóa sạch store `photos` kèm confirm mới.
  2. **Nút `.ics` trên iPhone — Xong:** `downloadWorkoutICS` trong `app/ics.js` chuyển thành `async`, tạo `File`, ưu tiên `navigator.share` khi `canShare` hỗ trợ, gặp `AbortError` trả `false` (không fallback `<a download>` và không hiện toast); `case 'export-ics'` trong `app/app.js` chờ promise và chỉ hiện toast khi `ok === true`.
  3. **Chọn được ảnh có sẵn — Xong:** bỏ `capture="environment"` ở cả `renderPhotoCard` và `hydratePhotoSlots` trong `app/app.js` (giữ `accept="image/*"`).
  4. **Hủy sao lưu không ghi `lastBackupAt` — Xong:** `exportBackup` chỉ gán `S.lastBackupAt = exportedAt; save();` sau khi `navigator.share` thành công hoặc sau nhánh `<a download>`; gặp `AbortError` trả `false` và không ghi.
  5. **Dời buổi đã lỡ từ màn Lịch — Xong:** `skipTodaySheet` phân nhánh đúng theo `todayISO()`: ngày đã qua cùng tuần chuyển `fromDate = todayISO()`, ngày đã qua khác tuần chỉ hiện phương án `ignore` (`Tuần đã qua`); tiêu đề ghi `Hôm nay` chỉ khi đúng hôm nay, còn lại ghi `${wdLong(date)} ${dm(date)}`; toast `apply-skip` cũng hiển thị đúng nhãn ngày.
  6. **Không xếp buổi vào `5/2` và `6/2` — Xong:** thêm `NO_TRAIN_DATES = new Set(['2027-02-05', '2027-02-06'])`, loại khỏi `availDates` trong `buildWeekPlan` và khỏi `dates` trong `shiftOnce` (trừ khi chính nó là `date` gốc).
  7. **Gợi ý ô mục tiêu — Xong:** đổi placeholder `renderProgress` sang `vd: 54` (cân) và `vd: 70` (bụng).
- **Kiểm thử đã chạy:**
  - `node -c` đạt trên 6/6 file JS trong `app/`.
  - Kiểm tra đơn vị Node/Python đạt cho `downloadWorkoutICS` nhánh `AbortError` (`ok=false`, không fallback download) và guard `S.lastBackupAt` của `exportBackup`.
  - QA trình duyệt di động `390×844` (`localhost:8768`): **0 console error**, **0 lỗi HTTP ≥ 400** (42 request); đã kiểm chứng đủ mọi mục "Đạt khi" (upload 2 ảnh không có `capture` → xuất JSON có mảng `photos` cấp ngoài → `reset-all` xóa sạch ảnh → nhập lại khôi phục 2 ảnh & thanh Before/After trượt `50% → 75%` → nhập file sao lưu cũ không có `photos` giữ nguyên 2 ảnh → tải `.ics` → dời `14/12` chỉ có `ignore` & dời `21/12` hướng về `22/12` → dời `T3 2/2` tự chuyển `priority` cắt `Chân` và giữ `5/2`, `6/2` là `Nghỉ` → placeholder `vd: 54` / `vd: 70`).
- **Nhờ Claude review:** kiểm tra lại `v2.4.1` và chốt bước tiếp theo cho **Gym (Nam/Nữ)** khi người dùng sẵn sàng.

### 2026-12-22 — Phiếu giao việc `v2.4.1` (Claude review → Antigravity sửa)
- **Vai trò:** Claude là người review và giao việc, **Antigravity là người sửa code**. Làm xong thì thêm một mục "Antigravity bàn giao → Claude" ngay trên mục này, ghi rõ việc nào xong, việc nào bỏ qua và lý do. Claude sẽ review lại.
- **Nền:** commit `8c98476` (v2.4.0). Claude đã QA ở 390×844: 0 console error, 114/114 file HTTP 200, trợ lý bù buổi chạy đúng. Các lỗi dưới đây là những gì còn lại.
- **Không đổi:** key `tlt_state_v1`, `v: 1`, `normalizeState()`. File sao lưu cũ (không có ảnh) vẫn phải nhập được.

#### Việc bắt buộc (làm theo thứ tự)
1. **Sao lưu kèm ảnh tiến độ** (`exportBackup`, `importBackup`, case `reset-all` trong `app/app.js`)
   - Lỗi: file sao lưu chỉ có `state`, không có ảnh trong IndexedDB `tlt_photos_v1`. Đổi máy là mất ảnh before/after. "Xóa toàn bộ dữ liệu" cũng không xóa ảnh.
   - Sửa:
     - Khi xuất, thêm mảng `photos` ở **cấp ngoài cùng** (ngang hàng `state`, không nhét vào `state`): `[{ key, date, angle, updatedAt, dataUrl }]`. Lấy bằng `listPhotoEntries()`, chuyển blob sang data URL bằng `FileReader.readAsDataURL`.
     - Khi nhập, nếu file có `photos`: xóa sạch store `photos` rồi ghi lại từng ảnh (data URL → Blob bằng `fetch(dataUrl).then(r => r.blob())`). Nếu file không có `photos` (bản cũ) thì **không đụng** vào IndexedDB.
     - Câu `confirm` khi nhập ghi rõ là sẽ thay cả ảnh nếu file có ảnh.
     - `reset-all`: xóa thêm toàn bộ store `photos` và sửa câu confirm thành "Xóa toàn bộ dữ liệu và ảnh tiến độ…".
   - Đạt khi: lưu 2 ảnh → xuất → Xóa toàn bộ (ảnh biến mất) → nhập lại → 2 ảnh hiện lại đúng ngày, đúng góc, thanh Before/After chạy. Nhập một file sao lưu cũ không có `photos` vẫn thành công.
2. **Nút "Tải lịch nhắc (.ics)" trên iPhone** (`downloadWorkoutICS` trong `app/ics.js`, case `export-ics` trong `app/app.js`)
   - Lỗi: chỉ tải bằng `<a download>` với blob URL. Trong app cài ở màn hình chính của iPhone, cách này thường không chạy.
   - Sửa: làm giống `exportBackup`, tức là tạo `File`, nếu `navigator.canShare({ files: [file] })` thì gọi `navigator.share`, còn không thì mới dùng `<a download>`. Hàm thành `async`, trả về `true`/`false`. Người dùng bấm hủy (`AbortError`) thì trả `false` và không hiện toast "Đã tải". `export-ics` phải `await` kết quả.
   - Đạt khi: trên máy tính vẫn tải được file `.ics`; bấm hủy menu Chia sẻ thì không có toast.
3. **Chọn được ảnh có sẵn** (`renderPhotoCard` và `hydratePhotoSlots` trong `app/app.js`)
   - Lỗi: `<input type="file" ... capture="environment">` mở thẳng camera, không chọn được ảnh trong thư viện.
   - Sửa: bỏ thuộc tính `capture="environment"` ở **cả 2 chỗ**, giữ `accept="image/*"`. iPhone và Android sẽ tự hỏi "Chụp ảnh / Thư viện ảnh".
4. **Hủy sao lưu không được tính là đã sao lưu** (`exportBackup`)
   - Lỗi: `S.lastBackupAt` được ghi **trước** khi chia sẻ. Bấm hủy vẫn thành "sao lưu hôm nay", nên lời nhắc sao lưu 7 ngày bị tắt nhầm.
   - Sửa: chỉ ghi `S.lastBackupAt` và `save()` **sau khi** `navigator.share` thành công, hoặc sau khi đã chạy nhánh tải `<a download>`. Gặp `AbortError` thì không ghi. Giá trị `exportedAt` trong file vẫn dùng thời điểm hiện tại.

#### Việc nhỏ (làm sau 4 việc trên)
5. **Dời buổi đã lỡ từ màn Lịch** (`skipTodaySheet`)
   - Lỗi: ngày đã qua từ 2 ngày trở lên bị dời sang `date + 1`, cũng là ngày đã qua, nên vẫn hiện "bỏ lỡ". Tiêu đề bảng luôn ghi "Hôm nay", kể cả khi mở cho ngày khác.
   - Sửa:
     - Nếu `date < todayISO()` và hôm nay cùng tuần thì `fromDate = todayISO()`.
     - Nếu `date < todayISO()` nhưng khác tuần thì chỉ đưa phương án `ignore`.
     - Tiêu đề: `date === todayISO()` thì ghi "Hôm nay", còn lại ghi `${wdLong(date)} ${dm(date)}`.
6. **Không xếp buổi tập vào 5/2 và 6/2** (`buildWeekPlan`, `shiftOnce`)
   - 5/2 là ngày chụp ảnh "after", 6/2 là Mùng 1 Tết.
   - Sửa: thêm hằng `NO_TRAIN_DATES = new Set(['2027-02-05', '2027-02-06'])`. Loại các ngày này khỏi `availDates` trong `buildWeekPlan` và khỏi mảng `dates` trong `shiftOnce`, trừ khi chính ngày đó là `date` gốc.
   - Đạt khi: giả lập lỡ T3 2/2 → phương án bù không đặt buổi nào vào 5/2 hay 6/2. Không đủ chỗ thì dùng phương án `priority` để cắt bớt buổi.
7. **Gợi ý ô mục tiêu** (`renderProgress`): đổi `placeholder="vd: 70"` thành `vd: 54` và `placeholder="vd: 80"` thành `vd: 70`. Người dùng nặng khoảng 56 kg, mục tiêu là giảm mỡ bụng.

#### Phát hành
- Nâng `CACHE` trong `app/sw.js` và `CACHE_NAME` trong `app/app.js` lên `tap-den-tet-v7`.
- Chạy `node -c` cho mọi file trong `app/`. QA ở 390×844: 0 console error, 0 lỗi HTTP ≥ 400, chạy lại từng mục "Đạt khi" ở trên.
- Commit, cập nhật mục bàn giao rồi mới push. Annotated tag `v2.4.1` (ghi chú viết từ file UTF-8).
- **Không** sửa `docs/BOI_CANH.md` (chiều cao, cân nặng) khi người dùng chưa quyết.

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
