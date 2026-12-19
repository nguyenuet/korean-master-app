import type { Level, Unit, UnitContent, UnitOutline } from '../types';

/**
 * Lesson order and grammar follow "Tiếng Hàn tổng hợp dành cho người Việt Nam" (topics), completed with
 * grammar from "서울대 한국어" and "세종한국어". Example sentences, dialogues and exercises are our own.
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
    description: 'Làm quen chữ Hangul, câu giao tiếp cơ bản, đuôi câu lịch sự 입니다 / 아요·어요.',
    color: 'from-sky-500 to-blue-600',
    units: [
      o(1, 1, '👋', 'Chào hỏi & Giới thiệu bản thân', '인사와 자기소개', 'Học cách chào hỏi, giới thiệu tên, quốc tịch và nghề nghiệp bằng câu trang trọng với 입니다, trợ từ chủ đề 은/는 và phủ định 이/가 아닙니다.'),
      o(1, 2, '🎒', 'Trường học & Đồ vật', '학교와 물건', 'Gọi tên đồ vật trong lớp học, hỏi "Cái này là gì?", nói "có/không có" và cách nói "của tôi".'),
      o(1, 3, '☀️', 'Sinh hoạt hàng ngày', '일상생활', 'Nói về các hoạt động hằng ngày: thức dậy, ăn, uống, học, gặp bạn... Học đuôi câu hiện tại thân mật lịch sự 아요/어요/해요, tiểu từ tân ngữ 을/를 và tiểu từ thời gian 에.'),
      o(1, 4, '🗺️', 'Địa điểm & Phương hướng', '장소와 위치', 'Học tên các địa điểm quen thuộc, danh từ chỉ vị trí và cách hỏi – chỉ đường: "N에 있어요/없어요", "N에 가요/와요".'),
      o(1, 5, '🛍️', 'Mua sắm & Giá cả', '쇼핑과 가격', 'Hỏi giá, đọc số tiền bằng số Hán-Hàn (백, 천, 원), nhờ người bán đưa hàng với "주세요" và đếm đồ vật bằng số thuần Hàn + đơn vị đếm (개, 병, 명).'),
      o(1, 6, '🕐', 'Một ngày của tôi', '하루 일과', 'Nói giờ và phút (시, 분), N부터 N까지 (thời gian), 안 + V/A.'),
      o(1, 7, '📅', 'Ngày tháng & Thứ', '날짜와 요일', 'Ngày, tháng, thứ (년/월/일/요일), N와/과, N하고, V/A-ㅂ니다/습니다, -ㅂ니까/습니까.'),
      o(1, 8, '🏖️', 'Cuối tuần', '주말', 'V/A-았/었어요, N에서 (nơi diễn ra hành động), N도.'),
      o(1, 9, '🍲', 'Món ăn', '음식', 'V-고 싶다, V-(으)ㄹ까요? (rủ), V-(으)세요, V/A-지 않다.'),
      o(1, 10, '🌦️', 'Thời tiết & Mùa', '날씨와 계절', 'Bất quy tắc ㅂ, V/A-고, V/A-지만.'),
      o(1, 11, '🏡', 'Nhà cửa', '집', 'N(으)로 (hướng), V-(으)러 가다/오다, V-(으)ㄹ게요.'),
      o(1, 12, '👨‍👩‍👧', 'Gia đình', '가족', 'V/A-(으)시- (kính ngữ), N께서, N께, Từ kính ngữ riêng (계시다, 드시다, 주무시다, 연세, 성함).'),
      o(1, 13, '📞', 'Điện thoại', '전화', 'V/A-지요?, V-(으)ㄹ 거예요, N에게/한테.'),
      o(1, 14, '🎂', 'Sinh nhật', '생일', 'V-아/어 주다, 못 + V, V/A-아/어서 (lý do).'),
      o(1, 15, '🎨', 'Sở thích', '취미', 'V-는 것, V-(으)ㄹ 수 있다/없다, Bất quy tắc ㄷ.'),
      o(1, 16, '🚇', 'Giao thông', '교통', 'N에서 N까지 (걸리다), N(으)로 (phương tiện), V-아/어야 하다.'),
      o(1, 17, '🤒', 'Sức khỏe & Bệnh viện', '몸과 병원', 'V-지 마세요, Lược bỏ ㅡ (아프다, 바쁘다), V/A-(으)면.'),
      o(1, 18, '👗', 'Quần áo', '옷', 'A-(으)ㄴ N, V-고 있다 (đang; đang mặc), Lược bỏ ㄹ (길다, 만들다, 살다).'),
      o(1, 19, '🧳', 'Du lịch', '여행', 'V-아/어 보다, V-(으)려고 하다, V-(으)ㄴ 후에, V-(으)ㅂ시다.'),
      o(1, 20, '📝', 'Ôn tập Sơ cấp 1', '초급 1 복습', 'Ôn tiểu từ (은/는, 이/가, 을/를, 에, 에서, (으)로), Ôn thì (hiện tại, quá khứ, tương lai), Ôn bất quy tắc (ㅂ, ㄷ, ㅡ, ㄹ).'),
    ],
  },
  {
    id: 2,
    name: 'Sơ cấp 2',
    nameKo: '초급 2',
    description: 'Mở rộng giao tiếp đời sống: mô tả, so sánh, kinh nghiệm, kế hoạch.',
    color: 'from-emerald-500 to-teal-600',
    units: [
      o(2, 1, '🤗', 'Gặp gỡ', '만남', 'V-(으)ㄴ 지, V-아/어서 (trình tự), V/A-겠- (ý định, phỏng đoán).'),
      o(2, 2, '⏰', 'Cuộc hẹn', '약속', 'V-기로 하다, V-(으)ㄹ래요?, V/A-(으)니까.'),
      o(2, 3, '🛒', 'Mua sắm', '물건 사기', 'N보다, V-는 게 어때요?, V/A-(으)ㄴ/는/(으)ㄹ 것 같다.'),
      o(2, 4, '🏥', 'Bệnh viện', '병원', 'V-지 말고, N 말고, V/A-기 때문에, N 때문에, A-아/어 보이다.'),
      o(2, 5, '✉️', 'Thư & Bưu kiện', '편지와 소포', 'V-는 N, V-(으)ㄴ N (định ngữ), V-(으)면 되다, N(이)라서.'),
      o(2, 6, '🚌', 'Tìm đường', '길 찾기', 'V-는지/A-(으)ㄴ지 알다/모르다, V-(으)ㄹ N, V-는데/A-(으)ㄴ데 (bối cảnh).'),
      o(2, 7, '☎️', 'Nói chuyện điện thoại', '전화 대화', 'V-는데요/A-(으)ㄴ데요, V/A-네요, V-아/어 놓다.'),
      o(2, 8, '🎬', 'Phim ảnh', '영화', 'V-(으)ㄴ 적이 있다/없다, V-(으)면서, A-아/어하다.'),
      o(2, 9, '🏕️', 'Ngày nghỉ', '휴일', 'V-거나, N(이)나, V-(으)ㄹ까 하다, V-기 전에.'),
      o(2, 10, '💇', 'Ngoại hình', '외모', 'Bất quy tắc ㅎ, A-게, V-아/어 있다.'),
      o(2, 11, '✈️', 'Đi du lịch', '여행', 'V/A-(으)ㄹ 때, V/A-(으)ㄹ 테니까, V/A-잖아요.'),
      o(2, 12, '🏛️', 'Nơi công cộng', '공공장소', 'V-아/어도 되다, V-(으)면 안 되다, N마다.'),
      o(2, 13, '🏙️', 'Thành phố', '도시', 'A-아/어지다, N 중에서 제일/가장, Bất quy tắc ㅅ.'),
      o(2, 14, '🗓️', 'Kế hoạch', '계획', 'V/A-았/었으면 좋겠다, V-기 위해서, N을/를 위해서, V-(으)ㄹ지 모르겠다.'),
      o(2, 15, '🇰🇷', 'Cuộc sống ở Hàn Quốc', '한국 생활', 'Nói thân mật 반말 (-아/어, N(이)야), V-자, V-지 말자, V-(으)ㄹ 뻔하다.'),
      o(2, 16, '🍜', 'Nhà hàng', '식당', 'Bất quy tắc 르, V-(으)시겠어요?, N에다가.'),
      o(2, 17, '🏠', 'Tìm nhà', '집 구하기', 'V-아/어다 주다, V-(으)ㄹ 필요가 있다/없다, V-(으)ㄴ 다음에.'),
      o(2, 18, '🏦', 'Ngân hàng & Bưu điện', '은행과 우체국', 'V-아/어 버리다, N(으)로 바꾸다, V-기(가) 편하다/힘들다.'),
      o(2, 19, '🎉', 'Lễ Tết', '명절', 'V-(으)려고 (mục đích), V-아/어 오다/가다 (사 오다, 가져가다), N(이)랑.'),
      o(2, 20, '📝', 'Ôn tập Sơ cấp 2', '초급 2 복습', 'Ôn định ngữ (-는, -(으)ㄴ, -(으)ㄹ), Ôn cách nói lý do (-아/어서, -(으)니까, -기 때문에), Ôn cách nói ý định (-(으)려고 하다, -기로 하다, -(으)ㄹ까 하다).'),
    ],
  },
  {
    id: 3,
    name: 'Trung cấp 3',
    nameKo: '중급 3',
    description: 'Diễn đạt ý kiến, kể chuyện, văn viết -다 thể thông báo.',
    color: 'from-violet-500 to-purple-600',
    units: [
      o(3, 1, '🏫', 'Đời sống sinh viên', '학교생활', 'N밖에, N(이)라고 하다, V-게 되다, V-(으)ㄹ 생각이다.'),
      o(3, 2, '🤝', 'Quan hệ xã hội', '대인 관계', 'V-는 길이다, V-(으)ㄴ 덕분에, N 덕분에, V-나요?, A-(으)ㄴ가요?.'),
      o(3, 3, '🥗', 'Sức khỏe', '건강', 'V-는 게 좋다, V/A-(으)면 V/A-(으)ㄹ수록, V-아/어야지요.'),
      o(3, 4, '🛍️', 'Mua sắm & Đổi trả', '쇼핑', 'V-는 대신(에), N 대신(에), V/A-기는 하다, V-(으)ㄹ걸 그랬다.'),
      o(3, 5, '👩‍🍳', 'Nấu ăn', '요리', 'V-고 나서, V-다가, N(으)로 (nguyên liệu, công cụ).'),
      o(3, 6, '💳', 'Ngân hàng', '은행', 'V-기 쉽다/어렵다, V-는 동안(에), V-(으)려면.'),
      o(3, 7, '🌟', 'Tính cách', '성격', 'N처럼, V/A-군요, -구나, V-는 편이다, A-(으)ㄴ 편이다.'),
      o(3, 8, '🙈', 'Lỗi lầm & Xin lỗi', '실수', 'V-는 바람에, V-는 중이다, V-도록 하다, V/A-(으)ㄴ/는 줄 알았다.'),
      o(3, 9, '📦', 'Chuyển nhà', '이사', 'V-(으)ㄹ 줄 알다/모르다, V-기 바라다, N에 비해서, 아무 N(이)나.'),
      o(3, 10, '🗺️', 'Kể chuyện du lịch', '여행 이야기', 'Gián tiếp -다고 하다, Gián tiếp -냐고 하다, V-(으)ㄹ 만하다.'),
      o(3, 11, '💭', 'Nỗi lo & Lời khuyên', '고민', 'V/A-아/어야 (điều kiện), V-다(가) 보면, V/A-(으)ㄹ까 봐(서).'),
      o(3, 12, '💻', 'Internet', '인터넷', 'Danh từ hóa -(으)ㅁ, Gián tiếp -(으)라고 하다, Gián tiếp -자고 하다.'),
      o(3, 13, '🌈', 'Hy vọng & Ước mơ', '희망', 'V-아/어 가다/오다, V-아/어야겠다, V/A-다면.'),
      o(3, 14, '📺', 'Phim & Phim truyền hình', '영화와 드라마', '아무리 V/A-아/어도, V/A-거든요, V/A-던데요.'),
      o(3, 15, '🙇', 'Phép lịch sự & Quy tắc', '예절과 규칙', 'N대로, V-는 대로, V-지 않으면 안 되다, V-(으)려던 참이다.'),
      o(3, 16, '👶', 'Kỷ niệm', '추억', 'V/A-던, -았/었던, V-곤 하다, V-았/었더니.'),
      o(3, 17, '🔧', 'Sự cố & Sửa chữa', '고장과 수리', 'Bị động (이/히/리/기, -아/어지다), V-자마자, V-(으)ㄹ 수밖에 없다.'),
      o(3, 18, '🎎', 'Văn hóa truyền thống', '전통문화', 'Sai khiến (이/히/리/기/우, -게 하다), N만 하다, N(으)로 유명하다.'),
      o(3, 19, '📰', 'Tin tức & Văn viết', '소식과 글쓰기', 'Văn viết -(ㄴ/는)다, Rút gọn gián tiếp -대요/-냬요/-래요/-재요, -다고 들었다.'),
      o(3, 20, '📝', 'Ôn tập Trung cấp 3', '중급 3 복습', 'Ôn câu gián tiếp (-다고, -냐고, -(으)라고, -자고), Ôn nguyên nhân (-는 바람에, -(으)ㄴ 덕분에, -(으)ㄹ까 봐), Ôn hồi tưởng (-던, -았/었더니, -던데요).'),
    ],
  },
  {
    id: 4,
    name: 'Trung cấp 4',
    nameKo: '중급 4',
    description: 'Tiếng Hàn học thuật & TOPIK II: lập luận, tục ngữ, văn bản chuyên đề.',
    color: 'from-rose-500 to-pink-600',
    units: [
      o(4, 1, '👠', 'Thời trang', '패션', 'V/A-다 보니(까), V-는 데다가, A-(으)ㄴ 데다가, N에 따라(서).'),
      o(4, 2, '🧹', 'Việc nhà', '집안일', 'V-느라고, V/A-(으)ㄴ/는 척하다, 여간 A-(으)ㄴ/V-는 것이 아니다.'),
      o(4, 3, '💼', 'Xin việc & Phỏng vấn', '취업과 면접', 'N(으)로서, V/A-(으)ㄹ 뿐만 아니라, V-고자 하다.'),
      o(4, 4, '🏮', 'Lễ Tết & Phong tục', '명절과 풍습', 'N을/를 비롯해서, V-는 반면(에), A-(으)ㄴ 반면(에), N(이)야말로.'),
      o(4, 5, '💍', 'Kết hôn', '결혼', 'V/A-다면서요?, V-는 셈이다, A-(으)ㄴ 셈이다, V/A-기는요.'),
      o(4, 6, '🎓', 'Chế độ giáo dục', '교육 제도', 'V-도록 (mục đích, mức độ), V/A-기 마련이다, N에 달려 있다.'),
      o(4, 7, '🏢', 'Đời sống công sở', '직장 생활', 'V/A-더라고요, V/A-(으)ㄹ 텐데, V-는 김에.'),
      o(4, 8, '🚨', 'Sự cố & Tai nạn', '사건과 사고', 'V-(으)ㄴ 채(로), N(으)로 인해(서), V-는 탓에, N 탓에.'),
      o(4, 9, '🌱', 'Môi trường', '환경', 'V-지 않을 수 없다, N에 의해(서), V-(으)ㄹ 게 아니라.'),
      o(4, 10, '💰', 'Kinh tế & Tiêu dùng', '경제와 소비', 'N에 불과하다, V-는 만큼, N만큼, V/A-(으)나.'),
      o(4, 11, '🤖', 'Khoa học & Công nghệ', '과학 기술', 'V-(으)ㅁ으로써, N(으)로써, V/A-(으)ㄹ지도 모르다, V-는 이상.'),
      o(4, 12, '📢', 'Truyền thông & Quảng cáo', '대중 매체와 광고', 'V/A-(으)ㄴ/는 듯하다, V/A-기만 하다, V/A-다는 점에서.'),
      o(4, 13, '🖼️', 'Nghệ thuật & Văn học', '예술과 문학', 'V/A-(으)ㄹ 듯(이), -는 듯(이), A-기 그지없다, N조차, N마저.'),
      o(4, 14, '🏯', 'Lịch sử & Di sản', '역사와 문화유산', 'V/A-(으)며, V-고도, N(으)로/-다고 알려져 있다.'),
      o(4, 15, '🩺', 'Y học & Lối sống', '의학과 생활 습관', 'V/A-(으)ㄹ 정도로, V-는 한, V-다가는.'),
      o(4, 16, '🧠', 'Tâm lý & Căng thẳng', '심리와 스트레스', 'V-(으)려다가, V-기 십상이다, V/A-(으)ㄹ 따름이다.'),
      o(4, 17, '📜', 'Tục ngữ & Quán dụng ngữ', '속담과 관용어', 'V-는 법이다, V/A-더라도, V/A-(으)ㄴ들.'),
      o(4, 18, '👵', 'Biến đổi xã hội', '사회 변화', 'V/A-(으)ㅁ에 따라, V-는 추세이다, V/A-(으)ㄹ 전망이다.'),
      o(4, 19, '🎙️', 'Thảo luận & Thuyết trình', '토론과 발표', 'V/A-(으)ㅁ에도 불구하고, V-든지, N(이)든지, V/A-다는 것이다.'),
      o(4, 20, '📝', 'Ôn tập Trung cấp 4', '중급 4 복습', 'Ôn nguyên nhân (-느라고, -는 탓에, -(으)로 인해), Ôn đối lập, nhượng bộ (-는 반면에, -더라도, -(으)ㅁ에도 불구하고), Ôn suy đoán (-(으)ㄴ/는 듯하다, -(으)ㄹ지도 모르다, -(으)ㄹ 텐데).'),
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
