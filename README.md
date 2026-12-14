# Tập đến Tết 2027

App theo dõi giáo án tập tạ tại nhà từ 14/12/2026 đến Tết (6/2/2027). Dùng trên điện thoại iPhone và Android, chạy được khi không có mạng.

## App có gì
- **Hôm nay**: buổi tập của ngày, nút gạt *1 quả tạ / Đủ dụng cụ*. Nhập tạ và số lần, tick từng hiệp. Tick xong thì đồng hồ nghỉ tự chạy, hết giờ có tiếng bíp (Android rung thêm). Bấm "Hướng dẫn" để xem kỹ thuật. Ngày cardio có đồng hồ 40/20.
- **Tăng tạ tự động**: đủ số hiệp và mọi hiệp chạm số lần trên cùng thì buổi sau app gợi ý "Lên X kg" kèm cách lắp bánh. Tạ 14,5 kg thì gợi ý tăng độ khó. Tuần Tết giữ nguyên tạ.
- **Lịch 8 tuần**: xanh là đã tập, cam là tập dở, đỏ là bỏ lỡ. Bấm một ngày để mở buổi đó hoặc **dời buổi**: các buổi sau trong tuần lùi theo 1 ngày và lấy ngày nghỉ để bù. Có nút khôi phục lịch gốc.
- **Thói quen**: Đủ đạm, 8.000 bước, Ngủ 7 tiếng, cộng lại thành điểm ngày 0–4.
- **Tiến độ**: đếm ngược đến Tết, biểu đồ cân nặng và vòng bụng, nhắc lịch chụp ảnh, bảng tạ của từng bài.
- **Thêm**: xuất và nhập file sao lưu, bảng ghép tạ, cách cài lên màn hình chính.

Dữ liệu bạn nhập chỉ nằm trong trình duyệt của điện thoại. Thỉnh thoảng nên vào **Thêm → Xuất file sao lưu**.

## Cấu trúc
| Đường dẫn | Là gì |
|---|---|
| `app/` | Toàn bộ app (HTML, CSS, JS thuần, không cần cài gì). Đây là thứ được đăng lên mạng. |
| `app/data.js` | Giáo án đã gộp từ `data/*.json`. **Không sửa tay.** |
| `data/` | Nguồn dữ liệu gốc: giáo án, bài tập, bảng ghép tạ. |
| `tools/build_data.py` | Gộp `data/*.json` thành `app/data.js`. Chạy lại mỗi khi sửa `data/`. |
| `tools/make_icons.py` | Vẽ icon app. |
| `.github/workflows/pages.yml` | Tự đăng `app/` lên GitHub Pages mỗi lần đẩy code. |

## Chạy thử trên máy tính
Cần Python (máy bạn đã có). Mở PowerShell trong folder này rồi gõ:

```powershell
python -m http.server 8765 --directory app
```

Sau đó mở trình duyệt vào http://localhost:8765. Bấm `Ctrl + C` trong PowerShell để tắt.

## Đưa lên GitHub để dùng trên điện thoại (làm 1 lần)
1. Tạo tài khoản ở https://github.com nếu chưa có.
2. Bấm **New repository**, đặt tên ví dụ `tap-den-tet`, chọn **Public** (GitHub Pages miễn phí cần repo public), không tick thêm gì, bấm **Create repository**.
3. Trong PowerShell, ở folder này, chạy lần lượt (thay `TEN_BAN` bằng tên tài khoản GitHub):
   ```powershell
   git remote add origin https://github.com/TEN_BAN/tap-den-tet.git
   ```
   ```powershell
   git push -u origin main
   ```
   Lần đầu Windows sẽ mở cửa sổ đăng nhập GitHub.
4. Trên trang repo: **Settings → Pages → Source: GitHub Actions**.
5. Vào tab **Actions**, chờ dấu ✓ xanh (khoảng 1 phút). Link app sẽ là `https://TEN_BAN.github.io/tap-den-tet/`.

### Cài lên điện thoại
- **iPhone**: mở link bằng **Safari** → nút Chia sẻ → **Thêm vào MH chính**.
- **Android**: mở link bằng **Chrome** → ⋮ → **Cài đặt ứng dụng** (hoặc **Thêm vào màn hình chính**).

Lưu ý: trên iPhone, dữ liệu trong app cài ở màn hình chính tách riêng với dữ liệu khi mở bằng Safari. Hãy luôn mở app từ icon.

## Cập nhật app về sau
Sửa code xong thì chạy:
```powershell
git add -A
```
```powershell
git commit -m "Mô tả thay đổi"
```
```powershell
git push
```
Khoảng 1 phút sau, mở lại app trên điện thoại (khi có mạng) là có bản mới. Dữ liệu đã nhập không bị mất.

## Quyền riêng tư
Repo public nên ai có link repo đều xem được code và giáo án. Số đo bạn nhập trong app **không** được đẩy lên GitHub. Folder `excel/` đã được loại khỏi git (`.gitignore`) vì file Excel có số đo cá nhân. Trong `CLAUDE.md` và `docs/` có chiều cao, cân nặng; nếu không muốn công khai thì xóa các dòng đó trước khi đẩy.
