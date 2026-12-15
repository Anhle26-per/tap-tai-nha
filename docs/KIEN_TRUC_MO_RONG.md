# Kiến trúc mở rộng cho Gym (Nam/Nữ) & Yoga (Nam/Nữ)

App đã tách sẵn lớp dữ liệu chương trình (`app/programs.js`) và bộ render block (`BLOCK_RENDERERS` trong `app/app.js`) để sau này thêm **Gym** và **Yoga** mà không phải viết lại giao diện hay bộ đếm.

## 1. Cấu trúc dữ liệu Gym thích nghi theo dụng cụ thiếu
Mỗi bài tập trong giáo án Gym có thể khai báo danh sách `variants` kèm mảng `requires` và `gender` (`'all' | 'male' | 'female'`). Khi người dùng tick/bỏ tick bất kỳ dụng cụ nào trong `availableEquipment`, `EquipmentResolver.resolveExerciseVariant(block, ctx)` sẽ tự chọn biến thể phù hợp đầu tiên hoặc tự chuyển sang bài thay thế không cần dụng cụ bị thiếu:

```json
{
  "type": "exercise",
  "variants": [
    {
      "name": "Đẩy ngực tạ đòn nằm ghế ngang",
      "requires": ["barbell", "bench"],
      "gender": "all",
      "sets": 4, "reps_min": 8, "reps_max": 10, "rest": "90s"
    },
    {
      "name": "Đẩy ngực tạ đơn trên ghế",
      "requires": ["dumbbells", "bench"],
      "gender": "all",
      "sets": 4, "reps_min": 10, "reps_max": 12, "rest": "90s"
    },
    {
      "name": "Hít đất (thay thế khi thiếu ghế/tạ)",
      "requires": [],
      "gender": "all",
      "sets": 4, "reps_mode": "amrap_leave_in_reserve", "rest": "60s"
    }
  ]
}
```

## 2. Cấu trúc dữ liệu Yoga (Nam/Nữ)
Chương trình Yoga dùng chung màn đồng hồ vòng tròn `#interval` (`startGuidedSequence`) và `BLOCK_RENDERERS` để hiển thị chuỗi tư thế và dẫn nhịp giữ tĩnh:

- `pose_hold`: tương tự khối Bụng/Giãn cơ, định nghĩa danh sách `{ name, secs, per_side, breath_cue }`.
- `yoga_flow`: chuỗi các tư thế nối tiếp nhau, chuyển nhịp mượt bằng vòng tròn đếm ngược SVG.
- Dụng cụ Yoga (`mat`, `block`, `strap`) cũng đi qua `EquipmentResolver` để gợi ý biến thể phù hợp nếu người dùng chưa có gạch hay dây hỗ trợ.

## 3. Điểm nối trong mã nguồn
- `app/programs.js`: đăng ký thêm các ngày/giáo án của `gym` và `yoga`, đổi `status: 'active'` khi sẵn sàng.
- `app/app.js`: bổ sung renderer mới vào `BLOCK_RENDERERS` và hiển thị bộ chọn chương trình + giới tính + checklist dụng cụ từ `S.profile` (`{ programId, gender, equipment }`).
