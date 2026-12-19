import type { Level, Unit, UnitContent, UnitOutline } from '../types';

/**
 * Lessons 1-15 of each level follow the official tables of "Tiếng Hàn tổng hợp dành cho người Việt Nam" 1-4
 * (Korea Foundation): same topics, same grammar, same order. Lessons 16-19 add points from "세종한국어" and
 * "서울대 한국어", lesson 20 is a review. Example sentences, dialogues and exercises are our own.
 */
const o = (
  level: number,
  number: number,
  emoji: string,
  title: string,
  titleKo: string,
  description: string,
): UnitOutline => ({ id: `s${level}-u${number}`, level, number, emoji, title, titleKo, description });

export const LEVELS: Level[] = [
  {
    id: 1,
    name: 'Sơ cấp 1',
    nameKo: '초급 1',
    description: 'Giới thiệu, sinh hoạt hằng ngày, mua sắm, gọi món.',
    units: [
      o(1, 1, '👋', 'Giới thiệu', '소개', 'N입니다, N입니까?, N은/는, N이/가 아닙니다.'),
      o(1, 2, '🏫', 'Trường học', '학교', '이것/그것/저것, 여기/거기/저기, N이/가, N에 있습니다/없습니다.'),
      o(1, 3, '☀️', 'Sinh hoạt hằng ngày', '일상생활', 'V/A-ㅂ니다/습니다, -ㅂ니까/습니까?, N을/를, N에서 (nơi diễn ra hành động).'),
      o(1, 4, '📅', 'Ngày và thứ', '날짜와 요일', 'Số Hán Hàn (년, 월, 일), N와/과, N에 (thời gian).'),
      o(1, 5, '🕐', 'Công việc trong ngày', '하루 일과', 'Số thuần Hàn và cách nói giờ, V/A-아요/어요, N이에요/예요, N에 가다/오다, 안 + V/A.'),
      o(1, 6, '🏖️', 'Cuối tuần', '주말', 'V/A-았/었어요, N하고, V-(으)ㅂ시다.'),
      o(1, 7, '🛍️', 'Mua sắm (1)', '물건 사기 (1)', 'N 주세요, đơn vị đếm (개, 병, 권, 명), Lược bỏ ㅡ (예쁘다, 바쁘다), N은/는 (đối chiếu), V-고 싶다.'),
      o(1, 8, '🍲', 'Thức ăn', '음식', 'V-겠- (ý định), V/A-지 않다, V-(으)세요.'),
      o(1, 9, '🏡', 'Nhà cửa', '집', 'N(으)로 (phương hướng), V-(으)ㄹ래요, N도.'),
      o(1, 10, '👨‍👩‍👧', 'Gia đình', '가족', 'N께서, từ kính ngữ (계시다, 드시다, 주무시다), V/A-(으)시-, Lược bỏ ㄹ (살다, 만들다).'),
      o(1, 11, '🌦️', 'Thời tiết', '날씨', 'V/A-고, N부터 N까지, V-(으)ㄹ 거예요, Bất quy tắc ㅂ.'),
      o(1, 12, '📞', 'Điện thoại (1)', '전화 (1)', 'N에게/한테/께, V/A-지만, V-(으)려고 하다.'),
      o(1, 13, '🎂', 'Sinh nhật', '생일', 'V/A-아/어서 (lý do), V-(으)ㄹ까요?, 못 + V.'),
      o(1, 14, '🎨', 'Sở thích', '취미', 'V-(으)ㄹ 수 있다/없다, V-기, V-는 것, Bất quy tắc ㄷ.'),
      o(1, 15, '🚇', 'Giao thông (1)', '교통 (1)', 'N에서 N까지, N(으)로 (phương tiện), V-(으)러 가다/오다.'),
      o(1, 16, '🗺️', 'Khu phố của tôi', '우리 동네', 'Danh từ vị trí (위, 아래, 앞, 뒤, 옆, 안, 밖), 이/그/저 N, N쯤.'),
      o(1, 17, '🍜', 'Ở quán ăn', '식당에서', 'Đơn vị đếm món ăn (인분, 그릇, 잔, 접시), N(이)랑, V-(으)시겠어요?.'),
      o(1, 18, '🌴', 'Kỳ nghỉ', '방학', 'N 동안, N 전에, N 후에, Trạng từ tần suất (항상, 자주, 가끔, 거의 안).'),
      o(1, 19, '📚', 'Học tiếng Hàn', '한국어 공부', '무슨, 어느, 몇 + N, N을/를 잘하다/못하다/좋아하다, 더, 제일.'),
      o(1, 20, '📝', 'Ôn tập Sơ cấp 1', '초급 1 복습', 'Ôn tiểu từ (은/는, 이/가, 을/를, 에, 에서, (으)로), Ôn thì (hiện tại, quá khứ, tương lai), Ôn bất quy tắc (ㅂ, ㄷ, ㅡ, ㄹ).'),
    ],
  },
  {
    id: 2,
    name: 'Sơ cấp 2',
    nameKo: '초급 2',
    description: 'Hẹn gặp, đi lại, mô tả, so sánh, kể kinh nghiệm.',
    units: [
      o(2, 1, '🤗', 'Gặp gỡ', '만남', 'N의 (của), V/A-(으)ㄹ 때, N 때, V-아/어 주다.'),
      o(2, 2, '⏰', 'Hẹn gặp', '약속', 'N만, V/A-(으)니까, V-지 말다, V-아/어도 되다.'),
      o(2, 3, '🛒', 'Mua sắm (2)', '물건 사기 (2)', 'N보다, A-(으)ㄴ N (định ngữ tính từ), V-는 N (định ngữ hiện tại).'),
      o(2, 4, '🏥', 'Bệnh viện', '병원', 'V-(으)ㄴ N (định ngữ quá khứ), N마다, V-아/어야 하다.'),
      o(2, 5, '✉️', 'Thư tín', '편지', 'V-지 못하다, V/A-(으)면, V-(으)ㄹ N (định ngữ tương lai).'),
      o(2, 6, '🚌', 'Giao thông (2)', '교통 (2)', 'V-아/어서 (trình tự), V/A-지요?, Số thứ tự (첫 번째, 두 번째).'),
      o(2, 7, '☎️', 'Điện thoại (2)', '전화 (2)', 'V-(으)려고, V-기 전에, V-(으)ㄹ게요.'),
      o(2, 8, '🎬', 'Phim ảnh', '영화', 'V/A-겠- (phỏng đoán), V/A-네요, V-아/어 보다.'),
      o(2, 9, '🏕️', 'Ngày nghỉ', '휴일', 'N(이)나 (lựa chọn), V/A-(으)면 좋겠다, V-기 위해서.'),
      o(2, 10, '💇', 'Ngoại hình', '외모', 'A-아/어지다, V/A-기 때문에, N 때문에, Bất quy tắc ㅎ.'),
      o(2, 11, '✈️', 'Du lịch', '여행', 'V/A-거나, V-고 있다, V-(으)ㄴ 적이 있다/없다.'),
      o(2, 12, '🏛️', 'Nơi công cộng', '공공장소', 'V-(으)면서, Tiểu từ 요 (저는요?, 학교에서요), V-(으)면 안 되다.'),
      o(2, 13, '🏙️', 'Đô thị', '도시', 'N(이)나 (nhấn mạnh số lượng), V/A-(으)ㄹ 것 같다, Bất quy tắc ㅅ.'),
      o(2, 14, '🗓️', 'Kế hoạch', '계획', 'V-(으)ㄴ 지, V-(으)ㄴ 후에, V-기로 하다.'),
      o(2, 15, '🇰🇷', 'Cuộc sống ở Hàn Quốc', '한국 생활', 'N에게서/한테서, V-는데, A-(으)ㄴ데, Bất quy tắc 르.'),
      o(2, 16, '🔑', 'Tìm nhà', '집 구하기', 'V-(으)면 되다, V-(으)ㄹ 필요가 있다/없다, V-(으)ㄴ 다음에.'),
      o(2, 17, '🏦', 'Ngân hàng và bưu điện', '은행과 우체국', 'V-아/어 버리다, N을/를 N(으)로 바꾸다, V-기(가) 편하다/힘들다.'),
      o(2, 18, '🎁', 'Quà tặng và lời mời', '선물과 초대', 'V-아/어 오다/가다 (사 오다, 가져가다), N 중에서 제일/가장, N(이)라서.'),
      o(2, 19, '🧑‍🍳', 'Việc làm thêm', '아르바이트', 'V-는 게 어때요?, V-(으)ㄹ지 모르겠다, V/A-(으)ㄹ 테니까.'),
      o(2, 20, '📝', 'Ôn tập Sơ cấp 2', '초급 2 복습', 'Ôn định ngữ (-는, -(으)ㄴ, -(으)ㄹ), Ôn cách nói lý do (-아/어서, -(으)니까, -기 때문에), Ôn mục đích và dự định (-(으)려고, -기 위해서, -기로 하다).'),
    ],
  },
  {
    id: 3,
    name: 'Trung cấp 3',
    nameKo: '중급 3',
    description: 'Nêu ý kiến, thuật lại lời người khác, khuyên nhủ.',
    units: [
      o(3, 1, '🎓', 'Đời sống sinh viên', '학교생활', 'N밖에, N(이)라고 하다, V-게 되다, V-(으)ㄹ 생각이다.'),
      o(3, 2, '🤝', 'Quan hệ xã hội', '대인 관계', 'V-는 길이다, V-(으)ㄴ 덕분에, N 덕분에, V-나요?, A-(으)ㄴ가요?.'),
      o(3, 3, '🥗', 'Sức khỏe', '건강', 'V-는 게 좋다, A-아/어 보이다, V-는 것 같다, V/A-(으)ㄴ 것 같다.'),
      o(3, 4, '👜', 'Mua sắm và đổi trả', '쇼핑', 'V-는 대신(에), N 대신(에), V/A-기는 하다, V-(으)ㄹ걸 그랬다.'),
      o(3, 5, '👩‍🍳', 'Nấu ăn', '요리', 'V-고 나서, N(으)로 (nguyên liệu, công cụ), V-다가, A-게.'),
      o(3, 6, '💳', 'Ngân hàng', '은행', 'V-기 쉽다/어렵다, V-는 동안(에), V-(으)려면.'),
      o(3, 7, '🌟', 'Tính cách', '성격', 'N처럼, V/A-군요, -구나, V-는 편이다, A-(으)ㄴ 편이다.'),
      o(3, 8, '🙈', 'Lỗi lầm và xin lỗi', '실수', 'V-는 바람에, V-는 중이다, V-도록 하다, V/A-(으)ㄴ/는 줄 알았다.'),
      o(3, 9, '📦', 'Chuyển nhà', '이사', 'V-(으)ㄹ 줄 알다/모르다, V-기 바라다, N에 비해서, 아무 N(이)나.'),
      o(3, 10, '🧳', 'Kể chuyện du lịch', '여행 이야기', 'Gián tiếp -다고 하다, Gián tiếp -냐고 하다, V-(으)ㄹ까 하다.'),
      o(3, 11, '💭', 'Nỗi lo và lời khuyên', '고민', 'Nói thân mật 반말 (-아/어, N(이)야), Gọi tên N아/야, V-다(가) 보면.'),
      o(3, 12, '💻', 'Internet', '인터넷', 'Danh từ hóa -(으)ㅁ, Gián tiếp -(으)라고 하다, Gián tiếp -자고 하다.'),
      o(3, 13, '🌈', 'Hy vọng và ước mơ', '희망', 'V-아/어 가다/오다, V-아/어야겠다, V/A-았/었으면 좋겠다.'),
      o(3, 14, '📺', 'Phim và phim truyền hình', '영화와 드라마', '아무리 V/A-아/어도, V/A-거든요, V/A-던데요.'),
      o(3, 15, '🙇', 'Phép lịch sự và quy tắc', '예절과 규칙', 'N대로, V-는 대로, V-지 않으면 안 되다, V-(으)려던 참이다.'),
      o(3, 16, '📰', 'Tin tức và văn viết', '소식과 글쓰기', 'Văn viết -(ㄴ/는)다, -다고 들었다, N에 대해(서).'),
      o(3, 17, '🎎', 'Văn hóa truyền thống', '전통문화', 'N만 하다, N(으)로 유명하다, N(이)라도.'),
      o(3, 18, '✏️', 'Thi cử và quyết tâm', '시험과 결심', 'V-(으)ㄹ 수밖에 없다, V-아/어야지요, V-았/었더니.'),
      o(3, 19, '🎉', 'Câu lạc bộ và gặp mặt', '동아리와 모임', 'V-는 김에, V/A-기는요, V/A-다면서요?.'),
      o(3, 20, '📝', 'Ôn tập Trung cấp 3', '중급 3 복습', 'Ôn câu gián tiếp (-다고, -냐고, -(으)라고, -자고), Ôn nguyên nhân (-는 바람에, -(으)ㄴ 덕분에, -거든요), Ôn điều kiện (-(으)려면, -다가 보면, -지 않으면 안 되다).'),
    ],
  },
  {
    id: 4,
    name: 'Trung cấp 4',
    nameKo: '중급 4',
    description: 'Công việc, xã hội, môi trường, lập luận và thuyết trình.',
    units: [
      o(4, 1, '👠', 'Mốt và xu hướng', '유행', 'V-나 보다, A-(으)ㄴ가 보다, V/A-다고요?, N에 따라(서).'),
      o(4, 2, '🧹', 'Việc nhà', '집안일', 'V/A-잖아요, V-자마자, Động từ sai khiến (이/히/리/기/우), V-게 하다.'),
      o(4, 3, '💗', 'Tình cảm, cảm xúc', '감정', 'V/A-았/었었-, V/A-던, V/A-았/었던, A-아/어하다.'),
      o(4, 4, '🔎', 'Thông tin đời sống', '생활 정보', 'Rút gọn gián tiếp -대요, -냬요, -(으)래요, -재요.'),
      o(4, 5, '💼', 'Xin việc', '취직', 'V/A-아/어야 (điều kiện), V-아/어 놓다, V-는지, A-(으)ㄴ지 알다/모르다, V-고자 하다.'),
      o(4, 6, '🔧', 'Hỏng hóc và sửa chữa', '고장', 'Động từ bị động (이/히/리/기), V-아/어지다 (bị động), V/A-았/었을 때.'),
      o(4, 7, '🏮', 'Lễ Tết', '명절', '얼마나 V-는지/A-(으)ㄴ지 (모르다), V-곤 하다, N에다가.'),
      o(4, 8, '🎮', 'Giải trí', '여가 생활', 'V/A-더라고(요), N(이)야말로, V-(으)ㄹ 만하다.'),
      o(4, 9, '🏢', 'Nơi làm việc', '직장', 'V/A-(으)ㄹ 뿐만 아니라, V-든지 V-든지, V/A-아/어 가지고.'),
      o(4, 10, '💰', 'Tiết kiệm', '절약', 'V/A-(으)ㄹ수록, V-는 모양이다, A-(으)ㄴ 모양이다, V-느라고.'),
      o(4, 11, '💍', 'Kết hôn', '결혼', 'V/A-다면, V/A-(으)ㄹ 텐데, V/A-(으)ㄹ까 봐(서).'),
      o(4, 12, '🚨', 'Sự cố và tai nạn', '사건과 사고', 'V-아/어 보니까, V-(으)ㄹ 뻔하다, V-아/어 있다, N(으)로 인해(서).'),
      o(4, 13, '🎒', 'Chế độ giáo dục', '교육 제도', 'V-도록, V-는 데다가, A-(으)ㄴ 데다가, V/A-(으)며.'),
      o(4, 14, '🌱', 'Đời sống và môi trường', '생활과 환경', 'V-는 반면(에), A-(으)ㄴ 반면(에), V/A-(으)ㄹ 정도(로/이다), N에 따르면, V-지 않을 수 없다.'),
      o(4, 15, '🐯', 'Truyện cổ tích', '옛날이야기', 'V-자 (vừa… thì), V-다(가) 보니까, V/A-(으)ㄴ/는 척하다.'),
      o(4, 16, '🤖', 'Khoa học và công nghệ', '과학 기술', 'V-(으)ㅁ으로써, N(으)로써, V/A-(으)ㄹ지도 모르다, V-는 이상.'),
      o(4, 17, '📜', 'Tục ngữ và quán dụng ngữ', '속담과 관용어', 'V-는 법이다, V/A-더라도, V/A-(으)ㄴ들.'),
      o(4, 18, '👵', 'Biến đổi xã hội', '사회 변화', 'V/A-(으)ㅁ에 따라, V-는 추세이다, V/A-(으)ㄹ 전망이다.'),
      o(4, 19, '🎙️', 'Thảo luận và thuyết trình', '토론과 발표', 'V/A-(으)ㅁ에도 불구하고, V/A-다는 점에서, V/A-다는 것이다.'),
      o(4, 20, '📝', 'Ôn tập Trung cấp 4', '중급 4 복습', 'Ôn nguyên nhân (-느라고, -(으)로 인해, -(으)ㄹ까 봐), Ôn đối lập, nhượng bộ (-는 반면에, -더라도, -(으)ㅁ에도 불구하고), Ôn suy đoán (-나 보다, -는 모양이다, -(으)ㄹ지도 모르다).'),
    ],
  },
];

const OUTLINES = new Map(LEVELS.flatMap((l) => l.units).map((u) => [u.id, u]));

/** Lesson bodies are separate chunks, downloaded only when a lesson is opened */
const bodies = import.meta.glob<UnitContent>('./units/*.json', { import: 'default' });

export const hasUnit = (id: string) => OUTLINES.has(id) && `./units/${id}.json` in bodies;

/** Deterministic shuffle, so the right option is not always in the author's favourite position */
function shuffledOptions<T extends { id: string; options: string[]; answer: number }>(ex: T): T {
  let h = 2166136261;
  for (const c of ex.id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const order = ex.options.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    const j = (h >>> 0) % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return { ...ex, options: order.map((i) => ex.options[i]), answer: order.indexOf(ex.answer) };
}

export async function loadUnit(id: string): Promise<Unit> {
  const body = await bodies[`./units/${id}.json`]();
  return {
    ...OUTLINES.get(id)!,
    ...body,
    exercises: body.exercises.map((ex) => ('options' in ex ? shuffledOptions(ex) : ex)),
  };
}
