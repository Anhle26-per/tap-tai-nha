# CLAUDE.md: App theo dõi tập luyện đến Tết 2027

Folder này chứa toàn bộ phiên trò chuyện về giáo án tập tạ tại nhà, gói lại để làm thành app. Hãy trả lời người dùng bằng **tiếng Việt**. Tên biến và code dùng tiếng Anh.

## Người dùng
- Người mới tập. Cao 1m65, nặng khoảng 56 kg. Tập 1 tiếng mỗi ngày tại nhà.
- Mục tiêu: có bụng 6 múi và vóc dáng đẹp trước Tết (Thứ 7, 6/2/2027).
- Từ 14/12/2026 lịch đổi trọng tâm sang **thân trên, tay và bụng**. Chân chỉ tập vừa phải, 1 buổi mỗi tuần.
- Dụng cụ thay đổi theo ngày:
  - **Thường ngày ("1 quả tạ")**: chỉ có 1 quả tạ đơn, gồm 1 tay đòn và 8 bánh (2,5 / 2 / 1,5 / 1,25 kg, mỗi loại 2 bánh). Nặng nhất 14,5 kg.
  - **Hôm "Đủ dụng cụ"**: có 2 quả tạ và tạ đòn (bộ 30 kg, 16 bánh, 2 tay đòn 50 cm, ống nối 40 cm).

Bối cảnh đầy đủ ở `docs/BOI_CANH.md`. Quy tắc tập và quy tắc tăng tạ ở `docs/QUY_TAC_TAP.md`.

## Dữ liệu (nguồn chuẩn cho app)
| File | Nội dung |
|---|---|
| `data/plan.json` | 55 ngày, từ 14/12/2026 đến 6/2/2027. Mỗi ngày có các khối: khởi động, bài tập (mỗi bài có 2 bản `one_dumbbell` và `full_kit`, cùng số hiệp), circuit, cardio, bụng, giãn cơ. Ngoài ra có cờ `measure` (cân và đo bụng), `photo` (chụp ảnh) và `habits`. |
| `data/exercises.json` | Danh sách bài tập, mỗi bài có hướng dẫn kỹ thuật (`cue`), cờ tập từng bên (`per_side`) và bài thay thế khi đủ dụng cụ. |
| `data/weights.json` | Các mức tạ ghép được, cách lắp bánh và mức kế tiếp khi tăng tạ. |
| `checklist/tuan_XX.md` | Checklist từng tuần ở dạng markdown, đúng nội dung đang có trong doc của người dùng. |
| `excel/Theo dõi tập luyện từ 14-12.xlsx` | File Excel người dùng đang dùng: lịch tổng, nhật ký, số đo, bảng ghép tạ. App nên thay được file này. |
| `scripts/` | Các script Python đã sinh ra dữ liệu trên. Chỉ để tham khảo; chúng phụ thuộc lẫn nhau và vào các file cũ không có trong folder này. |

Lưu ý về dữ liệu:
- `reps_min` / `reps_max` bằng `null` nghĩa là bài tay không: tập tối đa nhưng chừa lại số lần ghi ở `leave_in_reserve`.
- `superset_with_next: true` nghĩa là làm liền bài kế tiếp, không nghỉ.

## App nên có (gợi ý, hỏi lại người dùng trước khi chốt)
1. **Màn Hôm nay**: hiện buổi tập của ngày, có nút gạt "1 quả tạ / Đủ dụng cụ" để đổi danh sách bài. Mỗi bài tick được từng hiệp, nhập được tạ và số lần, bấm vào xem hướng dẫn. Có đồng hồ nghỉ theo `rest`.
2. **Tăng tạ tự động** theo double progression (xem `docs/QUY_TAC_TAP.md`). Khi đạt mục tiêu, báo "Lên X kg" kèm cách lắp bánh lấy từ `weights.json`. Nếu tạ đã 14,5 kg thì báo "Tăng độ khó".
3. **Lịch**: xem cả 8 tuần, đánh dấu ngày đã tập hoặc bỏ lỡ. Cho dời buổi khi lỡ ngày, vì người dùng từng lỡ vài ngày và đã nhờ xếp lại lịch.
4. **Thói quen hằng ngày**: Đủ đạm, 8.000 bước, Ngủ 7 tiếng.
5. **Số đo**: cân nặng và vòng bụng mỗi sáng thứ 2, vẽ biểu đồ. Nhắc chụp ảnh vào các ngày 21/12, 4/1, 18/1, 1/2 và ảnh "after" ngày 5/2.
6. Giao diện tiếng Việt, ưu tiên dùng trên điện thoại, lưu dữ liệu offline.

Người dùng có thể chưa quen lập trình. Hãy chọn stack đơn giản và giải thích cách chạy thật rõ.
