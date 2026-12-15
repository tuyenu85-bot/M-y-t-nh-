# Máy tính thông minh — PWA

## Đưa lên GitHub Pages
1. Tạo repository mới trên GitHub, ví dụ `may-tinh-thong-minh`.
2. Giải nén toàn bộ thư mục trong ZIP.
3. Tải **các file và thư mục bên trong** `MayTinhThongMinh_PWA` lên thư mục gốc repository (phải thấy `index.html` ở gốc).
4. Vào **Settings → Pages**.
5. Ở **Build and deployment**, chọn **Deploy from a branch**, chọn nhánh `main` và thư mục `/ (root)`, rồi Save.
6. Chờ GitHub Pages xuất bản. Mở URL GitHub Pages bằng Chrome trên Android.
7. Chọn menu Chrome `⋮` → **Cài đặt ứng dụng** hoặc **Thêm vào màn hình chính**.

## Chức năng
- Máy tính nhập tay với +, −, ×, ÷, %, ngoặc.
- Chọn số chữ số thập phân; làm tròn thông thường, luôn lên, luôn xuống hoặc không làm tròn.
- Lưu cài đặt trong localStorage để giữ nguyên sau khi đóng/mở lại.
- Hiển thị kết quả đã làm tròn và tùy chọn hiển thị kết quả chính xác.
- Đọc kết quả bằng giọng nói có sẵn trên thiết bị.
- Nhận dạng giọng nói tiếng Việt qua Web Speech API nếu trình duyệt hỗ trợ.
- Tính đơn hàng nhiều dòng; chọn làm tròn từng dòng hoặc chỉ làm tròn tổng.
- Lịch sử tính toán lưu trên thiết bị.
- Service worker cache các tệp ứng dụng để mở lại khi ngoại tuyến.

## Lưu ý kỹ thuật
- Đây là PWA chạy trên trình duyệt, không phải APK Android native.
- Nhận dạng giọng nói Web Speech API thường phụ thuộc Chrome/Google speech service và kết nối mạng; khả năng chạy ngoại tuyến không được đảm bảo.
- Giọng nam/nữ phụ thuộc các voice tiếng Việt được Android và Chrome cung cấp. Tên lựa chọn là mức ưu tiên, không thể bảo đảm thiết bị có đủ cả hai giọng.
- Bản hiện tại dùng số JavaScript (Number), phù hợp tính toán thông thường nhưng phép tính tài chính cần độ chính xác thập phân cao nên nên kiểm thử với bộ số thực tế trước khi dùng chốt đơn.
- Để cập nhật ứng dụng sau khi thay file trên GitHub, có thể cần tải lại trang hoặc xóa dữ liệu cache của site.
