# Sandrone × Fagio · V7

Bản xem thử ngoại tuyến cho ba biến thể của chiêu 3. Tệp phim bên ngoài gói phát toàn cảnh trong 3 giây đầu, sau đó phát cận cảnh ở tốc độ 0,5× trong 4 giây. Video không có âm thanh.

## Mở bộ Spine

Giữ sandrone.json, sandrone.atlas, sandrone.png và steps.png cùng thư mục. Dùng trình xem hỗ trợ Spine 4.2 và atlas hai trang. Trang đầu chứa nguyên ảnh V6, gồm dáng đứng và dáng ngồi V5. Trang thứ hai chứa các dáng chuyển động mới. Nếu thiếu trang thứ hai, đoạn ngồi xuống và đứng lên sẽ không hiển thị đúng.

## Thay đổi trong bản V7

- Tám hình trung gian thể hiện thay đổi góc mặt, vai, tay, đầu gối và nếp váy. Không dùng phép co ngang hông để quay toàn bộ nhân vật. Ghế có trục chuyển động riêng.
- Hai tay áo ở các dáng đầu xoay theo khuỷu. Khi ngồi, chân nhấc lên và cẳng chân xoay quanh gối trước khi Sandrone vắt chân. Khi đứng lên, chân hạ theo quỹ đạo ngắn hơn.
- Đoạn ngồi giữ nguyên tạo hình V5. Bốn xung bắn ở giây 0,700 / 0,867 / 1,033 / 1,200 tính từ đầu chiêu. Mỗi clip dài 2 giây. Thời điểm bắn chỉ phục vụ hình ảnh.
- Các hình trung gian được vẽ riêng nên nét mặt, tóc và váy có thể thay đổi nhẹ. Khi xem chậm vẫn thấy nhịp thay hình. Video xuất ở 60 hình/giây, một số tư thế được giữ qua nhiều khung.

## Kiểm tra và tái tạo

Cài Node.js, chạy npm install rồi npm test. Dùng npm run render với FFmpeg có libx264 trong PATH. Để tránh ghi đè, xuất phim trong thư mục chưa có phim cùng tên. Dùng node render.mjs --poses rồi node strip.mjs để dựng bảng chuyển dáng. Phông nền, bóng sàn và máy quay thuộc phần xem thử.

result.json lưu kết quả kiểm tra lưới, điểm neo và các mốc bắn ở 60 Hz. seams.json ghi phép thử đường nối cánh tay Fagio. integrity.json đối chiếu ảnh gốc và 15 chuyển động khác với V6, cùng 723 lần lấy mẫu trên ba clip ở 120 Hz. Phép thử xác nhận mỗi mẫu chỉ có một dáng nhân vật hiện lên và các xương chuyển dáng không bị co giãn. Các phép thử này không đánh giá mọi khác biệt về nét vẽ.

Nếu cần tạo lại dữ liệu từ V6, đặt thư mục đã giải nén của V6 bên cạnh V7. Dùng một bản sao của V7 vì lệnh tiếp theo ghi lại tệp dữ liệu. Chạy node transition.mjs ../v6 rồi node verify.mjs ../v6. Cần tệp cels.png trong V7 và giữ nguyên trang sandrone.png của V6.

## Giới hạn

Chưa thử trộn clip trên Unity hoặc tích hợp vào client Reverse: 1999. Gói có 18 clip và còn thiếu 22 chuyển động tham chiếu trong result.json. Không cài trực tiếp vào game.
