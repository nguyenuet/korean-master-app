# 🇰🇷 Korean Master

Web học tiếng Hàn cho người Việt: 6 cấp độ, mỗi cấp 20 bài và một bài kiểm tra cuối cấp.
Bản đang chạy: https://korean-master-app.pages.dev

## Tính năng

- **Bài học** gồm 4 phần: Từ vựng (danh sách, che nghĩa, thẻ lật), Ngữ pháp, Hội thoại nam/nữ, Luyện tập (10 câu: điền từ, nối cặp, đọc hiểu, nghe chọn đáp án, nghe xếp câu). Chấm một lần khi nộp, đúng từ 80% (8/10 câu) là hoàn thành. Nộp rồi có thể làm lại riêng các câu sai (không tính điểm); mỗi lần làm lại, đáp án được xếp lại thứ tự. Đang làm mà sang tab khác hay tải lại trang thì câu đã chọn vẫn còn.
- **Bảng chữ Hangul:** chữ cái có âm thanh, cách ghép âm tiết, phụ âm cuối và bài luyện đọc.
- **Ôn từ:** từ của các bài đã nộp luyện tập tự vào lịch ôn. Nhớ thì lần sau cách xa hơn (1, 3, 7, 14, 30, 60, 120 ngày), quên thì lùi 2 bậc và mai ôn lại. Mỗi ngày đưa vào tối đa 20 từ mới, từ mới còn lại chờ sang các ngày sau. Từ đã thuộc được hỏi ngược từ tiếng Việt, có ô để gõ tiếng Hàn: gõ đúng thì thẻ mở ra, Enter là nhớ; gõ sai thì tính là chưa nhớ. Quẹt phải là nhớ, quẹt trái là chưa nhớ; có nút quay lại từ trước (hoàn tác cả lịch ôn).
- **Nghe chép:** chọn cấp (sơ, trung, cao), chọn chủ đề, nghe hội thoại rồi điền chỗ trống, chấm khi nộp, không tính dấu cách. Có bàn phím tiếng Hàn trên màn hình.
- **Từ vựng theo chủ đề:** cùng ba cấp và 12 chủ đề với phần nghe chép, mỗi bài 10 từ có danh sách, thẻ lật và luyện tập (chọn nghĩa, nghe, chọn từ, gõ tiếng Hàn). Nộp bài thì từ vào lịch ôn. Ô gõ có bàn phím tiếng Hàn trên màn hình (`KoreanInput`), bật một lần là nhớ.
- **Đóng vai hội thoại:** web đọc lời một người, người học nói lời người kia rồi mở tiếng Hàn ra so.
- **Kiểm tra cuối cấp:** mỗi lần một đề 30 câu, bài nào trong cấp cũng có câu hỏi. Đúng trên 80% là đạt. Làm dở thì lần sau làm tiếp.
- **Bộ sưu tập:** lưu từ và câu bài tập vào các bộ tự đặt tên để ôn riêng.
- **Tìm kiếm** (Ctrl K): tên bài, ngữ pháp, từ vựng của mọi bài và mọi chủ đề, gõ tiếng Việt không dấu hay tiếng Hàn đều được. Mục lục từ được dựng lúc build (`searchIndex` trong `vite.config.ts`) và chỉ tải khi mở ô tìm.
- **Chuỗi ngày học:** một ngày được tính khi đạt một bài luyện tập, nghe chép, bài từ vựng, bảng chữ hay đề thi (từ 80%), hoặc ôn xong một lượt từ. Xem theo từng năm, **giao diện sáng/tối**, tốc độ đọc 1.0x và 0.75x.
- **Đồng bộ** giữa các máy bằng ID và mật khẩu, hoặc tài khoản Google. Không có tài khoản thì mọi thứ vẫn lưu trên máy.
- **Cài đặt**: đổi mật khẩu, liên kết Google, đăng xuất (hỏi giữ hay xóa tiến độ trên máy; chỉ xóa khi đã gửi hết lên tài khoản), đăng xuất các máy khác, xóa tài khoản, màu giao diện, tải dữ liệu về.

## Chạy ở máy

Cần Node 20.19 trở lên (hoặc 22.12 trở lên).

```bash
npm install
npm run dev        # http://localhost:5173, tự cập nhật khi sửa code
```

Âm thanh và đồng bộ cần phần máy chủ, chạy thêm ở cửa sổ khác. Lần đầu tạo bảng cho cơ sở dữ liệu ở máy:

```bash
npx wrangler d1 execute korean-learning-db --local --file=./schema.sql
npm run dev:api
```

| Lệnh | Việc |
| --- | --- |
| `npm run check` | Kiểm tra kiểu dữ liệu, 120 file bài học và test. Chạy trước khi commit |
| `npm run format` | Định dạng code |
| `npm run check:units -- s1-u6` | Chỉ kiểm tra một bài học |
| `npm run deploy` | Kiểm tra, build rồi đưa lên Cloudflare Pages |
| `npm run db:init` | Tạo các bảng còn thiếu trên cơ sở dữ liệu thật (chạy lại không mất dữ liệu) |

## Cấu trúc

```
functions/api/        Máy chủ (Cloudflare Pages Functions)
  progress.ts           đồng bộ tiến độ và bộ sưu tập với D1
  auth.ts               tài khoản: tạo, đăng nhập (ID hoặc Google), đổi mật khẩu, đăng xuất, xóa
  tts.ts                đọc tiếng Hàn
functions/_lib/auth.ts  dùng chung cho máy chủ: mật khẩu, phiên đăng nhập, khóa của Google (không phải địa chỉ)
schema.sql            Các bảng của D1
scripts/              Kiểm tra file bài học; voices/ làm các bản đọc
tests/                Test cho phần logic
src/
  App.tsx               khung trang, chọn trang theo địa chỉ
  routes.ts             mọi địa chỉ trang: tạo và đọc
  types.ts              kiểu dữ liệu của bài học và tiến độ
  theme.ts              màu của 6 cấp độ
  index.css             màu sáng/tối, kiểu dùng chung (btn-primary, field, icon-btn, seg...)
  data/
    curriculum.ts         tên, chủ đề, ngữ pháp của 120 bài
    hangul.ts             bảng chữ và câu hỏi luyện đọc
    dictation/1.json      hội thoại nghe chép của một cấp, chỗ trống đặt trong [ ]
    topics.ts             ba cấp, 12 chủ đề của nghe chép và từ vựng
    words/1.json          từ vựng theo chủ đề của một cấp
    units/s1-u1.json      nội dung từng bài, chỉ tải khi mở bài
  pages/                mỗi trang một file
  components/
    layout/               thanh bên (máy tính), thanh dưới (điện thoại), thanh đầu, tìm kiếm
    account/              khung đăng nhập, ô mật khẩu, nút Google
    lesson/               Từ vựng, Thẻ lật, Ngữ pháp, Hội thoại, Đóng vai
    practice/             làm bài và chấm, dùng chung cho bài học, kiểm tra, bộ sưu tập
    collections/          nút lưu và bảng chọn bộ
    ui/                   các phần nhỏ dùng ở nhiều nơi
  lib/                  hàm thuần: chấm điểm, ngày tháng, xáo trộn
  services/             dữ liệu và trình duyệt: tiến độ, bộ sưu tập, ôn từ, đề thi, âm thanh, sáng/tối
  shared/               dùng chung cho cả web và máy chủ
```

`lib` không phụ thuộc React hay trình duyệt; `services` giữ dữ liệu; `pages` và `components` chỉ hiển thị.

### Đọc code từ đâu

1. `src/routes.ts` và `src/App.tsx`: có những trang nào, địa chỉ nào mở trang nào.
2. `src/types.ts`: hình dạng của bài học, bài tập, tiến độ.
3. Trang cần sửa trong `src/pages/`, rồi lần theo các phần nó dùng trong `components/`.
4. Dữ liệu được lưu, tải, đồng bộ thế nào thì xem `src/services/`; cách chấm điểm ở `src/lib/grading.ts`.

## Thêm bài mới

Xem [docs/NOI-DUNG.md](docs/NOI-DUNG.md): mẫu JSON của bài học, hội thoại nghe chép, bài từ vựng theo chủ đề, những mã không được đổi, và câu mẫu để nhờ AI soạn thêm.

## Muốn sửa gì thì vào đâu

| Việc | Chỗ sửa |
| --- | --- |
| Sửa nội dung một bài | `src/data/units/s{cấp}-u{bài}.json`, rồi `npm run check:units` |
| Đánh dấu từ, ngữ pháp được tô màu trong câu ví dụ | đặt trong [ ] ngay trong câu ví dụ (`example`, hoặc `ko` ở phần ngữ pháp) |
| Đổi tên, thứ tự bài | `src/data/curriculum.ts` |
| Đổi điểm đạt | `lessonPassed`, `examPassed` trong `src/lib/grading.ts` (kèm dòng chữ báo điểm ở `UnitPage.tsx`, `ExamPage.tsx`) |
| Thêm hội thoại nghe chép | thêm vào **cuối** `src/data/dictation/1.json` đến `3.json` (kết quả lưu theo số thứ tự) |
| Thêm bài từ vựng theo chủ đề | `src/data/words/1.json` đến `3.json`, đặt **sau** các bài cùng chủ đề |
| Thêm chủ đề | `src/data/topics.ts` và hình trong `src/components/topics/TopicIcon.tsx`; không đổi mã chủ đề đã có |
| Đổi lịch ôn từ, số từ mỗi lượt | `GAPS` trong `src/shared/reviews.ts`; `SESSION` (số từ mỗi lượt), `NEW_PER_DAY` (từ mới mỗi ngày), `FALL` (số bậc lùi khi quên) trong `src/services/reviews.ts` |
| Đổi số câu, tỉ lệ dạng bài của đề thi | `EXAM_SIZE`, `MIX` trong `src/services/exam.ts` (tổng của `MIX` phải bằng `EXAM_SIZE`) |
| Thêm một dạng bài tập | `types.ts` → `lib/grading.ts` (cách chấm) → `practice/Question.tsx` (cách hiện) → `KIND`, `preview` trong `pages/CollectionPage.tsx` → `scripts/check-units.mjs`. Muốn có trong đề thi thì thêm vào `MIX` |
| Đổi những gì tìm được | `SearchDialog.tsx` (cách xếp, số kết quả) và `searchIndex` trong `vite.config.ts` (dữ liệu đưa vào) |
| Thêm một trang | `routes.ts` → file mới trong `pages/` → `Page` trong `App.tsx` |
| Đổi màu chung, màu bản tối | các biến ở đầu `src/index.css` |
| Đổi màu một cấp độ | `src/theme.ts` |

## Nội dung bài học

Bài 1–15 mỗi cấp theo chủ đề, ngữ pháp và thứ tự trong bảng cấu trúc của *Tiếng Hàn tổng hợp dành cho người Việt Nam* 1–6; bài 16–19 mở rộng từ *세종한국어* và *서울대 한국어*; bài 20 ôn tập. **Câu ví dụ, hội thoại, bài tập tự biên soạn, không chép từ sách.**

Mỗi bài có ít nhất 15 từ, 3 điểm ngữ pháp, hội thoại 8 câu và đúng 10 câu bài tập (3 điền từ, 1 nối cặp, 2 đọc hiểu, 2 nghe chọn, 2 nghe xếp câu). Bài tập chỉ dùng từ và ngữ pháp đã học. Chữ Hán và âm Hán Việt phải tra kỹ: chữ đồng âm rất dễ nhầm (휴가 là 休暇, không phải 休假). Phiên âm giữ h của danh từ (백화점 = baekhwajeom), còn động từ -하다 ghi theo phát âm (-kada, -pada). Lời giải thích không nhắc "đáp án A", "câu 2" vì đáp án được xáo trộn.

Không đổi mã bài tập (`s1u3-e5`) và chữ Hàn của từ vựng nếu không cần: bộ sưu tập và lịch ôn của người học tìm lại từ và câu bằng chính các mã đó.

## Dữ liệu người học

- Lưu ngay trong `localStorage` (các khóa bắt đầu bằng `km_`). Có tài khoản thì gửi lên `/api/progress` sau 1,5 giây.
- Đồng bộ chạy khi mở app, 1,5 giây sau mỗi thay đổi, khi có mạng lại, khi quay lại tab để lâu hơn 20 giây, và ngay lúc rời trang nếu còn thay đổi chưa gửi.
- Hai máy ghi cùng lúc: mỗi lệnh ghi của máy chủ phải khớp với bản nó vừa đọc, không khớp thì đọc và gộp lại từ đầu (`mergeOnce` trong `functions/api/progress.ts`).
- Máy chủ **gộp** chứ không ghi đè: giữ điểm cao nhất, hợp các ngày học; với bộ sưu tập thì thay đổi sau cùng của từng mục thắng và bộ đã xóa thì không sống lại (`src/shared/collections.ts`).
- Lịch ôn từ lưu theo từng từ (`src/shared/reviews.ts`), câu trả lời sau cùng thắng khi gộp. Từ mới trả lời lần đầu thì ghi kèm ngày đó, nên số từ mới trong ngày đếm chung cho mọi máy.
- Máy chủ chỉ nhận kết quả có mã đúng dạng `RESULT_ID` (`src/shared/ids.ts`). Thêm loại bài mới có kết quả riêng thì sửa mẫu này, nếu không kết quả sẽ không lên máy chủ.
- **Đăng nhập** (ID và mật khẩu, hoặc Google) đổi lấy một mã phiên; máy lưu ở `km_session_v1` và gửi kèm mỗi lần đồng bộ. Mã dùng được một năm kể từ lần dùng sau cùng, máy chủ chỉ giữ bản băm (bảng `sessions`).
- Mật khẩu ít nhất 8 ký tự, băm bằng PBKDF2 và lưu ở cột `users.pin`. Cột này có tên cũ vì trước đây app dùng PIN 4 số: tài khoản cũ vẫn vào được bằng ID và PIN, rồi được nhắc đặt mật khẩu.
- Sai mật khẩu 5 lần liên tiếp thì tài khoản bị khóa 15 phút, mỗi lần khóa sau gấp đôi, tối đa một ngày (bảng `login_failures`).
- Máy đang đăng nhập đổi được mật khẩu mà không cần mật khẩu cũ, để người quên còn đường lấy lại; đổi xong các máy khác phải đăng nhập lại.
- Thêm bảng có dữ liệu của người học thì thêm tên vào `LEARNER_TABLES` (`functions/_lib/auth.ts`), nếu không xóa tài khoản sẽ còn sót.
- `/api/tts` và `/api/auth` từ chối yêu cầu đến từ trang web khác.
- Google trả về một mã đã ký; máy chủ kiểm chữ ký bằng khóa công khai của Google (`src/shared/googleToken.ts`). Tài khoản tạo bằng Google tên là `g:<mã Google>` (bảng `google_accounts`), không có ID hay mật khẩu.
- Liên kết Google trong Cài đặt thì từ đó Google và ID cùng dẫn vào một tài khoản. Mỗi tài khoản chỉ liên kết được một tài khoản Google.
- Thêm bảng mới vào `schema.sql` thì chạy `npm run db:init` **trước** khi deploy.
- Kết quả kiểm tra cuối cấp lưu cùng chỗ với bài học, mã `s1-exam`.

## Âm thanh

App phát các bản đọc làm sẵn bằng Supertonic 2 (10 giọng, giấy phép OpenRAIL-M: phải ghi rõ là giọng máy, xem Cài đặt), để ở project Cloudflare Pages riêng `korean-master-voice`. `src/shared/voices.ts` quyết định ai đọc câu nào và tên file; mỗi nhân vật giữ một giọng, mỗi bài một giọng cho từ vựng và ví dụ.

Thêm hay sửa chữ tiếng Hàn thì phải đọc lại phần đó (chưa đọc thì app tự dùng giọng dự phòng):

```
node scripts/voices/list.mjs <thư mục các mp3 đã có>      # lập danh sách câu còn thiếu
python scripts/voices/kaggle.py <thư mục nhận>            # đọc trên Kaggle CPU, khoảng 3 giây mỗi câu
python scripts/voices/kaggle.py <thư mục nhận> 0 0/1 recheck  # nghe lại câu bị nghi, đọc lại câu sai (giọng này hay nuốt chữ)
python scripts/voices/kaggle.py <thư mục nhận> 0 0/1 listen   # nghe lại các câu không bị nghi
node scripts/voices/collect.mjs <thư mục nhận> <thư mục các mp3 đã có>
npx wrangler pages deploy <thư mục các mp3 đã có> --project-name=korean-master-voice
```

Dự phòng, theo thứ tự: giọng Microsoft SunHi (nữ) và InJoon (nam) nếu mở bằng Edge, rồi `/api/tts` dùng Google Translate TTS (một giọng nữ), rồi giọng có sẵn của trình duyệt.

Muốn giọng dự phòng có nam và nữ: tạo Azure Speech (có gói miễn phí F0) rồi đặt hai secret, không cần sửa code:

```bash
npx wrangler pages secret put AZURE_SPEECH_KEY --project-name=korean-master-app
npx wrangler pages secret put AZURE_SPEECH_REGION --project-name=korean-master-app
```

## Đăng nhập Google

Cần mã ứng dụng (client ID) của Google, miễn phí:

1. Vào https://console.cloud.google.com, tạo một project.
2. **APIs & Services → OAuth consent screen**: chọn External, điền tên app và email, lưu. Mục Audience bấm **Publish app** để ai cũng đăng nhập được.
3. **APIs & Services → Credentials → Create credentials → OAuth client ID**, loại **Web application**. Ở **Authorized JavaScript origins** thêm `https://korean-master-app.pages.dev` và `http://localhost:8788`.
4. Chép client ID (đuôi `.apps.googleusercontent.com`) vào `GOOGLE_CLIENT_ID` trong `wrangler.toml`, rồi `npm run deploy`.

Mã này công khai nên để trong code được. Không có mã thì nút Google tự ẩn, chỉ còn ID và mật khẩu. Đổi sang tên miền khác thì thêm tên miền đó vào bước 3.

## Đưa lên web

Đăng nhập một lần bằng `npx wrangler login`, sau đó chỉ cần `npm run deploy`. Nếu báo lỗi xác thực dù đã đăng nhập, kiểm tra biến môi trường `CLOUDFLARE_API_TOKEN`: biến này được ưu tiên hơn lần đăng nhập, token cũ thì phải bỏ đi. Đẩy code lên GitHub **không** tự đưa lên web.
