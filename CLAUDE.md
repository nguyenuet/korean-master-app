# Korean Master

Đọc `README.md` trước: cấu trúc, lệnh, và bảng "Muốn sửa gì thì vào đâu". Khi đổi cấu trúc hay cách làm thì cập nhật file đó.

## Quy tắc của sản phẩm

- Giao diện tiếng Việt, đơn giản, hiện đại. **Không viết câu miêu tả tính năng trên màn hình**; chỉ có tiêu đề, nút, nhãn ngắn, và chữ khi người dùng thật sự bị kẹt (lỗi, chỗ trống, lý do chưa đạt).
- Không nhắc tên giáo trình trên giao diện. Không có XP hay bảng thống kê số bài, số từ.
- Bài tập không tự phát âm thanh, không chấm từng câu, được qua lại tự do khi chưa trả lời; chỉ chấm khi nộp.
- Mỗi cấp đúng 20 bài. Bài tập không đánh đố, chỉ dùng từ và ngữ pháp đã học.
- Bấm lưu luôn mở danh sách bộ sưu tập, bộ dùng gần nhất được tích sẵn.
- Nội dung bám chủ đề và ngữ pháp của giáo trình nhưng tự viết, không chép.

## Quy tắc của code

- Chú thích và tên trong code bằng tiếng Anh; chữ người dùng thấy bằng tiếng Việt.
- Dùng màu theo vai trò (`bg-surface`, `bg-raised`, `bg-canvas`, `text-ink`, `border-line`, `text-accent-text`...), không dùng `bg-white`/`text-black`, để bản tối tự đúng. Phần nằm trên bìa màu thì dùng màu cố định (`bg-[#fff]`, `text-night`).
- Địa chỉ trang luôn lấy từ `paths` trong `src/routes.ts`.
- Đề thi đang làm dở lưu vị trí sau khi xáo trộn: đổi `shuffleSeeded` thì phải đổi khóa nháp trong `services/exam.ts`.
- `src/shared` chạy cả trên máy chủ, không dùng DOM hay React ở đó.

## Trước khi xong việc

1. `npm run format` và `npm run check`.
2. Sửa giao diện thì xem ở 375px và máy tính, cả sáng lẫn tối.
3. `npm run deploy` rồi thử lại trên web thật.
