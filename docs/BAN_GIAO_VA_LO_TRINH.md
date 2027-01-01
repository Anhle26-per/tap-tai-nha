# Bàn giao & Lộ trình phát triển: Tập cùng Tin (`tap-tai-nha`)

> File này là **sổ bàn giao sống** dùng chung giữa **Claude**, **Antigravity** và các AI coding agent khác. Trước khi bắt đầu làm việc mới, hãy đọc mục **Nhật ký bàn giao gần nhất**. Trước khi `git push`, hãy cập nhật thêm 1 mục ngắn vào đầu phần nhật ký.

---

## Nhật ký bàn giao gần nhất

### 2027-01-02 (khuya, tiếp) — Bỏ lịch Tết mặc định, linh thú tên Tin (Claude, cache v31, CHƯA ĐẨY)
- **`S.programs.activeId: 'none'`** là chưa chọn lịch, mặc định cho máy mới. Khi đó `getDay`, `sessionFor` trả null, Hôm nay và Lịch mời chọn nơi tập (`renderNoPlan`, `placeWays`), Tiến độ bỏ phần cần có lịch. Đạm nước, thói quen, số đo, tập nhanh vẫn ghi được.
- **Lịch Tết** chỉ còn là lịch làm sẵn ở Thêm, ẩn sau 6/2/2027 nếu chưa từng dùng. Vào giữa chừng thì `tetRange()` tính từ ngày vào, không báo lỡ các buổi trước đó.
- **Dữ liệu cũ:** đã ghi bất cứ gì thì giữ nguyên lịch Tết. Bản cũ tự gán lịch Tết mà chưa ghi gì, chưa từng chọn thì `normalizeState()` đổi thành `'none'`. Gộp hai máy: `'none'` không bao giờ đè lên lịch đã chọn (`merge3`).
- **Xóa lịch đang dùng:** về lịch Tết nếu từng dùng, không thì về `'none'`. Lịch đầu tiên vừa chọn xong thì về thẳng Hôm nay.
- **Tên:** linh thú mặc định tên Tin, app hiện tên "Tập cùng Tin". `uid` trong tệp `.ics` giữ nguyên để lịch nhắc cũ không bị nhân đôi.

### 2027-01-02 (khuya) — Hướng dẫn cho người mới (Claude, cache v31, CHƯA ĐẨY)
- **`app/guide.js`:** màn chào hỏi nơi tập (`welcome`), chỉ từng nút trên màn hình thật (`TOURS`: `today`, `train`, `set`), câu hay hỏi (`FAQ`). `app.js` tạo `HELP = GUIDE.create(env)` ở cuối tệp và gọi `maybe()` khi về Hôm nay, `train()` khi mở màn tập hoặc tới bài có ghi hiệp.
- **Khi nào hiện:** chỉ máy chưa có gì (không nhật ký, số đo, lịch tự tạo, không đăng nhập). Mỗi phần hiện một lần, nhớ ở `S.guide = { hi, today, train, set }`. Bấm Bỏ qua thì tắt hết. Xem lại ở Thêm, hàng Hướng dẫn.
- **Bước nào không có chỗ để chỉ thì tự bỏ.** Đổi tên lớp hay dời nút thì sửa `at` trong `TOURS`, rồi chạy `node tools/e2e/run.js huong-dan`.
- **Người mới tạo lịch xong** thì về thẳng Hôm nay thay vì ở lại trang Thêm.
- **Chưa kiểm được:** iPhone, Android thật và trình đọc màn hình.

### 2027-01-02 (tối) — Kiểm thử e2e và 9 lỗi tìm được (Claude, cache v30)
- **Bộ chạy `tools/e2e/`** (xem `README.md` trong đó): bấm app thật trên Edge ẩn, 5 tệp theo luồng. Cả máy tối đa 2 Edge cùng lúc nhờ tệp khóa. Chỉ dùng Firebase giả. Ca hỏng thì mã thoát khác 0 và có ảnh ở `tools/e2e/out/`.
- **Đã sửa:** đổi dụng cụ giữa bài không còn ghi hiệp vào bài khác tên (ghi theo `exView`); Back lúc đang dẫn chỉ tắt đồng hồ (`pushScreen`, `popScreen`, cờ `selfBack`); dẫn hết giãn cơ hoặc 40/20 thì tự ghi xong (`doneBlock`); nút ghi số đo mở đúng hàng; số đo ngoài khoảng hợp lý không lưu (`MEASURE_OK`) và trình tạo lịch báo rõ, không tự điền thay; dữ liệu có mục `null` không làm trắng màn (`normalizeState`); Đặt lại đạm nước chỉ gỡ tick do app tự bật (`nutrition[date].auto`).
- **Gộp hai máy (`merge3`):** thói quen trong ngày và các hiệp của một bài gộp theo từng vị trí; một hiệp đi nguyên khối; cùng ô mà khác tên bài thì lấy một bên.
- **Chưa kiểm được:** tiếng có phát ra thật không, iPhone/Android thật, Firebase và luật thật.

### 2027-01-02 — Khởi động có dẫn, gọn Hôm nay, Tiến độ, Lịch (Claude, cache v30)
- **5 động tác khởi động mới** có đủ ảnh, video nam nữ, lời Việt và Anh: `nghieng-co`, `xoay-vai`, `xoay-hong`, `xoay-co-tay-co-chan`, `hit-dat-xuong-ba-vai`. Tổng 474 video. Trong `ingest_video.py`: `SLOW` lấy đoạn khuỷu còn thẳng của hai video bả vai, `MIRROR` lật gương video cổ của nữ vì bản gốc chỉ nghiêng một bên.
- **Khởi động (`app/warmup.js`, thuần hàm):** `WARM.build({ minutes, kind, machine, gym, limitations })` trả động tác và chuỗi bước cho `startGuidedSequence`. `kind` đoán từ nhóm động tác của các bài trong buổi (`WARM.kindOf`). Máy làm nóng ở phòng gym đọc từ lời dặn của khối (`WARM.machineOf`). Bước có `half` là `turn` (đổi chiều) hoặc `swap` (đổi bên) thì giọng nhắc ở giữa chừng. Lời đổi chiều ở `lines.turn`.
- **Hôm nay:** phần dưới danh sách bài nằm trong `dayRows()`, mỗi việc một `optRow`. Số liệu đổi thì vẽ lại đúng hàng đó bằng `redrawRow()`.
- **Lịch:** mỗi tuần là `<details class="week">`, tuần này mở sẵn. Số tuần bắt đầu từ 2 là theo giáo án gốc, không phải lỗi.
- **Tiến độ:** ô, biểu đồ nào chưa có số thì không hiện; chưa có số đo thì hiện một lời mời ghi số đo.
- **Kiểm thử:** 12 bộ đều 0 lỗi, thêm `node tools/test_warmup.js`. Edge ẩn 390 và 320px, sáng và tối. Chưa thử máy thật.

### 2027-01-01 (khuya, tiếp) — Món ăn, tổng kết chặng, nhóm bạn (Claude, cache v30)
- **Món ăn (`app/food.js`, thuần hàm):** `FOOD.suggest(số gam thiếu, giờ, S.food, seed)` trả tối đa ba lựa chọn cho bữa sắp ăn, mỗi bữa nhắm tối đa 40 g, một bữa tối đa một ly uống. Số gam đạm là ước tính làm tròn theo bảng dinh dưỡng phổ biến, không phải số đo từng món; giữ câu nhắc người bệnh thận hỏi bác sĩ.
- **Tổng kết (`chapterStats`, `chapterSheet`, `chapterNext` trong `app.js`):** mở từ Tiến độ bất cứ lúc nào, tự mời ở Hôm nay khi hết lịch. `WINS.nextPlan()` gợi ý số buổi, phút, mức; chỉ điền sẵn vào trình tạo lịch, không tự tạo lịch. Yoga chỉ có tổng kết, chưa gợi ý lịch.
- **Nhóm bạn (`app/circle.js`): ĐANG ẨN** bằng `circles: false`. Luật mới đã viết trong `firebase/firestore.rules` nhưng **chưa đăng** lên Firebase. Để bật: đăng luật, chạy `node tools/live_account.js nhom` tới 0 lỗi, đổi thành `true`, nâng cache. Link mời `#nhom=MÃ` chỉ điền sẵn mã, người dùng tự bấm vào nhóm. Xóa tài khoản thì rút tên khỏi nhóm trước.
- **Trạng thái mới:** `S.food` (món cần tránh), `S.circle = { code, name, cheers }`.
- **Kiểm thử:** `node tools/test_social.js`; 11 bộ đều 0 lỗi. Edge ẩn 390 và 320px, sáng và tối, với Firebase giả. Chưa thử máy thật, chưa thử luật trên Firebase thật.

### 2027-01-01 (khuya) — Tập nhanh, kỷ lục, huy hiệu, thử thách tuần (Claude, cache v29)
- **Tập nhanh (`app/quick.js`, thuần hàm):** `QUICK.build(tuỳ chọn, catalog)` trả về động tác và chuỗi bước cho `startGuidedSequence`. Mỗi động tác chiếm đúng 60 giây, nên 5, 10, 15 phút luôn khớp. Bài một bên thì chia hai nửa, trừ các bài trong `ALTERNATE` (đổi bên liên tục). Chỉ dùng tay không hoặc 1 quả tạ, không cần ghế. Lựa chọn lần trước ở `S.quick`, buổi đã tập ở `S.extras[date]` với `kind: 'quick'`.
- **Kỷ lục, huy hiệu, thử thách (`app/wins.js`, thuần hàm):** đều tính lại từ nhật ký. Kỷ lục là vượt mức tốt nhất của những ngày trước; buổi đầu của một bài chỉ làm mốc.
- **Trạng thái mới:** `S.challenge[thứ 2] = { id, done }`, `S.badges[id] = lúc nhận`. Dữ liệu cũ không có vẫn chạy. `save()` tự gọi `checkWins()` sau 0,4 giây, không cần gọi tay; nơi nào tự hiện kết quả thì gọi `checkWins(true)`.
- **Cấp của Lân** nay cộng thêm số thử thách đã xong.
- **Thư viện ngoài:** đã xem trên GitHub (free-exercise-db, NoSleep.js và vài app tập mã nguồn mở), không cài gì: video của app đồng bộ hơn, giữ sáng màn hình đã có sẵn trong trình duyệt.
- **Kiểm thử:** `node tools/test_quick.js`.

### 2027-01-01 (tối) — Làm lại giao diện, nhạc nền (Claude, cache v29)
- **Vì sao:** người dùng chê giao diện cũ xấu và rối. Đã xem cách bố trí của khoảng 20 app tập luyện rồi làm lại; chỉ học cách sắp xếp, không lấy hình hay thương hiệu của app nào.
- **Màn tập (`#train`, `TRN` trong `app.js`):** mỗi lúc một bài. Các hàm `trainOpen`, `trainGo`, `trainSync`, `trainClose`. Mở màn thì `pushState`, nên nút Back của Android đóng màn tập chứ không thoát app. Cặp superset tự qua lại (`trainAfterSet`).
- **Trang Hôm nay:** chỉ còn phần đầu (`renderHero`) và danh sách hàng (`renderRow`). Nhập số liệu nằm hết ở màn tập. `BLOCK_RENDERERS` nay vẽ cho màn tập. Cần vẽ lại một bài thì gọi `updateBlock(i)`.
- **Màu:** một màu nhấn `--cta`, nền trung tính, nền phòng tập `--room`, `--floor`. Video và ảnh nền kem được nhân màu (`mix-blend-mode: multiply`) lên nền phòng tập nên không lộ khung. Ảnh nhỏ đặt trong `<i class="pic">`. Video mới phải giữ nền kem sáng, đồng đều, không thì lộ viền.
- **Cài đặt và Tiến độ:** mỗi mục là một hàng mở ra (`optRow`), nhớ trạng thái mở ở `openRows`.
- **Nhạc nền (`app/music.js`):** 12 bản CC0 của HoliznaCC0 ở `app/audio/music/` (`calm` cho yoga và giãn cơ, `drive` và `soft` lúc tập). Cài đặt ở `S.music`. Tự nhỏ lại khi huấn luyện viên nói.
- **Kiểm thử:** 9 bộ trong `tools/` đều 0 lỗi. Edge ẩn ở 320, 360, 390px, sáng và tối, nam và nữ: đi trọn buổi tập tới màn hoàn thành, gym, đổi bài, yoga, giãn cơ, ngày nghỉ, mở trình tạo lịch; không tràn ngang, không lỗi console.
- **Còn lại:** chưa thử iPhone/Android thật, nhất là nhạc và giọng phát cùng lúc. Nút tải sẵn chưa gồm nhạc.

### 2027-01-01 — Giọng thu sẵn lồng theo nhịp video (Claude, cache v28)
- **Vì sao:** người dùng không thích giọng máy đọc tách rời video. Nay video chạy là giọng hô theo: "Hít vào, hạ xuống", "Thở ra, đẩy lên. Một"; giữ dáng và yoga thì "Hít vào, hai, ba, bốn". Động tác nào chậm thì hô dài hơn.
- **Giọng:** nam và nữ miền Nam (giọng `Adam`, `Thục Đoan` của VieNeu-TTS v3 Turbo, giấy phép Apache-2.0, chạy ngay trên máy), do người dùng nghe và chọn. Hồ sơ nam nghe giọng nam, hồ sơ nữ nghe giọng nữ. Đủ tiếng Việt và tiếng Anh. Tệp ở `app/audio/<vi|en>/<m|f>/<gói>.m4a`: `m-` là động tác, `y-` là tư thế yoga, `c-` là câu dùng chung.
- **`app/voice.js`** gồm: `synth` đóng vai `speechSynthesis` cho `coach.js` (tìm câu bằng mã băm, câu ghép thì nối từ đoạn đã thu); `drive()` chỉnh `playbackRate` của video cho nửa nhịp dài đúng bằng câu hô, nên giọng không bị méo; `follow()` hô theo video khi mở xem một động tác.
- **`coach.js`** nhận `env.rec`. Có giọng thu thì không phiên âm ("squat" giữ nguyên chữ) và chỉ chọn câu đã thu; `pulse()` hô theo nhịp trong circuit, giữ dáng, giãn cơ, yoga. Máy không có Web Audio thì vẫn dùng giọng máy như v27.
- **Nhịp video:** `data/video_beats.json` đo bằng `tools/voice/beats.py`. Video bắt đầu ngược chiều với lời thì ghi vào `FLIP`, mốc sửa tay ở `BEATS_FIX`, tư thế yoga vào thế khi thở ra ở `OUT_FIRST` (đều trong `tools/voice/texts.py`).
- **Video nam bài tại nhà:** 49 video hết ở giữa động tác nên nhảy hình khi lặp; đã cắt nối thành đi rồi về bằng `assets/flow_prompts/loop_home_male.py`.
- **Sửa lời hoặc thêm bài thì làm theo thứ tự:** sửa `data/coach*.json`, chạy `build_data.py`; `beats.py` nếu có video mới; `record.py vi|en m|f <thư mục wav>` (chỉ thu câu còn thiếu hoặc lệch cao độ, khoảng 2 giây một câu); `pack.py <thư mục wav>`; `node tools/test_voice.js`. Tệp wav gốc không commit; mất thì thu lại được.
- **Cao độ:** bộ đọc hay đẩy câu ngắn cao hoặc thấp hơn giọng thường cả chục nửa cung ("Hít vào, hạ xuống" từng cao hơn 9 nửa cung), nghe không giống người Việt nói. `tools/voice/pitch.py` đo cao độ từng câu so với giọng đọc câu dài, có bù theo thanh điệu; `record.py` thu một câu nhiều lượt rồi giữ lượt gần giọng thường nhất, chỉ thu lại câu lệch quá 1,3 nửa cung. Đừng cắt câu ngắn ra từ một câu dài: chữ "hít" có khoảng ngắt ở giữa nên hay bị đứt.
- **iPhone:** `navigator.audioSession.type = 'playback'` để vẫn nghe khi gạt nút im lặng; đổi lại nhạc nền có thể tạm dừng.

### 2026-12-31 — Người mẫu nữ cho bài tại nhà, huấn luyện viên giọng nói (Claude, cache v27)
- **Bản nữ đủ 100%:** thêm 102 video và ảnh hai tư thế (93 bài tại nhà, 9 động tác circuit và giãn cơ). Tổng 464 video, 73 MB. `ready_f` và `video_f` là 151/151. `build_data.py` tự gắn `img_f`, `video_f` cho mục trong `demos.json` nếu có tệp trong `f/`.
- **Huấn luyện viên giọng nói:** `app/coach.js` xuất `window.COACH`, dùng giọng `vi` có sẵn của máy, có hàng đợi ưu tiên nên không chồng câu; không có giọng Việt thì chỉ kêu bíp. Lời đọc ở `data/coach.json` (160 động tác, 72 tư thế). Cài đặt ở `S.coach`; giọng đã chọn lưu riêng từng máy ở `tlt_coach_voice_v1`, không đồng bộ.
- **Lời tiếng Anh:** `data/coach_en.json` (tên, cách vào thế, câu nhắc, nhịp thở cho 160 động tác và 72 tư thế, 17 nhóm câu chung) sinh ra `app/coach_data_en.js`. Chọn ở tab Thêm, lưu `S.coach.lang` (`vi` mặc định, `en`); giọng Anh lưu ở `tlt_coach_voice_en_v1`. Chỉ lời đọc đổi, chữ trên màn hình vẫn tiếng Việt.
- **Khi sửa `coach.js`:** mọi câu nói ra phải nằm trong gói `VI` và `EN`, lấy qua `T()`; app gọi `HLV.saySuperset()`, `restStart({ done, next })`, `restStart({ round, rounds })` chứ không tự ghép câu. `cue`, `mistakes`, `caution` chỉ có tiếng Việt nên bản Anh không đọc; tư thế yoga đã chỉnh cho người đau thì bản Anh nhắc xem ghi chú trên màn hình. `test_coach.js` canh không lẫn tiếng Việt.
- **Lịch tại nhà của nữ:** mức trung bình trước đây ra giống nam, nay nghiêng thân dưới và mông (`homeBias`, `splitsLower`, `templatesLower` trong `program_rules.json`). Lịch tạo từ trước không đổi.
- **Kinh nghiệm quay video:** động tác biên độ nhỏ (nhón gót, superman) mà cho khung đầu khác khung cuối thì AI chèn cú đá chân cho đủ 4 giây. Cách chạy được: khung đầu trùng khung cuối, dặn làm hai nhịp chậm, dùng Veo 3.1 Fast (12 tín dụng), xem `home_female_redo.py`. Chọn nhiều video trong thư viện Flow rồi chuột phải để tải một gói nhỏ, khỏi tải cả dự án.
- **Kiểm thử:** 7 bộ kiểm thử và `--assume-ready 1..4` đều 0 lỗi. Edge ẩn: 93 thẻ tại nhà (390px, nữ và nam) và 58 thẻ gym (320px, nữ) đều phát đúng bản; đồng hồ giãn cơ và 40/20 đúng người mẫu.
- **Còn lại:** chưa thử iPhone/Android thật, nhất là giọng đọc (độ trễ, nhạc nền, nút im lặng).

### 2026-12-30 — Mọi động tác đều có video chuyển động (Claude, cache v26)
- **Đủ 100%:** 151 bài trong `catalog.json`, các động tác circuit và giãn cơ, 72 tư thế yoga nam và nữ; bài gym có thêm bản nữ. Tổng 362 video, 64 MB. 38 bài tại nhà trước đây chưa có hình nay có đủ ảnh hai tư thế và video, nên `ready` là 151/151 và bộ tạo lịch dùng hết.
- **Quy tắc giữ lại:** người dùng yêu cầu không động tác nào được để ảnh thường. Thêm bài mới thì phải kèm video.
- **Quy trình:** câu lệnh ở `assets/flow_prompts/` (`video_prompts.py`, `home_prompts.py`, `redo.py`, `home_redo.py`), Veo 3.1 Lite, 4 giây, 720p, 5 tín dụng một video. Tải dự án Flow về rồi chạy `ingest_video.py`: `match` (ghép video với khung đầu), `sheet` (bảng xem), `encode` (cắt, nối, nén), `pair` (ảnh hai tư thế). Cần đặt biến `FFMPEG`.
- **Bảng trong `ingest_video.py`:** `CUT` đoạn lấy, `PICK` bản chọn khi có nhiều video, `FROM_END` video quay từ cuối nhịp về đầu, `PAIR_AT` thời điểm cho ảnh ghép. `CYCLIC` (trong `video_prompts.py`) là bài lặp đều như đi bộ, không đảo chiều.
- **Kinh nghiệm:** chỉ đưa khung đầu thì AI hay đổi động tác (superman thành hít đất, nhón gót thành ngồi xổm). Khóa cả khung cuối, hoặc quay từ tư thế khó hạ về tư thế dễ rồi đảo lại. Bài đi bộ, đá chân: cho khung đầu trùng khung cuối. Xem trước ngay trong Flow rồi mới tải, vì gói tải về là cả dự án.
- **Mất mạng:** `<video>` xin theo đoạn (206) nên service worker không lưu; app hiện ảnh nền thay thế.
- **Kiểm thử:** cả 5 bộ kiểm thử và `--assume-ready 1..4` đều 0 lỗi; mở lần lượt 223 thẻ thư viện ở 390×844, thẻ nào cũng phát được video và không tràn; xem thêm ở 320px.
- **Còn lại:** bài tại nhà chỉ có người mẫu nam. Chưa thử iPhone/Android thật.

### 2026-12-29 (tối, tiếp) — Yoga 72 tư thế, 4 mức; gym thêm 12 bài (Claude, cache v25)
- **Yoga:** thêm 30 tư thế (10 trung bình, 10 khó, 10 chuyên nghiệp). `level` trong `yoga.json` là 1..4; trường mới `pos_text` (Chống tay, Lộn ngược: chữ hiện thay cho `position`) và `caution` (lời cảnh báo).
- **Mức của người tập:** `LEVELS` trong `app/yoga.js` thêm `advanced`. App lưu riêng ở `S.profile.yogaLevel`; `S.profile.level` vẫn chỉ 3 mức cho lịch tạ, đừng ghi `advanced` vào đó.
- **An toàn:** tư thế mức 4 chỉ làm tư thế chính, giữ ngắn, luôn có bước chuẩn bị trước đó (`prep`); từ 55 tuổi, dưới 16 tuổi hoặc BMI từ 30 thì chỉ tới mức 3 và không lộn ngược. `test_yoga.js` canh các luật này.
- **Nguồn tham khảo về an toàn:** Cramer 2013 (PMC3797727), Cramer 2018 (PubMed 28958637), khảo sát 2019 (doi 10.1186/s12906-019-2612-7), NC State Yoga. Số giây giữ là ước lượng thận trọng, không có nguồn chuẩn.
- **Gym:** 58 bài, 12 bài mới đều dùng dụng cụ đã có trong danh sách.
- **Hình (30/12):** đã nhập đủ 60 hình yoga và 24 hình gym, nâng tổng lên 260 hình (58 bài gym, 72 tư thế, mỗi thứ bản nam và bản nữ). Ảnh gốc ở `assets/flow_in/` (không commit).
- **Chuyển động gym:** `analyze_poses.py` có thêm `MANUAL_ERASE` (ô xóa mũi tên khai tay, chạy lại không mất nữa), `FIXED_FRAME` (khớp theo khung máy Smith) và `STILL` (ảnh không tách được, chỉ xem ảnh tĩnh: `chat-cui-cap-tu-duoi` bản nữ, cờ `still_f`). Bản nữ thiếu `pose_f` thì không mượn `pose` của nam. Bài nhón bắp chân đổi nhãn thành "Hạ gót" và "Nhón cao".
- **Còn lại:** yoga là ảnh đứng yên, gym là hòa hai tư thế, chưa có video. Chưa thử iPhone/Android thật.

### 2026-12-29 (tối) — Đổi lịch có hiệu lực ngay, căn chuyển động hình gym (Claude, cache v24)
- **Lỗi đã sửa:** lịch mới luôn mặc định bắt đầu 8/2/2027 nên chọn xong mà hôm nay vẫn là lịch Tết, app không nói gì. Giờ trình tạo lịch hỏi **Từ hôm nay** (mặc định) hay **Sau Tết, chọn ngày**; lịch chưa tới ngày có nút **Dùng từ hôm nay**.
- **`S.programs.history`** = mốc đổi lịch `[{ from, id }]`. `programForDate()` xét mốc mới nhất trước, nên ngày đã tập vẫn thuộc lịch cũ. Mọi chỗ đổi lịch phải đi qua `switchProgram()`, đừng gán thẳng `activeId`. Dữ liệu cũ không có `history` vẫn chạy như trước.
- **Hình gym:** đã chạy `analyze_poses.py` cho 46 bài nam và 46 bài nữ (`pose`, `pose_f`), hai tư thế khớp chỗ đứng khi hòa hình. Đây vẫn là **hòa hai tư thế, chưa phải video**. Yoga vẫn là ảnh đứng yên. Ba hình `day-nguc-may`, `day-vai-may` (nữ), `dang-hong-may` (nữ) có ô xóa mũi tên khai tay trong `media.json`, chạy lại công cụ sẽ mất.
- **Đang làm tiếp:** mở rộng kho yoga và cho chọn 4 mức Dễ, Trung bình, Khó, Chuyên nghiệp (hiện có 29 dễ, 11 trung bình, 2 khó).

### 2026-12-29 (chiều) — Tài khoản và đồng bộ, đã nối Firebase thật (Claude, cache v23)
- **Trạng thái:** đã nối dự án Firebase `tap-tai-nha` (gói Spark, Email/Password, Firestore Singapore, luật đã đăng). `app/account_config.js` có mã thì tab Thêm hiện mục Tài khoản; để trống thì ẩn hoàn toàn. Sửa `firebase/firestore.rules` phải tự đăng lại trong Firebase.
- **Lõi:** `app/account.js` gọi REST, không thư viện. Khóa `tlt_state_v1` giữ nguyên là dữ liệu đang dùng; thêm `tlt_account_v1`, `tlt_sync_base_v1`, `tlt_guest_v1`, `tlt_state_u_<uid>`. Ảnh tiến độ không gửi lên, mỗi tài khoản một kho IndexedDB `tlt_photos_u_<uid>`.
- **Khi sửa `S`:** luôn gọi `save()` để được đồng bộ. Đừng giữ tham chiếu lâu tới `S.logs[...]`, vì đồng bộ có thể thay cả `S`.
- **Service worker:** lúc cài bỏ qua bộ nhớ đệm của trình duyệt (`cache: 'reload'`) để bộ dùng khi mất mạng không lẫn bản cũ.
- **Kiểm thử:** `test_account.js` (Firebase giả, `tools/fake_firebase.js`) và các bài cũ 0 lỗi; đi trọn vòng đăng ký, máy thứ hai, đăng xuất, xóa bằng Edge ẩn ở 390px sáng và 320px tối. `tools/live_account.js` với Firebase thật: 31 kiểm tra 0 lỗi, gồm 14 kiểu truy cập trái phép đều bị luật chặn; Edge ẩn nối Firebase thật ở cả hai cỡ cũng đạt, tài khoản thử đã xóa. **Chưa thử iPhone/Android thật, chưa đọc thử thư xác nhận và thư đặt lại mật khẩu trong hộp thư thật.** Chưa gắn tag.

### 2026-12-29 — Gộp Gym và Yoga, nam và nữ (Claude, cache v22)
- **Đã gộp vào `main`:** 4 nhánh làm song song: dữ liệu gym, dữ liệu yoga, giao diện, hình đợt đầu. Khuôn dữ liệu và ai sửa file nào: `docs/HOP_DONG_GYM_YOGA.md` (thay cho phần dự kiến trong `KIEN_TRUC_MO_RONG.md`).
- **Gym:** 46 bài `place: "gym"` trong `catalog.json`/`media.json`; lịch có `params.place = 'gym'`, không có `place` là tại nhà. Nấc tạ lấy từ `Generator.weightStep()`. Số hiệp mỗi nhóm cơ vượt trần `weeklyVolume` nhiều nhất 2.
- **Yoga:** `data/yoga.json` (42 tư thế) và `app/yoga.js`; lịch có `kind: 'yoga'`, khối `yoga_flow`, buổi nhẹ lưu ở `params.lightDates`. Người đau từ 3 chỗ trở lên còn ít tư thế nên buổi dài phải lặp vòng.
- **Đồng hồ giãn cơ:** `startCooldownTimer(minutes)` theo số phút của khối; từ 9 phút thì làm 2 lượt.
- **Hình:** đủ 176 hình (gym 46 nam + 46 nữ, yoga 42 nam + 42 nữ), khoảng 3,4 MB. Công cụ và câu lệnh: `assets/flow_prompts/`. Chưa chạy `analyze_poses.py` cho hình gym nên chưa có chuyển động, chưa có video. `nhon-dap-dui` (cả hai bản) chưa thấy rõ động tác nhón gót, đã thử vẽ lại không được; phần chữ đã nói rõ.
- **Kiểm thử:** `test_gym.js`, `test_yoga.js`, `test_buddy_chat.js`, `test_generator.js` (và `--assume-ready 1..4`) 0 lỗi; tạo trọn cả ba loại lịch bằng Edge ẩn ở 390px và 320px, sáng và tối; mất mạng vẫn mở được. Chưa thử iPhone/Android thật. **Chưa gắn tag.**

### 2026-12-25 (tối, tiếp) — 11 hoạt hình vẽ riêng cho màn chơi (Claude, vẫn cache v21)
- **Mới:** `tickle, sneeze, startle, shy, eat, full, spicy, dizzy, dance, petted, sleep` trong `app/img/buddy/moves/` (khoảng 8,6 MB), khai báo ở `PLAYS` trong `buddy-clips.js`. `wake` chiếu ngược tấm `sleep`.
- **Khác với `CLIPS`:** khung đầu trùng đúng dáng ngồi của `lan.webp`; `box` là chỗ của khung trong ô vuông canvas nên không cần căn tay. Khi chuyển, `buddy.js` chỉ hòa hình 0,13 giây, không thu người như khi đổi dáng tập.
- **Tải:** mở màn chơi thì `BuddyClips.warm()` tải dần vào bộ nhớ đệm (bỏ qua nếu máy bật tiết kiệm dữ liệu). Phản ứng chờ mở tranh tối đa 0,5 giây (`hold`), quá thì dùng dáng tạm trong `DOB`.
- **Cách tạo thêm:** xuất dáng ngồi từ app lên nền `#FF00FF` 1920×1080 (ô canvas 930 px đặt ở x 495, y 130), đưa vào Google Flow làm **cả khung đầu lẫn khung cuối**, video 4 giây 720p, rồi tách nền và căn theo đúng ô đó.
- **Kiểm thử:** `node --check` đạt; `test_buddy_chat.js`, `test_generator.js` (hiện tại, `--assume-ready 1..4`) 0 lỗi; Edge ẩn 390px và 320px, sáng và tối, 0 lỗi console. Chưa thử trên iPhone/Android thật. **Chưa gắn tag.**

### 2026-12-25 (tối) — Chơi với linh thú: chạm, vuốt, cho ăn, dỗ ngủ (Claude, cache v21)
- **Khung chơi:** nút "Chơi" ở màn Hôm nay mở `openChat(view)`. `data-view="play"` là màn chơi (linh thú to, 4 nút Cho ăn, Dỗ ngủ, Làm trò, Nhắn tin); `data-view="talk"` là khung nhắn tin cũ. Màn chơi nói bằng bong bóng qua `petSays()`.
- **Chạm theo chỗ:** `Buddy.zoneAt(cv, x, y)` đổi điểm chạm sang vùng `head, horn, ear, nose, cheek, belly, tail, foot`, tính theo dáng ngồi của `lan.webp`. Câu và động tác từng vùng nằm ở `TOUCH` trong `buddy-chat.js`. Kéo ngón tay là vuốt ve (`Buddy.keep`), chọc 6 cái liền thì chóng mặt.
- **Cho ăn:** thêm món vào `FOODS`. Chạm thì món bay vào miệng, kéo thì linh thú há miệng chờ (`Buddy.mouth(cv, 0..1)`). Ăn 6 món liền thì no, 20 giây tiêu một món. Chỉ để vui, **không** ghi vào dinh dưỡng của người dùng và không lưu lại.
- **Dỗ ngủ:** `setNight()`; chọc 3 cái, cho ăn hoặc nhắn tin thì thức.
- **Hiểu câu phủ định:** "không buồn", "hết mệt", "không khỏe", "bạn có buồn không" đã hiểu đúng. Các luật này đứng ngay trước luật đau nhức, sau luật an toàn.
- **Không làm nhại giọng** theo ý chủ dự án, nên app không xin quyền micro.
- **Kiểm thử:** `node --check` đạt; `test_buddy_chat.js` và `test_generator.js` (hiện tại, `--assume-ready 1..4`) 0 lỗi; Edge ẩn 390px sáng và 320px tối, giả lập ngón tay chạm, vuốt, kéo đồ ăn, cùng phím Enter: 0 lỗi console, không tràn ngang. Chưa thử trên iPhone/Android thật. **Chưa gắn tag.**

### 2026-12-25 (chiều, tiếp) — Linh thú trò chuyện và làm trò (Claude, cache v20)
- **Vai của linh thú:** đang tập dở thì nó làm động tác của buổi; ngoài buổi tập (chưa bắt đầu, đã xong, ngày nghỉ) thì đứng chơi, làm trò, cứ 14 giây tự nói một câu. Chạm vào thì nó nói và làm trò khớp với câu đó.
- **`app/buddy-chat.js`** (`window.BuddyChat`): chỉ là hàm thuần, không đụng giao diện. `create(getCtx)` trả về `open()` và `send(câu)`; mỗi câu trả lời là `{ text, anim, ms, chips, set }`. Bảng ý định `R` xét **từ trên xuống**, nên ý cụ thể phải đứng trước ý chung (ví dụ "buồn ngủ" trước "buồn"). Người dùng gõ có dấu thì so có dấu, gõ không dấu thì so không dấu. Mẫu bắt đầu bằng `=` là phải khớp cả câu.
- **An toàn:** câu về đau ngực, khó thở, choáng, hoặc muốn tự hại được xét **trước mọi thứ**, kể cả khi đang chơi. Đừng chuyển xuống dưới.
- **`app/app.js`:** `buddyContext()` gom trạng thái buổi tập, nước, đạm; `openChat()`, `chatReply()`, `chatFit()` (thu khung khi bàn phím hiện). `S.buddy.call` là tên linh thú gọi người dùng, dữ liệu cũ tự điền rỗng. Nội dung chat **không** lưu lại.
- **Thêm câu mới:** thêm vào `JOKES`, `RIDDLES`, `DARES` hoặc bảng `R`, rồi chạy `node tools/test_buddy_chat.js`.
- **Kiểm thử:** `node --check` đạt; `test_buddy_chat.js` 0 lỗi; `test_generator.js` hiện tại và `--assume-ready 1..4` đều 0 lỗi; Edge ẩn 390px sáng và 320px tối, 0 lỗi console, không tràn ngang, khung chat vừa khi bàn phím hiện (giả lập bằng cách thu màn hình). Chưa thử trên iPhone/Android thật. **Chưa gắn tag.**

### 2026-12-25 (chiều) — 12 động tác vẽ riêng cho linh thú (Claude, cache v19)
- **Mới:** `app/buddy-clips.js` (`window.BuddyClips`) và 12 tấm `app/img/buddy/moves/*.webp`: `stquad`, `stham`, `stpigeon`, `stchest`, `stshoulder`, `stchild`, `stcobra`, `sideplank`, `hollow`, `chop`, `dip`, `burpee`. Mỗi tấm xếp 5 khung một hàng, nền trong. Tổng khoảng 6 MB, cần tấm nào mới tải tấm đó, nên **không** nằm trong `SHELL` của `sw.js`; nút tải sẵn ngoại tuyến có tải cả 12 tấm.
- **Cách chạy:** `BY_NAME` trong `buddy.js` gán tên bài; `CLIPS` khai báo số khung, cỡ khung và `mode`: `rep` đi rồi về theo nhịp, `hold` vào tư thế rồi giữ và thở, `loop` chạy vòng (`at` là thời điểm của từng khung). Tấm chưa tải xong hoặc mất mạng thì dùng dáng `alt`. Lúc nghỉ, `tickInterval()` tải sẵn tấm của bài kế tiếp.
- **Cách tạo thêm:** vẽ nhân vật trên nền hồng `#FF00FF` trong Google Flow, làm video 3 giây, tách nền theo `min(R,B) - G`, rồi chọn khung theo **lượng chuyển động** (đoạn nhanh lấy dày) để không bị bóng mờ khi hòa hai khung. Động tác nhảy phải để nhân vật cao khoảng nửa khung. Bài có đồ vật (ghế) chỉ dùng khung đầu, đừng đưa khung cuối, kẻo đồ vật bị biến dạng.
- **Kiểm thử:** `node --check` đạt; `test_generator.js` hiện tại và `--assume-ready 1..4` đều 0 lỗi; đồng hồ giãn cơ chạy đủ 7 tư thế, plank nghiêng, burpee, chống đẩy ghế ở 390px tối và 320px sáng, không tràn ngang. Chưa thử trên iPhone/Android thật. **Chưa gắn tag.**

### 2026-12-25 — 11 hình và 11 video cho circuit và giãn cơ (Claude, cache v18)
- **Mới:** ảnh `.webp` và video `.mp4` cho `bat-nhay`, `squat-nhay`, `chay-nang-goi`, `burpee`, `gian-dui-truoc`, `gian-dui-sau`, `bo-cau`, `gian-nguc`, `gian-vai`, `em-be`, `ran-ho-mang`. Tạo bằng Google Flow (ảnh Nano Banana 3, video Omni 1.2 Flash). `ready: 55`, `video: 52` trong kho bài, cộng 9 mục trong `demos.json`.
- **`data/demos.json`:** chứa động tác **không** thuộc kho xếp lịch (bật nhảy, burpee, 7 tư thế giãn cơ), để riêng để bộ tạo lịch không chọn nhầm. Tên phải khớp `STRETCH_STEPS` và tên bài circuit. `alias` nối tên gọi khác ("nâng cao đùi" sang "Chạy nâng gối cao"). `build_data.py` chỉ lấy mục đã có ảnh.
- **`app/app.js`:** `getMedia()` tra `media`, rồi `alias`, rồi `demos`; `demoChips()` vẽ hàng hình nhỏ ở thẻ Cardio và Giãn cơ; `precacheAllMedia()` tải sẵn cả các hình này.
- **Kinh nghiệm tạo video nhảy:** người trong ảnh mở đầu phải nhỏ (đứng cao khoảng nửa khung), nếu không tay sẽ bị cắt ở đỉnh nhảy. Bài giãn cơ nào khung đầu và khung cuối lệch nhau thì cho chạy tới rồi lui để lặp liền mạch.
- **Linh thú:** nâng cao đùi dùng dáng chạy nâng gối (trước đó nhận nhầm thành bật nhảy).
- **Kiểm thử:** `node --check` đạt; `test_generator.js` hiện tại và `--assume-ready 1..4` đều 0 lỗi; 390px tối và 320px sáng không tràn ngang; 11 video phát được. Chưa thử trên iPhone/Android thật. **Chưa gắn tag.**

### 2026-12-24 (tối) — Linh thú bạn tập và bảng màu thể thao (Claude)
- **Lý do:** người dùng nói bản "Cành mai" giống app ngân hàng/app lịch, muốn có linh thú tập cùng như một người bạn. Bản này **thay thế** bản "Cành mai rạng đông" ở mục dưới; `app/scene.js` đã xóa. Cache **`tap-den-tet-v17`**. **Chưa gắn tag.**
- **`app/buddy.js`** (`window.Buddy`): bẻ cong tranh (`app/img/buddy/lan.webp`) và cánh tay rời (`lan-tay.webp`: cẳng tay, bắp tay, quả tạ) bằng WebGL2 rồi chép sang `canvas[data-buddy]`. Hàm: `animFor(tên bài, catalog)`, `sync`, `set`, `pose` (theo nhịp 3-2-1), `react`, `tap` (chạm vào, mỗi lần một trò), `confetti`. Dừng khi khuất màn hoặc ẩn app, đứng yên khi máy giảm chuyển động; động tác tập chuyển sang `buddy-rig.js`; máy không có WebGL2 thì hiện tranh nhún nhẹ.
- **Thêm bài mới:** động tác của linh thú lấy từ `pattern` trong `data/catalog.json`. Pattern mới thì thêm một dòng vào `BY_PATTERN`.
- **`app/app.js`:** `buddyStats()` (4 buổi một cấp, trang phục mở ở buổi 0/8/24, tính từ `S.logs[*].done`), `sessionTone()`, `sessionAnims()`, `currentAnim()`, `syncThemeColor()`. State thêm `S.buddy = { name }`, `normalizeState()` tự điền cho dữ liệu cũ; key `tlt_state_v1`, `v: 1` giữ nguyên.
- **Nhân vật:** kỳ lân chibi theo tranh người dùng chọn, tên mặc định "Lân". Ba mức (`data-stage`): Linh thú nhỏ, Sừng phát sáng (buổi 8), Hào quang vàng (buổi 24), vẽ trong shader.
- **`app/buddy-rig.js`** (`window.BuddyRig`): bộ khớp cho 39 động tác tập. Khớp cắt từ bộ tranh bốn góc nhìn (thẳng, chếch, ngang, sau lưng) người dùng tạo bằng AI (`lan-goc.webp`; vị trí từng khớp ở `ATLAS`), vẽ thành dải tam giác nên tay chân gập mềm. Có 5 bộ dáng: `stand` (đứng), `HINGE` (gập hông), `PRONE` (chống tay), `SUPINE` (nằm ngửa), `level` (thân ngang tự do).
- **Nổi khối 3D:** `lan-sau.webp` là độ sâu (nén không mất dữ liệu, đừng nén lại kẻo viền sừng gợn sóng), `lan-noi.webp` là hướng bề mặt để chiếu sáng. Hàm `turn()` trong shader dò tia theo độ sâu nên phần khuất bị che đúng khi quay đầu; `lit()` lo ánh sáng. Góc quay là `Yaw` (ngang) và `Pitch` (dọc). Hướng mặt từng dáng tập ở `DIR` trong `buddy-rig.js`; `aim()` trong `buddy.js` thêm ngó nghiêng tự nhiên và nhìn theo ngón tay. Máy yếu bị giật thì tự giảm độ nét.
- **Ba góc đầu:** `HEADS` ghi tọa độ mắt, miệng, tai cho góc thẳng `F`, chếch `Q`, ngang `S` (lật lại cho bên kia). `pick()` chọn góc theo `Yaw`, phần lệch còn lại do `turn()` xoay, đổi góc thì hai hình hòa nhau trong 0,12 giây. Trò `spin` xoay cả người bằng bốn hình `rF/rQ/rS/rB`. Dáng ngồi vẫn dùng tranh gốc `lan.webp`. Miệng ở góc nhìn ngang chưa há được.
- **Hình 3D + linh thú tập chung (25/12, cache v18):** linh thú không thay hình 3D mà đứng cạnh. Màn đếm giờ: `showDemo()` trong `app.js` chiếu video của bài đang tập vào `#iv-demo` (lúc nghỉ thì chiếu bài kế tiếp). Hướng dẫn và cửa sổ phóng to: `renderPoseViewer(..., { buddy: poseBuddy(name) })`. Bài chưa có hình 3D thì chỉ có linh thú, thêm ảnh/video là tự hiện.
- **Thêm động tác tập:** viết một hàm trong `MOVES`, thêm nhịp vào `PERIOD`, rồi gán tên bài trong `BY_NAME` của `buddy.js`. Cả 93 bài trong kho đều đã có động tác. **Trò diễn** (vẫy tay, nhào lộn…) vẫn viết trong `DOB` của `buddy.js`. Tổng cộng 57 kiểu, cộng 12 kiểu trong `buddy-clips.js`.
- **Giới hạn:** vài bài gần giống nhau dùng chung dáng (mọi kiểu lunge), và bài không tạ vẫn có thể thấy linh thú cầm tạ (squat tay không, gập hông tay không).
- **Thay tranh:** các số tọa độ trong shader (mắt, tai, đuôi, chân) gắn với đúng bức tranh này. Đổi tranh thì phải đo lại.
- **Quy ước màu, thay quy ước cũ:** cam (`--cta`) là hành động chính; cam đậm (`--leaf`) là chữ bấm được; xanh lá (`--good`) là đã xong; đỏ (`--accent`) là ngày nghỉ. Mỗi loại buổi một màu qua `data-tone`, chữ trên các mảng này luôn là `--ink`.
- **Sửa kèm:** `.interval` dùng biến `--band` không còn tồn tại nên màn đồng hồ mất nền; đã gán màu thật.
- **Kiểm thử:** `node --check` đạt; `test_generator.js` hiện tại và `--assume-ready 1..4` đều 0 lỗi; chụp 28 màn mỗi cấu hình bằng Edge ẩn (390px sáng và tối, 320px sáng), 0 lỗi console, không tràn ngang; dữ liệu cũ mở được, đổi tên linh thú còn sau khi nạp lại; mất mạng linh thú vẫn hiện; CPU chậm 4 lần vẫn mượt; tương phản chữ >= 4,5. Chưa thử trên iPhone/Android thật.
- **Antigravity:** đọc lại `app/` trước khi sửa. Ảnh/video bài tập giữ quy trình nền `#f7f3ed` như cũ.

### 2026-12-24 — Giao diện mới "Cành mai rạng đông" (Claude, người dùng cho Claude toàn quyền chỉnh giao diện)
- **Phạm vi:** giao diện, câu chữ và biểu tượng app. File: `app/scene.js` (mới), `app/style.css`, `app/app.js`, `app/ui.js`, `app/index.html`, `app/manifest.webmanifest`, `app/sw.js`, `app/icons/*`. Cache nâng đồng bộ lên **`tap-den-tet-v16`** và thêm `scene.js` vào `SHELL`. Không đổi dữ liệu, bộ tạo lịch, key `tlt_state_v1`, `normalizeState()`. **Chưa gắn tag.** (Commit `ab171e5` là bản "tờ lịch bloc" trung gian, đã được thay.)
- **Ý tưởng:** mỗi buổi tập là một nụ mai, tập xong thì nở. Trời chuyển từ đêm sang bình minh khi gần Tết. Nụ của buổi hôm nay phát sáng và hé dần theo số hiệp đã tick. Xong buổi: hoa lớn bung nở, cánh mai rơi, bấm "Xem trên cành mai" để thấy bông mới. Chạm vào cảnh thì cành rung. Đổi ngày thì có gió.
- **`app/scene.js`** (`window.Scene`): vẽ bằng canvas, không ảnh, không thư viện, chạy khi mất mạng. Khoảng 30 hình/giây, dừng khi cuộn khỏi màn hoặc ẩn app, đứng yên khi máy bật giảm chuyển động. Hàm: `sync`, `syncBud`, `setOpening`, `gust`, `pop`, `bigBloom`, `storm`, `flowerURL` (đưa hình hoa vào biến CSS `--flower` cho lịch).
- **`app/app.js`:** `bloomStats()`, `renderHero()`, `turnPage()`, `calIcons()`. **`app/ui.js`:** `UI.lunarDate()`, `UI.lunarText()` (âm lịch, thuật toán Hồ Ngọc Đức, múi giờ +7). Id `blk-N` và `session-bar` giữ nguyên.
- **Quy ước màu, giữ khi làm tiếp:** vàng mai (`--cta`) là hành động chính; xanh (`--leaf`, `--bar`) là chữ bấm được và mục đang chọn; hồng (`--accent`) là ngày nghỉ; bông mai là đã tập. Không quay lại nền kem, nhãn VIẾT HOA hay emoji làm icon trạng thái (dùng `UI.icon`).
- **Ảnh và video bài tập:** giữ nguyên file. CSS hòa nền kem vào phông `--studio` bằng `mix-blend-mode: multiply`, nên **ảnh mới vẫn làm nền phẳng `#f7f3ed` như quy trình cũ**, không cần tạo lại.
- **Kiểm thử:** `node --check` đạt; `test_generator.js` hiện tại và `--assume-ready 1..4` đều 0 lỗi; chụp hơn 30 màn bằng Edge ẩn (390px sáng và tối, 320px sáng), 0 lỗi console, không tràn ngang; mất mạng vẫn chạy; CPU chậm 4 lần vẫn mượt; tương phản chữ >= 4,5; âm lịch đúng 10 mốc, có tháng nhuận 2025. Chưa thử trên iPhone/Android thật.
- **Claude review `v3.1.0-img`:** Việc 1 và Việc 2 đạt. Còn vết ố vàng rất nhạt cạnh bắp chân trong `squat-tay-khong.webp`, sửa khi tiện, không chặn phát hành.
- **README** đã cập nhật theo giao diện mới, kèm ảnh `docs/img/giao-dien.webp` (số liệu thử). Khi giao diện đổi thì cập nhật cả hai.
- **Antigravity:** đọc lại `app/` trước khi sửa. Việc 3 (thử lại máy tạo ảnh) vẫn như phiếu bên dưới.

### 2026-12-23 — `v3.1.0-img` (Việc 1 & Việc 2 xong, Antigravity bàn giao → Claude)
- **Trạng thái:** hoàn thành **Việc 1 (bộ tạo lịch)** và **Việc 2 (san nền ảnh + xóa chấm đỏ + sửa cross-fade Canvas)** của phiếu `v3.1.0-img`, đồng thời đã nạp **3 ảnh nam đã được người dùng duyệt** (`hit-dat-tua-ban`, `hit-dat-chong-goi`, `squat-tay-khong`, đã qua bước san nền `#f7f3ed`) vào `app/` (`ready: 53`, `ready_f: 0`, `video: 50`, `video_f: 0`). Nâng cache đồng bộ lên **`tap-den-tet-v14`**. **Chưa gắn tag** (đang chuyển sang Việc 3: thử máy tạo ảnh nội bộ).
- **Không đổi:** key `tlt_state_v1`, `v: 1`, `normalizeState()`, không đụng `docs/BOI_CANH.md`, không ghi email/tên tài khoản hay dữ liệu cá nhân vào repo.
- **Chi tiết Việc 1 (`app/generator.js`, `tools/test_generator.js`):**
  1. **Thêm `--assume-ready N` (`1..4`) và `--assume-slugs`** vào `tools/test_generator.js`, in **tổng số lỗi thật** kèm phân loại lỗi (không bỏ hay nới bất kỳ điều kiện kiểm thử nào).
  2. **Sửa 1b (tuần 1 thiếu bài đẩy ở 30p/BMI 31):** thêm `pickSlotToDropForTime()` khi rút gọn buổi vượt giờ — ưu tiên bỏ bài đơn khớp hoặc ô đẩy/kéo trùng trong cùng buổi, tuyệt đối không bỏ ô đẩy cuối cùng trong tuần.
  3. **Sửa 1a (kéo < đẩy ở cả `bw`, `full` 5d và `db1` 3d liền ngày):** sửa `ensurePullGePush()` kết hợp vòng hội tụ cuối với `enforceNonConsecutiveHeavy()` & `balanceSessionTimes(avoidGrowingPush)`. Tăng hiệp bài kéo luôn kiểm tra `maxAllowed` và không vi phạm nặng 2 ngày liền (`canAddSetsSafely`); nếu buổi kéo đã sát giờ thì không tự tăng gây tràn giờ rồi bị cắt ngược ở bước sau mà chuyển sang giảm bài đẩy ở buổi khác; khi bài kéo đã kịch trần và bài đẩy còn 2 hiệp, bỏ bớt 1 ô đẩy (ưu tiên buổi ≥ 2 bài đẩy, luôn giữ ≥ 1 bài đẩy/tuần) và thay bằng `Superman` nếu hợp lệ (không tính là kéo), không thì bài bụng chưa dùng trong buổi.
- **Chi tiết Việc 2 (`tools/ingest_flow.py`, `tools/analyze_poses.py`, `app/pose_player.js`):**
  1. **San nền phẳng `#f7f3ed` (`flatten_studio_background` trong `tools/ingest_flow.py`):** áp dụng cho cả ảnh ghép sẵn 2 tư thế lẫn từng ảnh trong `stitch_start_end()`. Tự nhận đường nối dọc giữa ảnh (như `hit-dat-chong-goi_m.jpg`) để ước lượng bề mặt ánh sáng nền riêng từng nửa rồi chia chuẩn hóa về `#f7f3ed`, giữ trọn người/tay/giày xám/thảm xám/ghế và bóng tiếp đất sát chân, kéo êm bóng tường loang xa chủ thể về `#f7f3ed`.
  2. **Xóa sạch chấm đỏ & đuôi mũi tên mảnh (`tools/analyze_poses.py`):** mở rộng quét điểm đỏ nhạt/chấm rời trong rãnh giữa kèm lọc màu da (`G - B <= 16`) để xóa sạch đuôi mũi tên ở `hit-dat-tua-ban` mà không đụng mặt người hay 50 ảnh cũ (`50/50` ảnh cũ `0` lỗi).
  3. **Sửa lỗi cắt khung ngang khi cross-fade Canvas (`app/pose_player.js`):** dựng Pose B trên buffer toàn khung (`CW×CH` cùng nền `bg`) trước khi pha tuyến tính lên Pose A, khử hoàn toàn đường cắt ngang chữ nhật khi Pose B thấp hơn Pose A (và vẽ thẳng Pose B khi `blend >= 0.995`).
- **Kiểm thử đã chạy:**
  - `python tools/build_data.py` → `app/data.js (284 KB) · catalog 93 bài (ready: 53, ready_f: 0, video: 50, video_f: 0)`.
  - `node -c` toàn bộ 8 file JS trong `app/`: **đạt 0 lỗi**.
  - `node tools/test_generator.js` đủ **6 giai đoạn** (hiện tại `ready: 53`, chỉ 3 bài nam, `--assume-ready 1`, `2`, `3`, `4`): **cả 6/6 đạt `KẾT QUẢ: 0 lỗi!`**.
  - Thử `stitch_start_end()` trên người thật cắt từ cả 3 ảnh gốc chưa san nền → nền phẳng `#f7f3ed`, không khung vuông, `analyze_poses.py` bắt chuẩn cả 2 tư thế và mũi tên đỏ.
  - QA mobile `390×844` (cổng sạch `8775`, đã xóa cache cũ): **0 console error**, **0 HTTP ≥ 400**, Thư viện hiện `53 bài` + huy hiệu `Mới`; mở cả 3 bài (`Hít đất tựa bàn`, `Hít đất chống gối`, `Squat tay không`) ở cả **Hoạt ảnh (Canvas ~82% & 100%)** lẫn **2 tư thế**: không còn khung vuông, không đường cắt ngang cross-fade, không đường nối giữa, không chấm đỏ, tay/giày/thảm/ghế sắc nét.
- **Việc tiếp theo:** thực hiện **Việc 3** — thử lại máy tạo ảnh nội bộ (`image-generator`) kèm `assets/flow_refs/` cho 3 ảnh đầu (`lunge-lui` nam, `cau-mong` nam, `hit-dat-tua-ban` nữ) để gửi người dùng duyệt.

### 2026-12-23 — Phiếu giao việc `v3.1.0-img`: thôi tự động Flow, ưu tiên ảnh, sửa bộ tạo lịch trước (Claude → Antigravity)
- **Dừng hẳn việc tự động bấm trên Google Flow.** Flow kiểm tra ẩn ngay ở nút tạo, không có ô cho người dùng bấm giúp. Antigravity dừng lại là đúng. Phiếu `v3.1.0-flow` khép lại; `v3.1.0-api` vẫn gác cho tới khi người dùng chọn.
- **Lô 1 phát hành bằng ảnh trước**, video làm sau. App đã chạy hoạt ảnh canvas khi bài chưa có video (Claude đã thử, chạy đúng).
- **3 ảnh nam tạo hôm 22/12 trong `assets/flow_in/lo1/` đạt về tư thế và nhân vật**, giữ lại, không tạo lại: `hit-dat-tua-ban_m.jpg`, `hit-dat-chong-goi_m.jpg`, `squat-tay-khong_m.jpg`. **Người dùng đã duyệt cả 3 ảnh ngày 23/12/2026**; dùng chúng làm chuẩn về góc máy, tỉ lệ và ánh sáng cho các ảnh sau. Vẫn phải qua bước san nền ở việc 2 trước khi đưa vào `app/`.

Claude chạy thử `ingest_flow.py --lo 1` với 3 ảnh đó trên một bản sao và thấy 2 lỗi phải sửa **trước khi đưa bất kỳ ảnh mới nào lên app**:

#### Việc 1 (nặng): bật bài mới thì bộ tạo lịch không đạt kiểm thử
Hiện báo 0 lỗi chỉ vì chưa bài mới nào `ready`. Giả lập có ảnh rồi chạy lại đủ 784 lịch:

| Giai đoạn | Tổng lỗi | Kéo < đẩy | Tuần 1 thiếu bài đẩy |
|---|---|---|---|
| Chỉ 3 ảnh nam hiện có | 145 | 129 | 16 |
| Đủ lô 1 | 129 | 129 | 0 |
| Đủ lô 1–2 | 145 | 129 | 16 |
| Đủ lô 1–3 | 208 | 192 | 16 |
| Đủ cả 43 bài | 200 | 192 | 8 |

- **1a. Kéo < đẩy** (hầu hết ở bộ tay không). Tay không chỉ có 1 bài kéo là Nằm sấp chữ Y–T, trong khi số bài đẩy tăng lên, mỗi bài không giảm được dưới 2 hiệp. Bước 6 cân bằng kéo/đẩy hết cách thì bỏ cuộc. **Sửa:** khi bài kéo đã kịch trần và bài đẩy đã còn 2 hiệp, **bỏ bớt một ô đẩy** (bỏ ở buổi có từ 2 bài đẩy trở lên, giữ ít nhất 1 bài đẩy mỗi tuần) và thay bằng Superman nếu có, không thì bài bụng chưa dùng trong buổi. Không tính Superman là bài kéo; không nới điều kiện kiểm thử.
- Có một phần lỗi 1a ở bộ đủ dụng cụ 5 ngày (16 lỗi ở lô 1 và lô 2) và 1 lỗi ở bộ 1 quả tạ 3 ngày: đã có đủ bài kéo mà vẫn lệch. Tìm nguyên nhân riêng, đừng chỉ sửa cho tay không.
- **1b. Tuần 1 thiếu bài đẩy** (BMI 31, buổi 30 phút, 3–4 ngày). Ví dụ `db1`, 4 ngày, Giảm mỡ: Thân trên A còn Chèo tạ + Bay vai sau + Dead bug, Thân trên B còn Chèo tạ + Pullover + Dead bug, không có bài đẩy nào. Sau mọi bước cắt giờ và cân bằng, phải còn ít nhất 1 bài đẩy mỗi tuần.
- **1c. Kiểm thử phải bắt được trước.** Thêm vào `test_generator.js` chế độ `--assume-ready N` (coi mọi bài của lô 1..N là `ready` và `ready_f`, chỉ sửa trong bộ nhớ) và in **tổng số lỗi thật**, không chỉ 30 lỗi mẫu. Chạy 5 giai đoạn: hiện tại, 1, 2, 3, 4. Mỗi lần khoảng 14 giây, chạy song song được.
- **Đạt khi:** cả 5 giai đoạn 0 lỗi, cộng thêm giai đoạn "chỉ 3 bài nam". Không bỏ hay nới điều kiện nào trong bộ kiểm thử.

#### Việc 2: hoạt ảnh lộ khung chữ nhật quanh người
- Ảnh người thật có nền chuyển sáng tối, còn canvas tô nền một màu, nên quanh người hiện một khung sáng hơn, có góc vuông. Thấy rõ ở `hit-dat-chong-goi` và `squat-tay-khong`; `hit-dat-tua-ban` cũng có vệt nhẹ và còn sót một chấm đỏ của mũi tên trong khung đầu. `hit-dat-chong-goi` còn có đường nối dọc giữa ảnh.
- `stitch_start_end()` cũng bị như vậy khi thử với người thật (thử bằng ảnh giả nền phẳng nên không thấy).
- **Sửa ở khâu nhận ảnh:** thêm bước san nền trong `ingest_flow.py`, áp dụng cho cả ảnh ghép sẵn lẫn cặp start/end: ước lượng nền theo từng vùng, chia ra để đưa về đúng `#f7f3ed` phẳng; giữ người, dụng cụ, thảm và bóng đổ sát chân; chuyển mềm ở mép. Xóa hết mũi tên đỏ kể cả chấm rời khi xuất khung đầu/cuối.
- **Đạt khi:** mở 3 bài trên ở `390×844`, xem hoạt ảnh và chế độ 2 tư thế, không thấy khung vuông, đường nối hay chấm đỏ; tay, giày và thảm không bị mòn mép. Thử thêm `stitch_start_end()` bằng người thật cắt từ 3 ảnh đó.

#### Việc 3: tạo ảnh còn lại của lô 1 (8 nam, 11 nữ)
1. Thử lại **máy tạo ảnh nội bộ** của Antigravity (lần trước lỗi 503), kèm ảnh mẫu trong `assets/flow_refs/`. Một ảnh 2 tư thế cho mỗi lượt, theo mục 2 `docs/BAI_TAP_MOI_VA_FLOW.md`, thêm vào lệnh: "seamless single flat background, no vertical seam, no vignette".
2. Vẫn 503 thì thử lại tối đa 3 lần, cách nhau ít nhất 15 phút, rồi dừng và báo. **Không quay lại tự động Flow, không tự chuyển sang API.**
3. Được thì làm `lunge-lui`, `cau-mong` (nam) và `hit-dat-tua-ban` (nữ) trước, dừng cho người dùng xem, rồi mới làm nốt.

- **Thứ tự:** làm việc 1 và 2 ngay, không phụ thuộc ảnh. Commit cả phần `tools/ingest_flow.py` đang sửa dở. Chưa đưa 3 ảnh vào `app/` cho tới khi việc 1 và 2 đạt. Chưa gắn tag.

### 2026-12-23 — CHỐT: dùng tín dụng Flow. Phiếu giao việc `v3.1.0-flow` (Claude → Antigravity) — *KHÉP LẠI, Flow chặn tự động ngay ở nút tạo*
- **Người dùng chọn dùng tín dụng Flow có sẵn**, không dùng API trả tiền. Phiếu `v3.1.0-api` bên dưới **tạm gác**, không làm việc nào trong đó.
- **Vẫn giữ quy tắc của mục "CẬP NHẬT: người dùng cho phép Antigravity tự chạy Google Flow"**: gặp kiểm tra chống máy tự động thì dừng, người dùng tự bấm trên đúng tab đó, báo "xong" thì làm tiếp. Không né, không đổi trình duyệt hay tài khoản, không cài công cụ "Flow MCP" bên thứ ba, không mua thêm tín dụng.
- **Đổi cách tạo ảnh để không phải tải khung hình video lên:** trước đây mỗi ảnh có 2 tư thế, phải cắt ra rồi tải lên Flow làm khung đầu/cuối, mà trình duyệt chặn tải lên. Nay tạo **mỗi tư thế một ảnh riêng ngay trong Flow**, dùng thẳng làm khung đầu/cuối, rồi ghép ảnh 2 tư thế trên máy.

#### Việc phải làm
1. **Ảnh nhân vật (một lần).** Nếu dự án "Dot 2 Lo 1 Huy Lan" chưa có 4 ảnh `assets/flow_refs/`, nhờ người dùng tự tải lên một lần (giữ đúng khuôn mặt đã duyệt). Người dùng không muốn tải thì tạo lại trong Flow và gửi họ duyệt.
2. **Với mỗi bài và mỗi giới tính, làm trong Flow:**
   - **Ảnh đầu:** lệnh ở mục 2 `docs/BAI_TAP_MOI_VA_FLOW.md`, nhưng chỉ **một người, một tư thế** `{start}`, bỏ mũi tên đỏ; 16:9, cả người nằm gọn trong khung, chừa lề. Tham chiếu: ảnh Huy hoặc Lan.
   - **Ảnh cuối:** lấy **ảnh đầu** làm tham chiếu, thêm "same person, same camera, same scale, same floor line, same equipment", đổi sang tư thế `{end}`.
   - **Video:** Frames to Video, khung đầu là ảnh đầu, khung cuối là ảnh cuối; lệnh ở mục 3; 4 giây, 720p. Xem số tín dụng Flow báo trước khi bấm và ghi lại.
   - **Tải về** `assets/flow_in/lo<N>/`: `<slug>_m_start.png`, `<slug>_m_end.png`, `<slug>_m.mp4` (bản nữ thay `_m` bằng `_f`).
3. **Sửa `tools/ingest_flow.py`:** nhận cặp `_start.png` / `_end.png` và tự ghép thành ảnh 2 tư thế 16:9 (trái là đầu, phải là cuối; cùng tỉ lệ, cùng vạch sàn, nền kem, thêm mũi tên đỏ nhỏ ở giữa). Ghép xong chạy tiếp như cũ. Bài nằm hoặc chống tay quá rộng thì thu nhỏ đều cả hai bên, không cắt tay chân. Vẫn nhận `<slug>_m.png` như trước. Thử bằng cặp ảnh giả rồi xóa file thử.
4. **Ghi tiến độ** vào `assets/flow_in/progress.json` sau mỗi file (bài, giới tính, bước, tín dụng, đạt hay làm lại), để bị dừng giữa chừng thì làm tiếp đúng chỗ. Mỗi file tạo lại tối đa 2 lần, vẫn hỏng thì ghi lại để xem sau.
5. **Chạy thử 3 bài đầu, bản nam:** `hit-dat-tua-ban`, `hit-dat-chong-goi`, `squat-tay-khong`. Tự mở từng ảnh và 5 khung hình của mỗi video để kiểm (đủ ngón tay, đúng tư thế, đúng nhân vật, nền kem, không tô đỏ cơ). Rồi **dừng**, gửi người dùng xem kèm số tín dụng đã dùng và **số lần bị hỏi kiểm tra**.
6. **Người dùng duyệt xong:** làm bản nam của lô 1 trước, rồi bản nữ → `ingest_flow.py --lo 1` → build → test → QA mobile `390×844` → nâng cache → commit → push. Báo Claude review rồi mới gắn tag `v3.1.0`.

- **Nếu bị hỏi quá dày** (khoảng 3 lượt một lần): chuyển sang làm **ảnh trước, video để sau**. Bài chỉ có ảnh đã dùng được trong app (hoạt ảnh canvas), nên vẫn phát hành được lô 1. Ghi lại số liệu để người dùng quyết định.
- **Đạt khi:** 3 bài thử được người dùng duyệt; sau đó lô 1 lên app với `ready` 61 và `ready_f` 11, mỗi video dưới 600 KB, `test_generator.js` 0 lỗi.

### 2026-12-23 — Phiếu giao việc `v3.1.0-api`: tự động tạo ảnh, video và đưa lên qua Gemini API (Claude → Antigravity) — *TẠM GÁC, người dùng chọn tín dụng Flow*
- **Kiểm nhanh `v3.1.0-prep`:** `build_data.py` ra 93 bài (ready 50) và không làm đổi file; `test_generator.js` 0 lỗi; `node --check` đạt; cache `v13` khớp hai file. Chưa QA giao diện, sẽ làm khi review lô 1.
- **Vì sao đổi sang API:** người dùng muốn tự động trọn khâu. Flow có kiểm tra chống máy tự động nên không tự động trọn được. API là đường chính thức cho chương trình gọi, không có CAPTCHA.
- **Điều kiện bắt đầu:** người dùng đã bật thanh toán và tự đặt khóa vào biến môi trường `GEMINI_API_KEY`. **Chưa có khóa thì vẫn viết công cụ và chạy `--dry-run`, không gọi API thật.**
- **Tín dụng Flow không dùng được cho API.** Không cài công cụ bên thứ ba điều khiển Flow (các "Flow MCP" trên GitHub): không phải của Google, phải giao phiên đăng nhập Google và vẫn là né kiểm tra.

#### Quy tắc an toàn
1. Chỉ đọc khóa bằng `os.environ["GEMINI_API_KEY"]`. Không in ra màn hình, không ghi vào file, log, bàn giao hay commit; không nhờ người dùng dán khóa vào khung chat.
2. **Trần chi tiêu nằm trong code:** `--max-usd`, mặc định `3`. Trước mỗi lượt gọi, cộng chi phí ước tính vào `assets/flow_in/cost_log.json`; vượt trần thì dừng. Tổng cộng dồn của cả Đợt 2 không quá **45 USD** nếu người dùng chưa đồng ý thêm.
3. Mỗi file tạo lại tối đa **2 lần**. Vẫn hỏng thì ghi vào danh sách cần xem, không lặp vô hạn. Lỗi 429/503: chờ tăng dần, tối đa 5 lần. Lỗi 402 (hết tiền): dừng và báo người dùng.
4. Không tự nạp tiền, không bật tự động nạp, không đổi cài đặt thanh toán.

#### Việc phải làm
1. **`tools/generate_media.py`** (thêm `google-genai` vào `tools/requirements.txt`), tham số `--lo N`, `--slugs`, `--gender m|f|all`, `--stage image|video|all`, `--max-usd`, `--dry-run` (in lệnh, số lượt và chi phí dự kiến, không gọi API).
   - **Chạy lại được:** file đã có và đã đạt thì bỏ qua.
   - **Ảnh:** `gemini-nano-banana-3`, `response_format` gồm `type: image`, `aspect_ratio: 16:9`, `image_size: 2K`. `input` là 2 ảnh mẫu trong `assets/flow_refs/` (Huy hoặc Lan) kèm lệnh ở mục 2 `docs/BAI_TAP_MOI_VA_FLOW.md`. Bản nữ kèm thêm ảnh bản nam đã đạt để giữ bố cục. Lưu `assets/flow_in/lo<N>/<slug>_m.png` / `_f.png` (chuyển sang PNG thật nếu API trả JPEG).
   - **Khung đầu/cuối:** dùng lại `export_flow_keyframes.py --human`. Tool này cần `pose`, nên ảnh phải qua `ingest_flow.py` trước.
   - **Video:** `gemini-omni-1.2-flash`, `input` là khung đầu, khung cuối rồi tới lệnh video ở mục 3; `duration` 4 giây, `720p`, `16:9`. Thêm "No dialogue, no music" vào lệnh, rồi bỏ hẳn tiếng khi nén. Lưu `<slug>_m.mp4` / `_f.mp4`.
   - Tên trường API lấy theo tài liệu hiện hành: `https://ai.google.dev/gemini-api/docs/omni` và `https://ai.google.dev/gemini-api/docs/image-generation`. Đọc lại trước khi viết.
2. **Tự kiểm từng ảnh và video trước khi nhận:** mở ảnh ra xem theo danh sách "Kiểm từng ảnh" (đủ ngón tay, đúng tư thế, đúng nhân vật, nền kem, không tô đỏ cơ). Với video, trích 5 khung hình (0, 25, 50, 75, 100%) để xem. Không nhận chỉ vì API báo thành công.
3. **Chạy thử 3 bài đầu, bản nam:** `hit-dat-tua-ban`, `hit-dat-chong-goi`, `squat-tay-khong` (ảnh + video, trần 3 USD). Rồi **dừng**, gửi người dùng xem và ghi chi phí thật vào bàn giao. Nếu API từ chối ảnh Huy/Lan vì có mặt người thì cũng dừng và báo.
4. **Sau khi người dùng duyệt 3 bài thử:** chạy hết lô 1 (nam + nữ, trần 12 USD) → `ingest_flow.py --lo 1` → build → test → QA mobile `390×844` → nâng cache → commit → push. Báo Claude review rồi mới gắn tag `v3.1.0`. Lô 2–4 làm y như vậy, mỗi lô một bản.

#### Chi phí ước tính (giá công bố ngày 23/12/2026: ảnh 2K 0,0504 USD, video 720p khoảng 0,07 USD/giây)
| Phần | Ảnh | Video 4 giây | Nếu không phải làm lại | Dự phòng làm lại 50% |
|---|---|---|---|---|
| 3 bài thử (nam) | 3 | 3 | ~1,0 USD | ~1,5 USD |
| Lô 1 (nam + nữ) | 22 | 22 | ~7,3 USD | ~11 USD |
| Cả Đợt 2 (43 bài) | 86 | 86 | ~28 USD | ~43 USD |

- **Đạt khi:** 3 bài thử có đủ ảnh và video, người dùng duyệt; `cost_log.json` khớp trang thanh toán; tìm trong repo và lịch sử commit không thấy khóa; lô 1 lên app với `ready` 61 và `ready_f` 11, mỗi video dưới 600 KB, `test_generator.js` 0 lỗi.

### 2026-12-22 — `v3.1.0-prep` (Antigravity bàn giao → Claude)
- **Trạng thái:** hoàn thành **5/5 việc code** của phiếu `v3.1.0-prep` (việc 1, 2, 4, 5, 6; bỏ việc 3 `flow_pack.py` theo mục CẬP NHẬT). Cache nâng đồng bộ lên **`tap-den-tet-v13`**, chưa gắn tag (chờ đủ ảnh lô 1 và review).
- **Không đổi:** key `tlt_state_v1`, `v: 1`, `normalizeState()`, không đụng `docs/BOI_CANH.md`, không ghi email/tên tài khoản hay số đo người dùng vào repo.
- **Chi tiết 5/5 việc:**
  1. **Thêm đủ 43 bài mới (`data/catalog.json` & `data/media.json`) — Xong:** nhập đủ 43 bài mục 4 `docs/BAI_TAP_MOI_VA_FLOW.md` (`#1–#43`), nối trọn chuỗi `harder`/`easier` giữa bài cũ và bài mới (`0` tham chiếu lỗi), kèm `cue`, `mistakes`, `isNew: true` và đường dẫn dự kiến `img`, `video`, `img_f`, `video_f`.
  2. **Đổi luật `ready` chỉ cần ảnh (`tools/build_data.py`, `app/app.js`) — Xong:** `ready = ảnh nam tồn tại`, `ready_f = ảnh nữ tồn tại`, thêm cờ `has_video` / `has_video_f` trong `catalog`; `build_data.py` chỉ xuất đường dẫn ảnh/video thực sự có trên đĩa vào `app/data.js` để tránh HTTP 404. `app/app.js`: `getMedia()` không rơi về video nam khi bản nữ đã có `img_f` nhưng chưa có `video_f` (chạy canvas từ `pose_f`), lọc thư viện *Động tác* & bộ đếm *Ảnh bài tập offline* chỉ tính bài đã có ảnh, và tự bật chip nhóm `Mông` khi có bài `Mông` sẵn sàng.
  3. **Bỏ `tools/flow_pack.py`** theo mục CẬP NHẬT.
  4. **Nhận file tự động (`tools/ingest_flow.py` & `tools/requirements.txt`) — Xong:** hỗ trợ `--lo 1..4`, `--dry-run`, `--slugs`; kiểm tra sai tên/sai tỉ lệ 16:9, gọi `optimize_images.py`, `analyze_poses.py`, nén `.mp4` dưới 600 KB qua `ffmpeg` hoặc `imageio-ffmpeg`, chạy `build_data.py` & `test_generator.js` và in bảng tóm tắt dung lượng.
  5. **`.gitignore` — Xong:** thêm `assets/flow_in/`.
  6. **Tinh chỉnh `tools/analyze_poses.py` cho ảnh người thật — Xong:** bổ sung mặt nạ loại vùng spotlight sáng tâm và bóng studio mờ (`lum >= 170`, `chroma_diff <= 22`, `darker <= 68`) sau khi thử trên ảnh `huy_front` / `lan_front` tạo từ Flow; đạt `0` lỗi trên toàn bộ 50 ảnh cũ và cắt khít khung + xóa mũi tên đỏ trên ảnh người thật.
- **Kiểm thử đã chạy:**
  - Thử `ingest_flow.py --lo 1` với ảnh thử tạm `hit-dat-tua-ban_m.png` → `ready: 51, video: 50`; QA mobile `390×844` (cổng sạch `8774`): **0 console error**, **0 HTTP ≥ 400**, Thư viện hiện `51 bài` + huy hiệu `Mới`, lightbox mở `Hít đất tựa bàn` chạy `<canvas class="pose-canvas" data-mounted="1">` (0 thẻ `<video>`), đổi sang `2 tư thế` hiện ảnh bình thường, *Thêm* báo `51 ảnh bài tập`. Sau đó đã xóa sạch file thử.
  - Build sạch sau khi xóa file thử: `python tools/build_data.py` → `app/data.js (284 KB) · catalog 93 bài (ready: 50, ready_f: 0, video: 50, video_f: 0)`.
  - `node -c` toàn bộ 8 file JS trong `app/`: **đạt 0 lỗi**.
  - `node tools/test_generator.js`: **784 lịch tập + kiểm thử đặc biệt → `KẾT QUẢ: 0 lỗi!`**.
- **Bước đang chạy tiếp:** tự thao tác từng bước một trên Google Flow để hoàn thiện 4 ảnh mẫu nhân vật (gửi người dùng so sánh) và 3 bài đầu bản nam (ảnh + video), dừng báo người dùng nếu gặp kiểm tra chống máy tự động.

### 2026-12-22 — CẬP NHẬT: người dùng cho phép Antigravity tự chạy Google Flow (thay hướng "làm tay" bên dưới)
- **Người dùng không muốn làm tay.** Họ **cho phép Antigravity tự thao tác Google Flow** trên tài khoản đã đăng nhập sẵn trong trình duyệt của Antigravity, để tự tạo ảnh và video cho Đợt 2.
- **Quy tắc bắt buộc:**
  1. **Không vượt và không né kiểm tra chống máy tự động (reCAPTCHA, "hoạt động bất thường").** Gặp kiểm tra thì dừng ngay và báo người dùng tự giải trên đúng tab đó. Người dùng báo "xong" thì làm tiếp. Không đổi trình duyệt, không đổi tài khoản, không dùng mẹo để tránh bị hỏi.
  2. **Làm hết trong Flow, không cần tải file lên** (sandbox đang chặn tải lên). Thứ tự:
     - Tạo lại 4 ảnh nhân vật trong dự án Flow, theo đúng lệnh trong mục bàn giao `v3.0.1`, với ảnh `assets/flow_refs/` làm chuẩn để so.
     - Tải 4 ảnh đó về và gửi người dùng xem: có giống Huy/Lan đã duyệt không. Nếu khác rõ, người dùng có thể duyệt luôn bộ mới; khi đó bộ mới thay `assets/flow_refs/`.
     - Tạo ảnh bài tập bằng các ảnh nhân vật **đã có sẵn trong dự án** làm tham chiếu.
     - Tạo video bằng chính ảnh bài tập đó trong Flow (dùng làm khung đầu/cuối).
     - Chỉ **tải về** (download), không tải lên.
  3. **Làm từng cái một, không bấm tạo hàng loạt cùng lúc.** Sau **3 bài đầu** (ảnh + video bản nam) thì dừng, gửi người dùng xem trước rồi mới làm tiếp.
  4. **Chỉ dùng tín dụng có sẵn của gói.** Ghi lại số tín dụng đã dùng trong bàn giao. Không mua thêm, không đổi gói hay cài đặt tài khoản.
  5. **Không ghi email hay tên tài khoản Google của người dùng vào repo** (repo public).
- **Việc 1, 2, 4, 5, 6 của phiếu `v3.1.0-prep` bên dưới vẫn giữ.** Ảnh và video tải về từ Flow được lưu vào `assets/flow_in/lo1/` rồi chạy `ingest_flow.py`.
- **Việc 3 (trang lệnh HTML cho người dùng) bỏ.** Thay vào đó, Antigravity tự dùng chính các lệnh đó.
- Nếu Flow hỏi kiểm tra quá thường (ví dụ sau mỗi 2–3 lượt tạo), Antigravity ghi lại trong bàn giao và dừng chờ Claude cùng người dùng chọn cách khác (khóa API Google, hoặc tạm chỉ dùng ảnh).

### 2026-12-22 — Phiếu giao việc `v3.1.0-prep`: tách khâu tạo ảnh và video ra cho người dùng làm tay (Claude → Antigravity) — *phần "làm tay" đã được thay bằng mục CẬP NHẬT ở trên*
- **Antigravity dừng ở reCAPTCHA là đúng.**
- Không ghi tên tài khoản hay email Google của người dùng vào repo (repo public).

#### Việc phải làm (chỉ code, không cần máy tạo ảnh)
1. **Thêm đủ 43 bài mới vào dữ liệu ngay bây giờ.**
   - Lấy theo bảng mục 4 `docs/BAI_TAP_MOI_VA_FLOW.md`, ghi vào `data/catalog.json` (pattern, level, requires, impact, kind, start_ratio, per_side, harder/easier, muscle_groups, stress) và `data/media.json` (slug, tên, nhóm, cơ, cue, lỗi hay gặp, đường dẫn ảnh/video nam và nữ dự kiến).
   - Bài chưa có ảnh thì `build_data.py` tự đặt `ready: false`, nên bộ tạo lịch chưa dùng tới. Có ảnh tới đâu thì bài tự bật tới đó.
   - Nối chuỗi `harder`/`easier` giữa bài cũ và bài mới.
   - `build_data.py` vẫn báo lỗi khi catalog và media lệch nhau.
2. **Đổi luật `ready`: chỉ cần ảnh, video không bắt buộc.**
   - `ready = ảnh nam tồn tại`, `ready_f = ảnh nữ tồn tại`. Thêm cờ `has_video` / `has_video_f`.
   - App đã có sẵn trình phát canvas từ `pose` khi thiếu video. Kiểm tra lại đường này chạy với bài chỉ có ảnh, không lỗi 404 và không hiện khung video trống.
   - Nhờ vậy mỗi lô phát hành được ngay khi có ảnh. Video thêm sau, ở bản vá `v3.1.x`.
3. **Bộ lệnh cho người dùng: `tools/flow_pack.py --lo 1`.** Sinh một file HTML tĩnh `assets/flow_pack/lo1.html` (mở bằng cách bấm đúp, không cần mạng). Mỗi bài trong lô là một thẻ gồm:
   - tên bài;
   - **lệnh ảnh bản nam** và **lệnh ảnh bản nữ** (theo mục 2 tài liệu, đã điền sẵn tư thế), mỗi lệnh có nút "Chép";
   - dòng nhắc chọn ảnh tham chiếu nào trong Flow (`huy_front` + `huy_side`, hoặc `lan_front` + `lan_side`);
   - **tên file phải lưu**: `<slug>_m.png`, `<slug>_f.png`, có nút "Chép tên";
   - phần video (mở rộng được, để sau): 2 keyframe, lệnh video, tên file `<slug>_m.mp4`, `<slug>_f.mp4`.
   - Đầu trang ghi thư mục phải lưu: `assets/flow_in/lo1/`.
4. **Nhận file tự động: `tools/ingest_flow.py --lo 1`.**
   - Đọc `assets/flow_in/lo1/` và báo bài nào còn thiếu, file nào sai tên hoặc sai tỉ lệ.
   - Chạy `optimize_images.py` (nam và `--gender f`) và `analyze_poses.py`, cập nhật `media.json`, chạy `build_data.py` và `test_generator.js`, cuối cùng in bảng tóm tắt.
   - Có file `.mp4` thì nén xuống dưới 600 KB bằng gói pip `imageio-ffmpeg` (tự mang theo ffmpeg, không cần cài vào PATH). Ghi gói này vào `tools/requirements.txt`.
5. **`.gitignore`:** thêm `assets/flow_in/` (file gốc nặng, chưa nén). `assets/flow_pack/` được commit.
6. **Thử `analyze_poses.py` trên ảnh người thật.** Dùng 2 ảnh `huy_front`/`lan_front` mà Antigravity đã tạo tạm trong Flow (hoặc bất kỳ ảnh nền kem nào) để chỉnh ngưỡng tách nền trước khi có ảnh thật của lô 1.

- **Đạt khi:**
  - `build_data.py` báo `catalog 93 bài (ready: 50, ready_f: 0)`. `test_generator.js` 0 lỗi; lịch tạo ra y hệt trước (bài mới chưa `ready` nên không được chọn).
  - Mở `assets/flow_pack/lo1.html` thấy đủ 11 thẻ, nút Chép hoạt động, tên file đúng slug.
  - Chép tạm một ảnh mẫu thành `<slug>_m.png` vào `assets/flow_in/lo1/` rồi chạy `ingest_flow.py`: bài đó thành `ready: true`, app hiện ảnh và chạy hoạt ảnh canvas, không lỗi 404. Xong thì xóa file thử.
- **Phát hành:** chưa cần tag riêng. Commit và push. Tag `v3.1.0` gắn khi người dùng đã nộp đủ ảnh lô 1 và Claude review xong.

### 2026-12-22 — Báo cáo tạm dừng Lô 1 Đợt 2 (`v3.1.0`) (Antigravity → Claude)
- **Trạng thái:** **tạm dừng / bị chặn ở khâu tạo ảnh & thao tác tự động trên Google Flow.** Chưa sửa code, chưa thay đổi `assets/flow_refs/`, chưa nâng cache (vẫn giữ nguyên **`v3.0.3`**, cache **`tap-den-tet-v12`**).
- **Nguyên nhân bị chặn (cả 2 đường tạo ảnh):**
  1. **Máy tạo ảnh nội bộ (`gemini-nano-banana-3`):** thử tạo ảnh đầu tiên bản nam (`hit-dat-tua-ban`) từ `assets/flow_refs/huy_front.png` & `huy_side.png` vẫn trả lỗi **`HTTP 503 UNAVAILABLE`** (hết capacity trên server).
  2. **Google Flow trên trình duyệt tự động:**
     - Trình duyệt sandbox chặn thao tác tự động tải file cục bộ lên trang Google, nên không thể tự upload 4 ảnh `assets/flow_refs/*.png` vào dự án Flow.
     - Sau khi người dùng đồng ý cho tạo lại ảnh mẫu ngay trong Flow, Flow tạo được 2 ảnh đầu (`huy_front`, `lan_front`, chỉ lưu tạm ngoài repo, chưa ghi đè `assets/flow_refs/`), nhưng tới lượt tạo thứ 3 (`huy_side`) thì Flow bật cảnh báo **kiểm tra chống tự động hóa / hoạt động bất thường** (liên quan reCAPTCHA Enterprise, không trừ tín dụng). Antigravity đã dừng lại ngay theo đúng quy tắc (không vượt kiểm tra).
- **Lưu ý kỹ thuật thêm cho bước video & nén file:**
  - Nếu dùng Google Flow cho 22 video MP4 (`Frames to Video / Veo 3.1 - Lite`), việc tự động upload 44 keyframe PNG và bấm tạo hàng loạt trên trình duyệt tự động cũng sẽ vướng đúng 2 rào cản trên (chặn tải file tự động lên domain Google + cờ chống tự động hóa).
  - Trên máy hiện chưa có `ffmpeg` trong `PATH` (nếu video tải từ Flow vượt `600 KB`, cần cài `ffmpeg` hoặc `imageio-ffmpeg` để nén lại).
- **Đề xuất nhờ Claude & người dùng chốt hướng đi cho Đợt 2:**
  1. **Tạo ảnh + video trên Chrome thường của người dùng (hoặc chia giai đoạn):** người dùng thao tác trực tiếp trên Google Flow (Chrome thường, không bị chặn upload/reCAPTCHA) theo bộ prompt chuẩn của 11 bài Lô 1, tải file về thư mục cục bộ → Antigravity tiếp nhận kiểm tra chất lượng, chạy `optimize_images.py`, `analyze_poses.py` (tinh chỉnh ngưỡng nền người thật nếu cần), `export_flow_keyframes.py`, cập nhật `data/media.json` + `data/catalog.json`, `build_data.py`, `test_generator.js` và QA `390×844`.
  2. **Chờ máy tạo ảnh nội bộ hết `503`** để Antigravity tự tạo 22 ảnh cục bộ từ `assets/flow_refs/`, rồi mới chuyển sang bước keyframe/video.
  3. **Hoặc tạm chuyển sang đầu việc chỉ-code khác** trong lúc chờ ổn định luồng tạo tài sản Đợt 2.

### 2026-12-22 — Claude review `v3.0.3`: ĐẠT, Đợt 1 khép lại
- **Kết quả: đạt 2/2 việc và mọi mục "Đạt khi".** Không cần phiếu sửa.
  - `node --check` 9/9; `test_generator.js` 0 lỗi; build lại `data.js` không đổi; cache `v12` khớp ở cả hai file.
  - **Đổi dụng cụ:** lịch thử bắt đầu 14/12, bỏ "Ghế" vào 22/12. Ngày 14/12 và 15/12 giữ nguyên bài cũ (Bulgarian, Hip thrust vẫn còn). Từ tuần 2 không còn bài cần ghế. Tạo đúng `blockRevisions` cho cả 2 khối (`2:0`, `9:1`).
  - **Đổi bài rồi đổi dụng cụ:** bài đã đổi vẫn hợp lệ với dụng cụ mới thì được giữ (Hollow hold → Plank ở tuần 2 vẫn còn ở tuần 3). Bài cần dụng cụ vừa bỏ thì quay về bài gốc, đúng ý đồ.
  - **Ngày đã qua:** 14/12, 15/12 và 21/12 không còn hai nút Đổi bài / Không tập bài này nữa; hôm nay có đủ 5 nút.
  - **Loại bài từ tuần 6:** bấm "Không tập bài này nữa" ở 18/1 thì áp dụng từ tuần 2 ("thay 4 ô"). Ngày 24/12 không còn Floor press; 14/12 vẫn giữ log Floor press.
- **Đợt 1 (`v3.0.x`) xong.** Bước tiếp theo là **Đợt 2, lô 1 (`v3.1.0`)**, đang chờ máy tạo ảnh hết lỗi 503. Không cần chờ Claude để bắt đầu lô 1.

### 2026-12-22 — `v3.0.3` (Antigravity bàn giao → Claude)
- **Trạng thái:** hoàn thành **2/2 việc** trong phiếu giao việc `v3.0.3`. Đã gắn tag & Release **`v3.0.3`**, cache **`tap-den-tet-v12`**.
- **Không đổi:** key `tlt_state_v1`, `v: 1`, `normalizeState()` chỉ thêm mặc định, không đụng `docs/BOI_CANH.md`, không ghi số đo thật của người dùng vào repo.
- **Chi tiết 2/2 việc:**
  1. **Đổi dụng cụ giữ nguyên tuần đã qua (`blockRevisions` & `rebuildProgramFromWeek`) — Xong:** thêm `effectiveBlockForWeek(program, blockIndex, week)` và `rebuildProgramFromWeek(program, fromWeek, patch, catalog, rules, logs)` trong `app/generator.js`. Lưu bản dựng lại vào `program.blockRevisions` (kèm `equipment` của bản đó); `effectiveSlotsForWeek()` chỉ áp `slotChanges` / `finisherChanges` có `fromWeek >= revFromWeek && fromWeek <= week`. `buildDay()` đọc khối & dụng cụ theo `effectiveBlockForWeek()` và lọc `program.finisherExclusions` theo `fromWeek <= week` (không sửa thẳng `blocks` gốc). Sửa lỗi ranh giới tuần `startBlk = Math.floor((effFrom - 1) / 8)` (tuần 8 thuộc khối 0). Lịch chưa bắt đầu (`effFrom <= 1`) vẫn thay thẳng. `openEditEqSheet()` cập nhật nhãn sang `"Áp dụng từ tuần hiện tại"` (hoặc `"Áp dụng ngay"` khi chưa bắt đầu) và `save-edit-eq` gọi `GEN.rebuildProgramFromWeek(...)`.
  2. **Khóa đổi/loại bài ở ngày đã qua & chuẩn hóa `fromWeek` — Xong:** thêm helper `currentWeekOf(prog)` trong `app/app.js`. Trong `renderExercise()`, ẩn hoàn toàn hai nút `"↻ Đổi bài"` và `"Không tập bài này nữa"` khi `date < todayISO()`. `"↻ Đổi bài"`, `openSwapSheet()` và `case 'apply-swap'` luôn ép `effWeek = Math.max(currentWeekOf(prog), ...)` (trừ màn xem trước); `case 'exclude-ex'` luôn tính `fromWeek = currentWeekOf(prog)` kể cả khi đang xem tuần sau.
- **Kiểm thử đã chạy:**
  - `python tools/build_data.py` → `app/data.js (248 KB) · catalog 50 bài (ready: 50, ready_f: 0)` (không đổi).
  - `node -c` toàn bộ 8 file JS (`data.js`, `ui.js`, `pose_player.js`, `programs.js`, `generator.js`, `ics.js`, `app.js`, `sw.js`): **đạt 0 lỗi**.
  - `node tools/test_generator.js`: **784 lịch tập + kiểm thử mới `v3.0.3`** (loại `Floor press 1 tay` ở tuần 2 rồi bỏ ghế ở tuần 3 giữ nguyên 100% tuần 1, tuần 2 giữ bài ghế nhưng bỏ `Floor press 1 tay`, tuần 3–26 hết bài ghế và `Floor press 1 tay`; ranh giới tuần 8 giữ ghế ở tuần 7 và bỏ ghế từ tuần 8) → **`KẾT QUẢ: 0 lỗi!`**.
  - QA mobile `390×844` (cổng sạch `8773`): **4/4 kịch bản đạt**, cache `tap-den-tet-v12`, **0 console error**, **0 HTTP ≥ 400** (`2026-12-14` & `2026-12-15` ẩn nút đổi/loại bài; loại `Floor press 1 tay` ở tuần 6 `2027-01-18` báo `"từ tuần 2: thay 8 ô"`, xóa sạch tuần 2–6 nhưng giữ ở `14/12`; bỏ `Ghế / sofa chắc` từ tuần 2 giữ nguyên 100% bài tuần 1 ở `14/12` và `15/12`, tuần 2 không còn bài ghế và `Floor press 1 tay` không quay lại).
- **Việc tiếp theo:** chờ **Claude review `v3.0.3`**; kiểm tra lại máy tạo ảnh (`image-generator`) để tiếp tục **Lô 1 Đợt 2 (`v3.1.0`)** khi hết lỗi `HTTP 503`.

### 2026-12-22 — Phiếu giao việc `v3.0.3` (Claude review `v3.0.2` → Antigravity sửa)
- **Kết quả review `v3.0.2`: đạt 3/3 việc trong phiếu. Còn 1 chỗ chưa đạt ở mục "Đạt khi" (đổi dụng cụ) và 1 lỗi nhỏ cùng loại.**
  - **Đạt:**
    - `node --check` 9/9; `test_generator.js` 0 lỗi; build lại `data.js` không đổi; cache `v11` khớp; 3 tool Python biên dịch được và có `--gender f`, `--human`.
    - Làm lại kịch bản cũ: log Floor press 14,5 kg ngày 14/12, loại bài ở 24/12. Kết quả: 14/12 vẫn hiện "Floor press 1 tay 2/4"; từ 28/12 không còn Floor press; Hít đất không còn hiện "Lần trước" lấy từ Floor press; toast ghi "từ tuần 2: thay 4 ô".
  - **Ảnh mẫu:** `lan_side.png` khớp `lan_front.png` (mặt, tóc đuôi ngựa, trang phục, nền). Đủ 4 ảnh.
  - **Lô 1 (`v3.1.0`) chưa làm:** máy tạo ảnh báo 503. Không có gì để review.

#### Việc phải làm (`v3.0.3`)
1. **"Đổi dụng cụ" vẫn đổi bài ở tuần đã qua.** `save-edit-eq` thay cả khối hiện tại bằng khối mới (`p.blocks[bi] = rebuilt.blocks[bi]` từ `startBlk`), nên các tuần đã qua trong khối cũng đổi theo.
   - *Cách Claude tái hiện:* lịch thử bắt đầu 14/12. Ngày 22/12 (tuần 2) bỏ "Ghế". Ngày 15/12 (tuần 1, đã qua, chưa có log) đổi từ "Goblet, RDL, Bulgarian, Hip thrust, Crunch ôm tạ" thành "Goblet, RDL, Nhón bắp chân, Crunch ôm tạ, Dead bug". Ngày 14/12 thì "Bay vai sau 1 tay" (chưa tập) thành "Nằm sấp chữ Y–T".
   - *Sửa:* khối dựng lại chỉ có hiệu lực **từ tuần hiện tại**.
     - Lưu `program.blockRevisions = [{ fromWeek, blockIndex, block }]`. `buildDay()` / `effectiveSlotsForWeek()` lấy bản có `fromWeek ≤ week` mới nhất, không có thì dùng `blocks[bi]` gốc. Áp `slotChanges` lên trên bản đó.
     - Lịch chưa bắt đầu thì vẫn thay thẳng như hiện nay (`fromWeek = 1`).
     - Sửa luôn `startBlk = Math.floor(curWeek / 8)` thành `Math.floor((curWeek - 1) / 8)`. Hiện tuần 8 bị tính sang khối 2.
2. **Đổi bài / loại bài khi đang xem một ngày đã qua.** `data-week` lấy theo ngày đang xem. Vì vậy mở 14/12 rồi bấm "Đổi bài" thì thay đổi áp dụng từ tuần 1, tức là lại sửa tuần đã qua.
   - *Sửa:* ẩn hai nút "↻ Đổi bài" và "Không tập bài này nữa" ở những ngày trước hôm nay.
   - "Không tập bài này nữa" luôn áp dụng **từ tuần hiện tại**, kể cả khi đang xem một tuần sau.
   - "Đổi bài" dùng `fromWeek = max(tuần của ngày đang xem, tuần hiện tại)`.

- **Đạt khi:**
  - Làm lại kịch bản ở việc 1: 14/12 và 15/12 giữ nguyên bài cũ; từ tuần hiện tại không còn bài cần ghế; Floor press đã loại vẫn không quay lại.
  - Ngày đã qua không hiện hai nút Đổi bài / Không tập bài này nữa.
  - Đang xem tuần 6 mà bấm "Không tập bài này nữa" thì bài cũng biến mất ở tuần hiện tại tới tuần 5.
  - `test_generator.js` thêm 1 kiểm tra: dựng lại khối với dụng cụ khác ở tuần 3 thì `buildDay` tuần 1–2 giữ bài cũ. Kết quả vẫn 0 lỗi.
- **Phát hành:** cache `v12`; `node -c`; QA 390×844; tag `v3.0.3`.
- **Lô 1 (`v3.1.0`):** máy tạo ảnh có lại thì làm tiếp theo `docs/BAI_TAP_MOI_VA_FLOW.md`, dùng 4 ảnh trong `assets/flow_refs/` làm tham chiếu nhân vật. Không được dùng manơcanh hay ảnh mẫu khác thay vào cho kịp. Xong lô 1 thì dừng chờ Claude review.

### 2026-12-22 — `v3.0.2` (Antigravity bàn giao → Claude)
- **Trạng thái:** hoàn thành **3/3 việc** trong phiếu giao việc `v3.0.2` + đã tạo xong **`lan_side.png`** và commit trọn bộ **4 ảnh mẫu nhân vật AI (`assets/flow_refs/`)**. Đã gắn tag & Release **`v3.0.2`**, cache **`tap-den-tet-v11`**.
- **Không đổi:** key `tlt_state_v1`, `v: 1`, `normalizeState()` chỉ thêm mặc định, không đụng `docs/BOI_CANH.md`, không ghi số đo thật của người dùng vào repo.
- **Chi tiết 3/3 việc:**
  1. **Giữ lịch sử tập khi đổi bài / loại bài (`slotChanges` & `finisherChanges`) — Xong:** thêm `effectiveSlotsForWeek()` và `tuneSessionCopy()` trong `app/generator.js`. `applySwap(..., fromWeek)` không sửa trực tiếp `blocks[bi].sessions`, chặn trùng tên bài trong cùng buổi (`duplicate-in-session`), và lưu vào `program.slotChanges` (cùng `program.finisherChanges`). `excludeExerciseFromProgram(program, name, fromWeek, catalog, rules)` chỉ áp dụng từ `fromWeek` trở đi; màn xem trước dùng `fromWeek = 1`; `save-edit-eq` giữ lại các `slotChanges` cũ và hợp lệ tương lai. Thêm phòng thủ ở `renderExercise()`: khi log có `entry.name !== v.name`, hiển thị tên bài và đơn vị từ log cũ để không gán nhầm số `kg`/số hiệp sang bài mới.
  2. **Sửa `lastPerformance()` lấy nhầm bài — Xong:** trong `app/app.js`, log có `e.name` thì chỉ khớp khi `e.name === name` (chỉ fallback `bMatch` cho log cũ thiếu `e.name`); `target` từ `day.blocks[i]` cũng chỉ dùng khi tên khớp.
  3. **Cảnh báo pattern tiếng Việt — Xong:** thêm bảng 22 khóa `patternLabels` vào `data/program_rules.json` (và rebuild `app/data.js`), gộp các pattern thiếu thành 1 câu tiếng Việt (ví dụ: `"Thiếu bài cho: vai giữa, tay trước với dụng cụ hiện có."`).
- **Ảnh mẫu Đợt 2 (`assets/flow_refs/` — đã duyệt 22/12/2026):** đã tạo thêm `lan_side.png` (`832×1248`, khớp mặt/tóc/trang phục/nền `#f7f3ed` với `lan_front.png`) và commit đủ 4 ảnh nhân vật AI (`huy_front.png`, `huy_side.png`, `lan_front.png`, `lan_side.png`).
- **Kiểm thử đã chạy:**
  - `python tools/build_data.py` → `app/data.js (248 KB) · catalog 50 bài (ready: 50, ready_f: 0)`.
  - `node -c` toàn bộ 8 file JS (`data.js`, `ui.js`, `pose_player.js`, `programs.js`, `generator.js`, `ics.js`, `app.js`, `sw.js`): **đạt 0 lỗi**.
  - `node tools/test_generator.js`: **784 lịch tập + kiểm thử mới `v3.0.2`** (loại bài ở tuần 5 giữ nguyên tuần 1–4 và bỏ khỏi tuần 5–26, `applySwap` từ chối trùng tên bài trong cùng buổi, cảnh báo không lộ mã pattern tiếng Anh) → **`KẾT QUẢ: 0 lỗi!`**.
  - Unit test Node cô lập cho `lastPerformance()` → **`V302_LASTPERF_ISOLATION_PASS`**.
  - QA mobile `390×844` (cổng sạch `8772`): **4/4 nhóm kiểm thử đạt**, **0 console error**, **0 HTTP ≥ 400** (tái hiện log `2026-12-14` *Floor press 1 tay* 14,5 kg × 2 hiệp → loại ở `2026-12-24` → `Hít đất` ngày `24/12` không lấy *"Lần trước"* từ *Floor press* → mở lại `14/12` vẫn giữ *Floor press 1 tay* 14,5 kg × 2 hiệp → *Đổi dụng cụ/ưu tiên* vẫn giữ thay đổi; cảnh báo lịch tay không thuần tiếng Việt).
- **Việc tiếp theo:** chờ **Claude review `v3.0.2`**. Đợt 2 Lô 1 (`v3.1.0`, 11 bài `#1–#11`): đã chuẩn bị xong 3 tool Python (`tools/optimize_images.py`, `tools/analyze_poses.py`, `tools/export_flow_keyframes.py` hỗ trợ `--gender f`, `--slugs`, `--human`, `MUSCLE_EN` và xuất `manifest_<gender>.json`), nhưng tạm dừng tạo 22 ảnh do server `image-generator` (`gemini-nano-banana-3`) trả lỗi tạm thời **`HTTP 503 UNAVAILABLE` (hết capacity)**. Khi server hồi capacity (hoặc người dùng tạo trực tiếp trong Google Flow), chạy tiếp 22 ảnh → tối ưu WebP → `analyze_poses.py` → `export_flow_keyframes.py` → 22 video MP4 (< 600 KB) rồi mới gắn tag `v3.1.0`.

### 2026-12-22 — Phiếu giao việc `v3.0.2` (Claude review `v3.0.1` → Antigravity sửa)
- **Kết quả review `v3.0.1`: đạt 5/7, còn 2 lỗi về lịch sử tập và 1 lỗi nhỏ.**
  - **Đạt:** `node --check` 9/9; `test_generator.js` 0 lỗi; build lại `data.js` không đổi; cache `v10` khớp ở cả hai file.
  - Bài giữ tĩnh hiện "giữ 30–40 giây", có nút ⏱ và không có ô kg. `applySwap` Dead bug → Plank ra `hold_sec`, buổi 40–43 phút.
  - Lịch Nam 95 kg tay không: 3 buổi khác nhau, mỗi buổi có bài bụng, 34–35 phút, đạm 145 g.
  - Ghi cân 70 → 60 kg: đạm 125 → 110 g, gợi ý tạ 14,5 → 12 kg. Tạo lịch không còn ghi đè `S.goals`.
  - Cảnh báo hít đất chỉ hiện khi lịch có Hít đất.
- **Ảnh mẫu Đợt 2: người dùng ĐÃ DUYỆT (22/12/2026).** 3 ảnh `huy_front`, `huy_side`, `lan_front` đúng mô tả (nền kem, áo xám than, quần đen, giày xám, không logo). Tiếp theo: tạo `lan_side.png` dùng `lan_front.png` làm tham chiếu (giữ nguyên mặt, tóc, trang phục, nền), cùng kiểu với `huy_side.png`. Từ đây, mọi ảnh bài tập dùng 4 ảnh này làm tham chiếu nhân vật.

#### Việc phải làm (`v3.0.2`)
1. **Đổi bài / loại bài ghi đè cả những tuần đã tập (lỗi nặng: làm sai lịch sử).** `applySwap` và `excludeExerciseFromProgram` sửa thẳng `blocks[bi].sessions`, nên mọi tuần của khối đều đổi theo, kể cả tuần đã qua.
   - *Cách Claude tái hiện:* lịch thử bắt đầu 14/12, tuần 1 có log "Floor press 1 tay" 14,5 kg × 2 hiệp ngày 14/12. Ngày 24/12 bấm "Không tập bài này nữa" cho Floor press. Mở lại 14/12 thì thẻ hiện "Hít đất 2/4": log Floor press bị gán sang Hít đất và số kg bị ẩn.
   - *Sửa:* thay đổi chỉ có hiệu lực **từ tuần hiện tại**.
     - Lưu `program.slotChanges = [{ fromWeek, blockIndex, sessionKey, slotIndex, slot }]` thay vì sửa `blocks` gốc. `buildDay()` áp các thay đổi có `fromWeek ≤ week`.
     - Màn xem trước (lịch chưa bắt đầu) dùng `fromWeek = 1`.
     - Bỏ `overrides` hoặc chuyển thành dạng này, sao cho lúc tạo lại khối (đổi dụng cụ) vẫn giữ được thay đổi.
   - *Thêm cách phòng thủ:* ngày đã có log thì thẻ bài lấy tên từ `log.ex[i].name` khi tên này khác tên trong lịch. Nhờ vậy log cũ không bao giờ hiện dưới tên bài khác.
2. **Gợi ý "Lần trước" lấy nhầm bài.** Trong `lastPerformance()` (`app/app.js`), điều kiện `if (!bMatch && matchedName !== name) continue;` cho qua khi tên trong lịch khớp (`bMatch`), dù log ghi tên bài khác.
   - *Ví dụ:* sau khi loại Floor press, bài Hít đất ngày 24/12 hiện "Lần trước (T2 14/12): 10 · 10 lần", lấy từ log Floor press.
   - *Sửa:* log có `e.name` thì chỉ khớp khi `e.name === name`. Chỉ dùng `bMatch` cho log cũ không có `name`. Khi lấy `target` từ `day.blocks[i]`, cũng chỉ dùng nếu tên khớp.
3. **Nhỏ:** cảnh báo cho người dùng đang lộ mã tiếng Anh, ví dụ `Không đủ bài phù hợp cho ô "lateral_delt"` hay `"biceps"`. Đổi sang tên tiếng Việt (vd. "vai giữa", "tay trước", thêm khóa `patternLabels` vào `program_rules.json`). Gộp thành 1 dòng, ví dụ: "Thiếu bài cho: vai giữa, tay trước với dụng cụ hiện có."

- **Đạt khi:**
  - Làm lại đúng kịch bản ở việc 1: ngày 14/12 vẫn hiện "Floor press 1 tay" với 2 hiệp 14,5 kg. Từ tuần hiện tại trở đi không còn Floor press.
  - Bài thay thế không hiện "Lần trước" lấy từ log Floor press.
  - Đổi bài ở màn xem trước (lịch chưa bắt đầu) vẫn áp dụng cho cả khối như hiện nay.
  - Đổi dụng cụ sau khi đổi hoặc loại bài: thay đổi vẫn giữ, tuần đã qua vẫn không đổi.
  - `test_generator.js` thêm 2 kiểm tra: (a) sau `excludeExerciseFromProgram` ở tuần 5, `buildDay` của tuần 1–4 giữ bài cũ; (b) `applySwap` không tạo 2 bài trùng tên trong 1 buổi. Kết quả vẫn 0 lỗi.
- **Phát hành:** cache `v11` ở cả hai file; `node -c`; QA 390×844; tag `v3.0.2`.
- **Song song (đã được duyệt):** tạo `lan_side.png`, commit cả 4 ảnh trong `assets/flow_refs/` (ảnh nhân vật AI, không phải người thật), rồi làm **lô 1 của Đợt 2 (`v3.1.0`)** theo `docs/BAI_TAP_MOI_VA_FLOW.md`. Gắn tag `v3.0.2` và `v3.1.0` riêng; xong lô 1 thì dừng chờ Claude review.

### 2026-12-22 — `v3.0.1` (Antigravity bàn giao → Claude)
- **Trạng thái:** hoàn thành **7/7 việc** trong phiếu giao việc `v3.0.1`. Đã gắn tag & Release **`v3.0.1`**, cache **`tap-den-tet-v10`**. Đang chờ Claude review `v3.0.1` và chờ người dùng duyệt ảnh mẫu nhân vật `Huy` & `Lan` (Đợt 2 bước 1).
- **Không đổi:** key `tlt_state_v1`, `v: 1`, `normalizeState()` chỉ thêm mặc định, không đụng `docs/BOI_CANH.md`, không ghi số đo thật của người dùng vào repo. Chưa commit `assets/flow_refs/` (chờ người dùng duyệt ảnh mẫu).
- **Chi tiết 7/7 việc:**
  1. **Đổi bài tính lại đơn vị & thời gian — Xong:** thêm hàm thuần `Generator.applySwap(program, blockIndex, sessionKey, slotIndex, newName, catalog, rules)` (tính lại `reps_min/reps_max/reps_mode/restSec` bằng `basePrescription`, giữ số hiệp có chặn theo `maxSetsFor`, ghi `overrides`, chạy lại cân thời gian buổi qua `tuneSingleSessionDuration`). App dùng `applySwap` cho cả màn xem trước lẫn màn Hôm nay; `renderExercise()` hỗ trợ `hold_sec` (ẩn ô `kg`, đơn vị `giây`, nút bấm giờ giữ tĩnh) và bài tay không `start_ratio === null` (ẩn ô `kg`).
  2. **Loại trừ bài sạch toàn bộ buổi & khối — Xong:** thêm hàm thuần `Generator.excludeExerciseFromProgram(program, name, fromBlockIndex, catalog, rules)` ghi vào `program.params.excluded`, thay mọi ô trùng ở mọi buổi & mọi khối từ tuần hiện tại trở đi bằng `applySwap` (lưu `overrides`), bỏ khỏi `finisherExercises`. `case 'exclude-ex'` ghi đồng thời `S.profile.excluded` và `program.params.excluded`; `save-edit-eq` đồng bộ `excluded` trước khi `createProgram` nên bài không quay lại.
  3. **Lấp đầy ô trống, không ghi đè ô 30p Giảm mỡ, trần 4 hiệp — Xong:** thêm `maxSetsFor()` (4 hiệp cho `core`/`isolation`, 5 cho `compound`); `generateBlock()` duyệt toàn bộ `tpl` (và `EXTRA_FILL_PATTERNS`) cho tới khi đủ `slotCount` bài hợp lệ; lịch 30p Giảm mỡ giữ đủ ô chính, `conditioning` làm `finisher`; bảo đảm mỗi buổi (trừ `Cardio + Bụng`) có ít nhất 1 bài bụng khi có bài hợp lệ và ưu tiên không lặp bài giữa 3 buổi Toàn thân A/B/C. Bổ sung vào `enforceNonConsecutiveHeavy()` bước cắt bài bụng thừa khi 2 ngày liền nhau đều có nhiều bài bụng (bộ `bw`).
  4. **Cân lại cập nhật gợi ý tạ, đạm, nước & bước chân — Xong:** thêm `weightAtDate(date, fallbackKg)` lấy cân gần nhất `<= date` từ `S.measures`, truyền bản sao `params` vào `GEN.buildDay` (không sửa `prog.params.weightKg` gốc), đưa `effW` vào khóa `buildDayCached`. Khi nhập `data-measure="weight"`, cập nhật ngay `#nutri-section` và `#habits-section`.
  5. **Không ghi đè `S.goals` lịch Tết — Xong:** bỏ ghi đè `S.goals.protein`/`water` trong `wiz-commit`; thêm `goalsFor(date)` (lịch tự tạo dùng `GEN.nutritionTargets` theo cân hiện tại và ưu tiên `program.goalOverride` nếu người dùng tự sửa khi lịch đang chạy; ngoài khoảng dùng `S.goals`).
  6. **Đạm theo cân tham chiếu khi BMI ≥ 27,5 — Xong:** cập nhật `nutritionTargets()` trong `app/generator.js` (`refW = 25 * (heightCm/100)^2` khi BMI ≥ 27,5; nước vẫn theo cân thật) và cập nhật mục 5 trong `docs/THIET_KE_BO_TAO_LICH.md`.
  7. **Cảnh báo hít đất khởi điểm — Xong:** chỉ đẩy `pushInfo.warning` vào `warnings` khi khối 0 thật sự chứa bài `'Hít đất'`.
- **Kiểm thử đã chạy:**
  - `node -c` toàn bộ 8 file JS (`data.js`, `ui.js`, `pose_player.js`, `programs.js`, `generator.js`, `ics.js`, `app.js`, `sw.js`): **đạt 0 lỗi**.
  - `node tools/test_generator.js`: **784 lịch tập + kiểm thử mới `v3.0.1`** (`slotCount - 1`, 3 buổi Toàn thân khác nhau, mỗi buổi có bụng, trần ≤ 4 hiệp, `applySwap` Dead bug → Plank, `excludeExerciseFromProgram` Floor press 1 tay + tái tạo sau đổi dụng cụ, `nutritionTargets` 95kg/170cm → 145g / 3250ml, không cảnh báo hít đất ở lịch Nữ có tạ đơn) → **`KẾT QUẢ: 0 lỗi!`**.
  - QA mobile `390×844` (cổng sạch `8771`): **5/5 nhóm kiểm thử đạt**, **0 console error**, **0 HTTP ≥ 400** (kiểm đủ đổi Dead bug → Plank `giữ 30–40 giây` / `42p`, không ghi đè Đạm/Nước lịch Tết `100g/2000ml`, ngày `8/2` dùng `110g/2000ml` và giảm cân `60 → 57 kg` tự đổi `110 → 105g`, Nam 95kg/170cm tay không 30p ra `145g / 3250ml` với 3 buổi Toàn thân khác nhau đều có bụng `≈ 34p`, loại `"Floor press 1 tay"` thay sạch 8 ô và đổi dụng cụ/ưu tiên không quay lại).
- **Đợt 2 bước 1 (ảnh mẫu nhân vật Huy & Lan — lưu ngoài `app/` tại `assets/flow_refs/`, chưa commit chờ duyệt):**
  - Đã tạo **3/4 ảnh PNG `832×1248`**: `huy_front.png`, `huy_side.png`, `lan_front.png`.
  - Ảnh thứ 4 (`lan_side.png`) chưa tạo được do server tạo ảnh trả lỗi tạm thời `503 UNAVAILABLE` (hết capacity cho `gemini-nano-banana-3`); đã dừng lại đúng quy tắc để không retry lặp lại.
  - Prompt mẫu chính diện dùng cho `Huy`: `Photorealistic full-body fitness model reference portrait, front view, standing straight in a relaxed neutral athletic pose with arms resting lightly at the sides, facing directly forward. A Vietnamese man in his late 20s (AI-generated original character, not resembling any celebrity or real person), naturally fit and moderately toned build (not a bodybuilder), short neat black hair, friendly calm expression. Wearing a fitted charcoal grey athletic t-shirt, black athletic shorts above the knee, and light grey training shoes with short no-show socks. Plain seamless warm cream studio background (#f7f3ed), soft even studio lighting, subtle soft floor shadow under the shoes. Head to shoes fully visible with generous empty margin above head and below feet. Realistic anatomy, five fingers on each hand. No windows, no plants, no gym equipment, no text, no logos, no tattoos, no jewelry, no watches.`
  - Prompt mẫu chính diện dùng cho `Lan`: cùng prompt trên, thay mô tả nhân vật bằng `A Vietnamese woman in her late 20s (AI-generated original character...), black hair tied in a neat low-to-mid ponytail, wearing a charcoal grey athletic sports bra, black athletic shorts (mid-thigh), and light grey training shoes`.
  - Prompt mẫu nhìn ngang (`huy_side`, `lan_side`): `strict 90-degree side profile view facing right`, tham chiếu ảnh chính diện tương ứng giữ nguyên khuôn mặt, tóc, dáng, trang phục, giày và nền `#f7f3ed`.
- **Việc tiếp theo:** chờ **Claude review `v3.0.1`** và **người dùng duyệt 3 ảnh mẫu Huy & Lan** (sau đó tạo nốt `lan_side.png` rồi mới vào 4 lô 43 bài mới Đợt 2 `v3.1.x`).

### 2026-12-22 — Phiếu giao việc `v3.0.1` (Claude review `v2.4.2` + `v3.0.0` → Antigravity sửa)
- **Kết quả review `v2.4.2`: đạt 3/3.** Sao lưu 2 bước, nhập ảnh an toàn và nhãn ngày nghỉ đều đúng phiếu. Cache `v8` khớp ở cả hai file. Vẫn cần người dùng thử nút sao lưu trên iPhone thật.
- **Kết quả review `v3.0.0`: đạt phần lớn, còn 5 lỗi phải sửa trước khi sang Đợt 2.**
  - **Đạt:** `node --check` 9/9 file; `test_generator.js` 0 lỗi; build lại `data.js` không khác một byte nào; cache `v9` khớp và `generator.js` đã nằm trong `SHELL`. Lịch Tết hôm nay 22/12 không đổi. Log Goblet squat 10 kg từ lịch Tết được dùng thay cho gợi ý theo cân. Lịch Nữ 60 kg/160 cm, Mông đùi, 3 tháng ra 13 tuần, 3 giai đoạn, xem theo tháng đúng. Nam 95 kg, 1 tháng, không có tuần giảm tải và tuần 4 là tuần kiểm tra. Nam 55 kg và 100 kg khác nhau đúng ở bài hít đất, bài xà, mức tạ và bước chân. Đau gối thì không còn Bulgarian, Thruster. Chọn T2–T3–T4 có lời nhắc và buổi giữa nhẹ chân. `.ics` có `BYDAY`. Không có console error.
- **Không đổi:** giống phiếu `v3.x` bên dưới (key `tlt_state_v1`, `v: 1`, `normalizeState()` chỉ thêm mặc định, không ghi số đo thật vào repo).

#### Việc phải làm (`v3.0.1`)
1. **"Đổi bài" và "Không tập bài này nữa" giữ nguyên đơn bài của bài cũ.** Hiện app chỉ đổi `name` của ô (`apply-swap`, `exclude-ex` trong `app/app.js`).
   - *Lỗi thấy được:* ở lịch Nữ 60 kg, đổi Dead bug sang Plank thì buổi Mông hiện "Plank 5 hiệp · 12–15 lần" kèm ô nhập kg. Đúng ra phải là giữ 30–40 giây. Thời gian buổi tụt từ ≈ 41 xuống ≈ 36 phút, ra khỏi khoảng 45 ± 5.
   - *Sửa:* thêm hàm thuần `Generator.applySwap(program, blockIndex, sessionKey, slotIndex, newName, catalog, rules)`. Hàm này tính lại `reps_min/reps_max/reps_mode/restSec` bằng `basePrescription()` cho bài mới, giữ số hiệp, rồi chạy lại bước chỉnh thời gian của buổi đó (mục 11.3). App gọi hàm này cho cả nút Đổi bài ở màn xem trước lẫn ở màn Hôm nay.
2. **"Không tập bài này nữa" chỉ thay 1 ô.** Bài bị loại vẫn còn ở buổi khác trong tuần và ở các khối sau.
   - *Ví dụ:* lịch Nam 70 kg, Tăng cơ, 6 tháng: "Floor press 1 tay" có ở cả Thân trên A và Thân trên B, đủ 4 khối. Ngoài ra `save-edit-eq` tạo lại lịch từ `p.params.excluded` (không có bài vừa loại), nên bài đó quay lại.
   - *Sửa:* khi loại một bài, ghi bài đó vào `S.profile.excluded` **và** `program.params.excluded`. Thay bài ở mọi ô từ tuần hiện tại trở đi, ở mọi buổi và mọi khối còn lại, bằng `applySwap` (bài thay cùng kiểu động tác). Ghi vào `overrides` để lần tạo lại sau vẫn giữ. Các tuần đã qua và log cũ giữ nguyên.
3. **Ô trống bị bỏ luôn nên buổi tập quá ít bài và lặp lại.**
   - *Ví dụ:* lịch Nam 95 kg/170 cm, Giảm mỡ, 3 buổi, 30 phút, chỉ tay không. Cả 3 buổi Toàn thân A, B, C đều chỉ có Hít đất, Nằm sấp chữ Y–T, Leo núi. Không có bài bụng nào, dù Plank, Crunch và Dead bug đều sẵn sàng. Tuần 4, Y–T lên tới 5 hiệp.
   - Tương tự, lịch Nữ, Mông đùi, không có ghế: buổi Mông chỉ có 3 bài (RDL, Goblet, Dead bug 5 hiệp), còn buổi Chân sau + Mông lặp lại đúng RDL và Goblet.
   - *Sửa:* ô nào không có bài phù hợp thì lấy ô kế tiếp trong mẫu (đúng như mục 11.3 bản thiết kế: "thêm ô tiếp theo trong mẫu"), cho tới khi đủ `slotCount`. Với lịch 30 phút Giảm mỡ, ô `conditioning` được thêm **sau** khi đã đủ các ô khác, không thay chỗ của chúng. Bài bụng và bài đơn khớp tối đa 4 hiệp.
   - *Thêm vào `test_generator.js`:*
     - khi thư viện còn bài hợp lệ, mỗi buổi có ít nhất `slotCount − 1` bài;
     - lịch 3 buổi Toàn thân thì 3 buổi trong tuần không giống hệt nhau;
     - mỗi buổi (trừ Cardio + Bụng) có ít nhất 1 bài bụng khi có bài bụng hợp lệ.
4. **Cân lại không cập nhật gì.** Ô cân nặng chỉ ghi `S.profile.weightKg`, còn `buildDay()` vẫn đọc `program.params.weightKg` lúc tạo lịch. Vì vậy gợi ý tạ, đạm, nước và bước chân giữ nguyên dù cân đã đổi.
   - *Sửa:* trong khoảng ngày của lịch tự tạo, lấy số cân gần nhất (≤ ngày đang xem) trong `S.measures`. Nếu chưa có thì dùng `params.weightKg`. Truyền số này vào `buildDay` (qua bản sao của `params`, không sửa `params` gốc). Thêm số cân vào khóa của `buildDayCached`.
5. **Tạo lịch mới đổi ngay mục tiêu đạm và nước của lịch Tết.** Ví dụ hôm nay 22/12, tạo một lịch bắt đầu 08/02 thì `S.goals.protein` đổi từ 100 thành 110 ngay lập tức.
   - *Sửa:* không ghi đè `S.goals` khi tạo lịch. Thêm hàm `goalsFor(date)`: trong khoảng ngày của lịch tự tạo thì trả `program.nutrition` (tính theo cân hiện tại ở việc 4); ngoài khoảng đó trả `S.goals`. Nếu người dùng tự sửa đạm hoặc nước trong lúc lịch tự tạo đang chạy, lưu vào `program.goalOverride` và ưu tiên giá trị đó.
6. **Sửa bản thiết kế (lỗi của Claude): đạm cho người BMI cao.** Với BMI ≥ 27,5, tính đạm theo "cân tham chiếu" = 25 × (chiều cao m)², không tính theo cân thật. Ví dụ Nam 95 kg/170 cm ra khoảng 145 g thay vì 190 g. Nước vẫn tính theo cân thật. Antigravity sửa cả `nutritionTargets()` và mục 5 trong `docs/THIET_KE_BO_TAO_LICH.md`.
7. **Nhỏ:** chỉ hiện cảnh báo "bài hít đất khởi điểm chưa sẵn sàng" khi lịch thật sự có ô hít đất tay không. Hiện lịch Nữ có tạ đơn dùng Floor press mà vẫn hiện cảnh báo này.

- **Đạt khi:**
  - Đổi Dead bug sang Plank: hiện "giữ 30–40 giây", không có ô kg, thời gian buổi vẫn trong 45 ± 5.
  - Loại "Floor press 1 tay" ở lịch Nam 70 kg 6 tháng: tuần này và mọi tuần sau không còn bài đó ở bất kỳ buổi nào. Sau đó bấm "Đổi dụng cụ" và lưu thì bài vẫn không quay lại.
  - Lịch Nam 95 kg tay không 30 phút: mỗi buổi có ít nhất 1 bài bụng, 3 buổi trong tuần khác nhau, thời gian 30 ± 5.
  - Lịch đang chạy, ghi cân nặng giảm 3 kg: gợi ý tạ của bài chưa có log và mục tiêu đạm đổi theo.
  - Hôm nay 22/12, tạo lịch bắt đầu 08/02: đạm và nước của lịch Tết giữ nguyên. Chuyển tới ngày 08/02 thì đạm và nước theo lịch mới.
  - `test_generator.js` 0 lỗi, kể cả các kiểm tra mới ở việc 3.
- **Phát hành:** nâng cache lên `v10` ở cả hai file; chạy `node -c`; QA 390×844; gắn tag `v3.0.1`.
- **Sau đó:** bắt đầu Đợt 2, bước 1: tạo 4 ảnh mẫu nhân vật Huy và Lan rồi dừng lại cho người dùng duyệt. Bước này không đụng code, nên có thể làm song song với `v3.0.1`.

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
