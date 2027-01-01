# Bật tài khoản cho app (Firebase)

> **Đã làm xong ngày 2026-12-29** cho dự án `tap-tai-nha`. Các bước dưới để dành khi cần dựng lại.

Làm một lần. Chỉ dùng gói miễn phí **Spark**, không cần nhập thẻ. Nếu trang có mời nâng lên **Blaze** thì bỏ qua: ở gói Spark, dùng quá mức thì tạm ngừng chứ không phát sinh tiền.

## 1. Tạo dự án
1. Mở <https://console.firebase.google.com> và đăng nhập Google.
2. Bấm **Add project** (hoặc nút tạo dự án mới), đặt tên, ví dụ `tap-tai-nha`.
3. Google Analytics và Gemini: tắt cả hai, app không dùng.
4. Bấm **Create project**.

## 2. Bật đăng nhập bằng email
1. Menu trái: **Security > Authentication** (bấm **Get started** nếu có).
2. Tab **Sign-in method**, chọn **Email/Password**, bật dòng đầu tiên, bấm **Save**. Không bật "Email link".

## 3. Tạo nơi lưu dữ liệu
1. Menu trái: **Databases & Storage > Firestore**, bấm **Create database**.
2. Nếu hỏi phiên bản thì chọn **Standard**; tên để nguyên `(default)`.
3. Vị trí: chọn **asia-southeast1 (Singapore)** cho gần Việt Nam. Chọn rồi không đổi được.
4. Chọn **Production mode**, bấm **Create**. Đừng chọn Test mode, vì chế độ đó ai cũng đọc được.

## 4. Dán luật bảo vệ dữ liệu (bắt buộc)
1. Trong Firestore mở tab **Rules**, xóa hết chữ đang có.
2. Dán toàn bộ nội dung file [`firebase/firestore.rules`](../firebase/firestore.rules), bấm **Publish**.

## 5. Lấy mã nối vào app
1. Trang tổng quan của dự án, bấm biểu tượng **Web** (`</>`), đặt tên bất kỳ, bấm **Register app**. Không cần bật Hosting.
2. Màn hình hiện đoạn `firebaseConfig`. Chỉ cần hai dòng `apiKey` và `projectId`, chép vào `app/account_config.js`.

Hai mã này nằm trong app nên ai cũng xem được, và được phép như vậy: Google ghi rõ mã này chỉ để nhận diện dự án. Thứ bảo vệ dữ liệu là luật ở bước 4. **Không bao giờ** đưa vào repo hay gửi cho ai: mật khẩu Google, hoặc file "service account" / "private key".

## Cho người sửa code
- Lõi: `app/account.js` (REST, không thư viện, không đụng DOM). Giao diện: các hàm `renderAccount`, `openAccForm`, `submitAccForm` trong `app/app.js`.
- Mỗi người một tài liệu `users/{uid}` gồm `v, enc, data, savedAt`; `data` là `S` dạng JSON, từ 200 KB thì nén gzip. Không gửi `theme`, `lastBackupAt` và ảnh tiến độ.
- Gộp 3 chiều bằng `merge3(base, local, remote)`; ghi kèm điều kiện `currentDocument.updateTime` nên hai máy không ghi đè nhau.
- Đổi cấu trúc dữ liệu theo cách bản cũ không hiểu được thì tăng `v` ở cả `account.js` và luật.
- Kiểm thử: `node tools/test_account.js`. `tools/fake_firebase.js` là Firebase giả, chạy được thành máy chủ để thử trên trình duyệt (khai báo thêm `authUrl, tokenUrl, firestoreUrl` trong cấu hình). Firebase giả **không** kiểm được file luật.
- Sửa `firebase/firestore.rules` thì phải tự dán và **Publish** lại trong Firebase, đẩy code không tự cập nhật luật. Xong chạy `node tools/live_account.js` để kiểm với Firebase thật (tạo hai tài khoản thử rồi tự xóa).
- Nhóm tập: `circles/{mã}` chỉ có `at`; `circles/{mã}/members/{uid}` có `name, days, level, cheers, at`. Trước khi đổi `circles: true` trong `app/account_config.js` phải đăng luật mới rồi chạy `node tools/live_account.js nhom` (để lại một nhóm rỗng, không có tên ai).
- Mức miễn phí mỗi ngày: 50.000 lượt đọc, 20.000 lượt ghi; tổng 1 GiB lưu trữ.
