# Kiểm thử e2e

Chạy app thật trong Edge ẩn, bấm như người dùng. Không cần cài gì thêm.

```
node tools/e2e/run.js                    # tất cả
node tools/e2e/run.js man-hinh           # một tệp man-hinh.e2e.js
node tools/e2e/run.js tap,lich           # vài tệp
node tools/e2e/run.js tap --loc "nghỉ"   # chỉ các ca có chữ này trong tên
```

- Luôn dùng Firebase giả (`tools/fake_firebase.js`), không gọi dự án thật.
- Cả máy chỉ mở tối đa 2 Edge một lúc. Chạy nhiều lệnh song song thì lệnh sau tự chờ.
- Ca hỏng có ảnh chụp trong `tools/e2e/out/` (không đưa lên git).
- Mặc định coi như đã xem hướng dẫn. Muốn thử như người mới thì mở với `state: { guide: {} }` hoặc `raw: null`.
- Mỗi ca tự gọi `t.open({...})` để bắt đầu từ dữ liệu sạch, không dựa vào ca trước, tối đa 60 giây.

| Tệp | Luồng |
|---|---|
| `man-hinh` | 5 trang, nhiều cỡ máy, sáng và tối, nam và nữ: không tràn, không lỗi, nút đủ lớn và có tên |
| `tap` | Buổi tập từ khởi động tới tổng kết, đồng hồ nghỉ, tập nhanh, yoga, giọng và nhạc |
| `lich` | Tạo lịch nhà, gym, yoga; dời, bù, bỏ buổi; đổi bài; lịch dài; qua Tết |
| `huong-dan` | Màn chào người mới, chỉ dẫn từng nút ở Hôm nay và lúc tập, xem lại, câu hay hỏi; người cũ không bị làm phiền |
| `theo-doi` | Đạm nước, món ăn, thói quen, ghi chú, số đo, ảnh, huy hiệu, cài đặt, sao lưu, dữ liệu cũ |
| `tai-khoan` | Đăng ký, đồng bộ hai máy, đăng xuất, xóa; nhóm bạn; chạy khi mất mạng |
