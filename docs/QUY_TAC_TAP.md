# Quy tắc tập luyện

## Lịch tuần (từ 14/12/2026)
| Ngày | Buổi (`session`) | Nội dung |
|---|---|---|
| Thứ 2 | Đẩy | Ngực + vai + tay sau + bụng |
| Thứ 3 | Chân | Chân (vừa phải) + bụng |
| Thứ 4 | Kéo | Lưng + tay trước (không có bụng) |
| Thứ 5 | Cardio | Cardio + bụng + giãn cơ 10 phút |
| Thứ 6 | Tay | Vai + tay + bụng |
| Thứ 7 | Toàn thân | Circuit thiên thân trên + bụng |
| Chủ nhật | Nghỉ | Đi bộ nhẹ |

Ngoại lệ tuần Tết: T2 1/2 Đẩy, T3 2/2 Chân, T4 3/2 Kéo, T5 4/2 Tay, T6 5/2 nghỉ và chụp ảnh "after", T7 6/2 Mùng 1 Tết nghỉ.

## Giai đoạn
- **GĐ1** (đến 20/12): số hiệp thấp. Bài tay không chừa 2 lần.
- **GĐ2** (21/12–17/1): thêm hiệp. Bài tay không chừa 1–2 lần. Cardio là circuit 40/20 × 5 bài × 4 vòng, sau đó đi bộ 10 phút.
- **GĐ3** (18/1–31/1): nhiều hiệp nhất. Bài tay không chừa 1 lần. Cardio là circuit 40/20 × 5 bài × 5 vòng.
- **Tuần Tết** (1–6/2): giống GĐ3 nhưng mỗi bài bớt 1 hiệp và giữ nguyên tạ.
- Circuit thứ 7: GĐ1 3 vòng (nghỉ 2 phút), GĐ2 4 vòng (nghỉ 90 giây), GĐ3 5 vòng (nghỉ 60 giây), tuần Tết 3 vòng.

Số hiệp và số lần cụ thể của từng ngày đã có sẵn trong `data/plan.json`.

## Tăng tạ (double progression)
Mỗi bài có khoảng lần, ví dụ 3×10–12.
- Khi **mọi hiệp** đều đạt số lần trên cùng (12), buổi sau tăng lên mức tạ kế tiếp.
- Chưa đạt thì giữ tạ và cố thêm lần.
- Ngày "1 quả tạ": mức kế tiếp lấy theo `data/weights.json`. Danh sách mức: 2,5 · 3 · 4 · 5 · 5,5 · 6,5 · 7 · 7,5 · 8 · 9 · 9,5 · 10,5 · 11,5 · 12 · 14,5 kg.
- Tạ đã 14,5 kg, hoặc bài tay không: **tăng độ khó** thay vì tăng tạ. Cách tăng: hạ tạ chậm 3–4 giây, dừng 2 giây ở điểm khó, hoặc thêm 2–3 lần mỗi hiệp.
- Ngày "Đủ dụng cụ": chỉ báo "Tăng tạ" (có nhiều bánh hơn nên không gợi ý mức cụ thể).
- Số tạ ghi là tổng bánh trên mỗi quả, chưa tính tay đòn. Bài có "/bên" thì ghi số lần của 1 bên.

Công thức đang dùng trong Excel (cột "Buổi sau"):
```
Nếu chưa đủ dữ liệu → trống
Nếu số hiệp đã làm >= số hiệp mục tiêu VÀ mọi hiệp >= số lần tối đa:
    Đủ dụng cụ → "Tăng tạ"
    Tạ trống / 0 / >= 14,5 → "Tăng độ khó"
    còn lại → "Lên <mức kế tiếp trong bảng ghép tạ> kg"
Ngược lại → "Giữ tạ"
```

## Thói quen và theo dõi
- Mỗi ngày: Đủ đạm · 8.000 bước · Ngủ 7 tiếng. Excel tính thêm "Điểm ngày" từ 0 đến 4: 3 thói quen cộng 1 điểm nếu tập xong.
- Sáng thứ 2: cân và đo vòng bụng. Đo sau khi đi vệ sinh, trước khi ăn, thước ngang rốn, thở ra bình thường.
- Chụp ảnh 3 góc vào các ngày 21/12, 4/1, 18/1, 1/2. Ảnh "after" chụp ngày 5/2.
- Mỗi buổi tạ khởi động 10 phút. Trước bài tạ đầu tiên làm thêm 1 hiệp 10 lần với khoảng 50% tạ và 1 hiệp 5 lần với khoảng 75% tạ.
