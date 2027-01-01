/* Địa chỉ dự án Firebase dùng cho đăng nhập và đồng bộ. Cách lấy: docs/TAI_KHOAN_FIREBASE.md
 * Để trống thì app ẩn hoàn toàn phần tài khoản.
 * apiKey của Firebase cho web chỉ là mã nhận diện dự án, ai mở app cũng thấy, không phải mật khẩu.
 * Dữ liệu được bảo vệ bằng luật trong firebase/firestore.rules.
 */
// circles: bật nhóm tập cùng bạn bè, chỉ bật sau khi đã đăng luật mới trong firebase/firestore.rules
window.ACCOUNT_CONFIG = { circles: false, apiKey: 'AIzaSyD8OtbwBb1BqEhiUgkAygYB3R1SJyhh03Y', projectId: 'tap-tai-nha' };
