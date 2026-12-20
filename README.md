# 🇰🇷 Korean Master – Ứng dụng luyện tiếng Hàn cho người Việt

Ứng dụng web học tiếng Hàn theo lộ trình 6 cấp độ, mỗi cấp 20 bài. Đủ nội dung cả 120 bài. Bài 1–15 mỗi cấp theo đúng chủ đề, ngữ pháp và thứ tự trong bảng cấu trúc của *Tiếng Hàn tổng hợp dành cho người Việt Nam* 1–6 (Korea Foundation); bài 16–19 mở rộng từ *서울대 한국어* và *세종한국어*, bài 20 ôn tập; câu ví dụ, hội thoại và bài tập tự biên soạn. Mỗi bài là một file trong `src/data/units/`, kiểm tra bằng `node scripts/check-units.mjs`.

## ✨ Tính năng chính
- **Lộ trình 6 cấp độ** (Sơ cấp 1–2, Trung cấp 3–4, Cao cấp 5–6), mỗi bài học gồm 4 tab:
  1. **Từ vựng (Vocabulary):** Hangul, nghĩa tiếng Việt, phiên âm + lưu ý biến âm, câu ví dụ, che nghĩa để tự kiểm tra, chế độ **thẻ lật**.
  2. **Ngữ pháp (Grammar):** Giải thích tiếng Việt dễ hiểu, công thức chia theo Patchim / nguyên âm `ㅏ/ㅗ`, lỗi thường gặp và ví dụ thực tế.
  3. **Hội thoại mẫu (Dialogue):** Hội thoại Nam – Nữ, nghe từng câu hoặc nghe toàn bộ hội thoại, bật/tắt dịch tiếng Việt.
  4. **Luyện tập (Practice – Nghe & Đọc):** Điền từ, nối cặp, đọc hiểu đoạn văn, nghe chọn đáp án, nghe sắp xếp câu – làm hết rồi nộp bài, sau đó xem đúng/sai và giải thích từng câu.
- **Giao diện sáng/tối:** theo cài đặt của máy cho tới khi người học tự chọn bằng nút trên thanh đầu trang.
- **Kiểm tra cuối cấp:** mỗi lần một đề 30 câu khác nhau, lấy từ cả 20 bài của cấp và đủ 5 dạng bài tập; đúng trên 80% (từ 25 câu) là đạt. Tải lại trang vẫn làm tiếp được.
- **Bộ sưu tập:** lưu từ vựng và câu bài tập vào các bộ tự đặt tên, ôn bằng danh sách, thẻ lật hoặc làm bài; đồng bộ cùng tài khoản.
- **Hệ thống âm thanh thời gian thực (Không lưu file `.mp3` tĩnh):**
  - Cloudflare Pages Function `/api/tts` dùng Google Translate TTS (một giọng nữ; câu của nhân vật nam được hạ tông), dự phòng bằng `window.speechSynthesis`.
  - Muốn có giọng nam/nữ thật (`ko-KR-InJoonNeural` / `ko-KR-SunHiNeural`): tạo tài nguyên Azure Speech (có gói miễn phí F0) rồi đặt hai secret `AZURE_SPEECH_KEY` và `AZURE_SPEECH_REGION` bằng `npx wrangler pages secret put <TÊN> --project-name=korean-master-app`.
  - Hỗ trợ chuyển tốc độ **1.0x** và **0.75x (nghe chậm)** kèm hiệu ứng sóng âm.
- **Dashboard, Streak 🔥 & Lưu trữ kép (LocalStorage + Cloudflare D1):**
  - Lưu tức thì 0ms tại `localStorage`, đồng bộ đám mây qua `/api/progress` bằng **Tên học viên + Mã PIN 4 số**.

## 🚀 Chạy ở máy cá nhân
```bash
npm install
npm run build
npx wrangler pages dev dist
```
