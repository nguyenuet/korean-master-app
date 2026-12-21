# Thêm và sửa nội dung

Toàn bộ nội dung học nằm trong file JSON ở `src/data`. Thêm hay sửa nội dung chỉ cần sửa JSON, không cần đụng code. Sửa xong luôn chạy:

```bash
npm run check      # bắt lỗi cấu trúc, thiếu ngoặc [ ], thiếu số câu...
npm run dev        # mở http://localhost:5173 xem thử
npm run deploy     # đưa lên web
```

`npm run check` báo lỗi bằng tiếng Anh, kèm tên bài và số dòng hoặc mã câu, ví dụ `s2-u4: s2u4-e3: need 3-4 options`.

## Ba loại nội dung

| Loại | File | Thêm được không |
| --- | --- | --- |
| Bài học theo cấp (6 cấp × 20 bài) | `src/data/units/s{cấp}-u{bài}.json`, tên bài ở `src/data/curriculum.ts` | Không thêm bài, mỗi cấp đúng 20 bài. Chỉ sửa hoặc thêm từ, câu, ví dụ vào bài có sẵn |
| Nghe chép (3 cấp) | `src/data/dictation/{1,2,3}.json` | Thêm bao nhiêu cũng được, **chỉ thêm vào cuối file** |
| Từ vựng theo chủ đề (3 cấp) | `src/data/words/{1,2,3}.json` | Thêm bao nhiêu cũng được, đặt **ngay sau** các bài cùng chủ đề |

Cấp của nghe chép và từ vựng: 1 = sơ cấp, 2 = trung cấp, 3 = cao cấp. Chủ đề dùng một trong 12 mã ở `src/data/topics.ts`: `travel food shopping health home people leisure nature work study tech society`.

## Những thứ không được đổi

Tiến độ, lịch ôn và bộ sưu tập của người học tìm lại nội dung bằng các mã dưới đây. Đổi mã thì dữ liệu cũ của người học mất chỗ bám.

- Mã câu bài tập (`s1u3-e5`) và chữ Hàn (`ko`) của từ vựng. Sửa nghĩa, ví dụ, giải thích thì thoải mái.
- **Thứ tự** hội thoại trong `dictation/*.json`: kết quả lưu theo số thứ tự, nên không xóa, không chèn vào giữa.
- **Thứ tự** các bài cùng chủ đề trong `words/*.json`: mã bài là `t{cấp}-{chủ đề}-{thứ tự trong chủ đề}`, ví dụ `t2-food-3`.
- Mã chủ đề trong `topics.ts`.

Muốn bỏ một hội thoại thì sửa thành nội dung khác ở đúng vị trí đó, đừng xóa.

## Tô màu trong câu ví dụ

Đặt từ hoặc ngữ pháp đang dạy trong `[ ]`, web sẽ tô màu đoạn đó và bỏ ngoặc khi đọc. Từ đã chia đuôi thì tô cả dạng đã chia.

```json
"example": "날씨가 너무 [더워요].", "exampleVi": "Trời nóng quá."
```

Bắt buộc ở: `example` của từ vựng, `examples[].ko` của ngữ pháp, `example` trong từ vựng theo chủ đề. Mỗi câu một cặp ngoặc.

## Nghe chép: mẫu một hội thoại

Thêm vào cuối mảng trong `src/data/dictation/1.json` (hoặc `2`, `3`):

```json
{
  "title": "Ở quán cà phê",
  "titleKo": "커피숍에서",
  "topic": "food",
  "speakers": {
    "A": { "name": "Nhân viên", "nameKo": "직원", "gender": "female" },
    "B": { "name": "Minsu", "nameKo": "민수", "gender": "male" }
  },
  "lines": [
    { "speaker": "A", "ko": "어서 오세요. 뭐 [드릴까요]?", "vi": "Xin mời vào. Anh dùng gì ạ?" },
    { "speaker": "B", "ko": "아이스커피 [한 잔] 주세요.", "vi": "Cho tôi một ly cà phê đá." }
  ]
}
```

- Chỗ trống người học phải điền đặt trong `[ ]`, cả hội thoại có **ít nhất 8 chỗ trống**.
- Chỗ trống chỉ có chữ Hàn và dấu cách, không chứa số hay chữ La-tinh (viết `구천오백`, không viết `9500`). Người học gõ số vẫn được chấm đúng.
- Hai người nói khác giới (`male` / `female`) để nghe phân biệt được.
- `titleKo` không trùng với hội thoại khác trong cùng cấp.
- Mỗi câu `ko` dưới 200 ký tự.

## Từ vựng theo chủ đề: mẫu một bài

Đặt ngay sau bài cuối cùng cùng `topic` trong `src/data/words/1.json` (hoặc `2`, `3`):

```json
{
  "topic": "travel",
  "title": "Ở sân bay",
  "words": [
    { "ko": "공항", "vi": "sân bay", "example": "[공항]에 택시로 가요.", "exampleVi": "Tôi đi taxi ra sân bay." },
    { "ko": "도착하다", "vi": "đến nơi", "example": "세 시에 [도착해요].", "exampleVi": "Tôi đến nơi lúc 3 giờ." }
  ]
}
```

- Đúng **10 từ** mỗi bài.
- `ko` chỉ có chữ Hàn và dấu cách. `vi`, `exampleVi` không có chữ Hàn.
- Trong một chủ đề của một cấp, không có hai từ trùng chữ Hàn hoặc trùng nghĩa (để câu hỏi trắc nghiệm không có hai đáp án đúng).

## Bài học theo cấp: cấu trúc một file

`src/data/units/s1-u1.json` gồm 4 phần. Mở một file có sẵn ra làm mẫu là nhanh nhất.

```json
{
  "vocab": [
    { "ko": "이름", "vi": "tên", "roman": "ireum", "note": "Đọc nối âm: 이름은 → [이르믄].",
      "example": "제 [이름]은 민수입니다.", "exampleVi": "Tên tôi là Minsu." }
  ],
  "grammar": [
    { "pattern": "N입니다", "meaning": "Là N.", "explanation": "…",
      "rules": [{ "condition": "Danh từ", "form": "N + 입니다", "sample": "학생 → 학생입니다" }],
      "mistakes": ["❌ 학생 입니다 → ✅ 학생입니다", "…"],
      "examples": [{ "ko": "저는 란[입니다].", "vi": "Tôi là Lan." }] }
  ],
  "dialogue": {
    "title": "Lần đầu gặp mặt", "context": "…",
    "speakers": { "A": { "name": "Lan", "nameKo": "란", "gender": "female" }, "B": { "name": "Minsu", "nameKo": "민수", "gender": "male" } },
    "lines": [{ "speaker": "A", "ko": "안녕하세요.", "vi": "Xin chào." }]
  },
  "exercises": [ "…10 câu, xem bên dưới…" ]
}
```

Yêu cầu: ít nhất 15 từ, mỗi điểm ngữ pháp có `rules`, ít nhất 2 `mistakes` và 3 `examples`. `vi` và `roman` của từ vựng không có chữ Hàn.

**Bài tập** đúng 10 câu: 3 `fill`, 1 `match`, 2 `reading`, 2 `listen-choice`, 2 `listen-order`. Mã câu là `s{cấp}u{bài}-e{số}`.

| Dạng | Trường cần có |
| --- | --- |
| `fill` | `sentence` có đúng một `___`, `sentenceVi`, `options` (3–4), `answer` (vị trí đáp án, tính từ 0) |
| `match` | `pairs`: đúng 5 cặp `{ "ko", "vi" }`, không trùng |
| `reading` | `passage`, `passageVi`, `question`, `options`, `answer` |
| `listen-choice` | `audio` (câu web đọc), `voice` (`male`/`female`), `options`, `answer` |
| `listen-order` | `audio`, `voice`, `words` (3–8 mảnh, ghép bằng dấu cách phải đúng bằng `audio`), `translation` |

Câu nào cũng có `prompt` và `explanation`. Đáp án bị xáo trộn khi hiện, nên lời giải thích không viết "đáp án A", "câu 2".

Kiểm tra riêng một bài: `npm run check:units -- s1-u6`.

## Nhờ AI soạn thêm

Cách nhanh nhất là đưa cho AI (Claude Code trong thư mục này) một yêu cầu như:

> Thêm 5 hội thoại nghe chép trung cấp chủ đề `health` vào cuối `src/data/dictation/2.json`, theo `docs/NOI-DUNG.md`. Tự viết, không chép giáo trình. Chạy `npm run check` rồi soát lại tiếng Hàn.

AI đọc file này là biết mẫu và luật. Nội dung do AI viết nên nhờ người giỏi tiếng Hàn đọc lại, nhất là cấp cao.

## Muốn thêm hơn thế

Những việc dưới đây phải sửa code, xem bảng "Muốn sửa gì thì vào đâu" trong `README.md`:

- thêm chủ đề mới (cần thêm hình vào `TopicIcon.tsx`),
- thêm dạng bài tập mới,
- thêm cấp độ hay đổi số bài mỗi cấp.
