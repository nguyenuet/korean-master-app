import type { Level, Unit, UnitOutline } from '../types';
import { unit1 } from './units/unit1';
import { unit2 } from './units/unit2';
import { unit3 } from './units/unit3';
import { unit4 } from './units/unit4';
import { unit5 } from './units/unit5';

/** Fully authored units; every level has exactly 20 lessons, the rest are outlines */
export const UNITS: Record<string, Unit> = Object.fromEntries(
  [unit1, unit2, unit3, unit4, unit5].map((u) => [u.id, u]),
);

const o = (
  level: number,
  number: number,
  emoji: string,
  title: string,
  titleKo: string,
  description: string,
): UnitOutline => ({ id: `s${level}-u${number}`, level, number, emoji, title, titleKo, description });

const fromUnit = (u: Unit): UnitOutline => ({
  id: u.id, level: u.level, number: u.number, emoji: u.emoji, title: u.title, titleKo: u.titleKo, description: u.description,
});

export const LEVELS: Level[] = [
  {
    id: 1,
    name: 'Sơ cấp 1',
    nameKo: '초급 1',
    description: 'Làm quen chữ Hangul, câu giao tiếp cơ bản, đuôi câu lịch sự 입니다 / 아요·어요.',
    color: 'from-sky-500 to-blue-600',
    units: [
      fromUnit(unit1),
      fromUnit(unit2),
      fromUnit(unit3),
      fromUnit(unit4),
      fromUnit(unit5),
      o(1, 6, '🕐', 'Thời gian & Lịch hẹn', '시간과 약속', 'Đọc giờ, thứ trong tuần, hẹn gặp: -(으)ㄹ까요?, -에 (thời gian).'),
      o(1, 7, '👨‍👩‍👧', 'Gia đình', '가족', 'Thành viên gia đình, kính ngữ -(으)시-, 께서.'),
      o(1, 8, '🌦️', 'Thời tiết & Mùa', '날씨와 계절', 'Bốn mùa, thời tiết, -고, -지만.'),
      o(1, 9, '📞', 'Gọi điện thoại', '전화', 'Số điện thoại, 여보세요, -(으)러 가다, -고 싶다.'),
      o(1, 10, '🎂', 'Sinh nhật', '생일', 'Ngày tháng, quá khứ -았/었어요, quà tặng.'),
      o(1, 11, '🎨', 'Sở thích', '취미', 'Sở thích, -는 것을 좋아하다, -(으)ㄹ 수 있다.'),
      o(1, 12, '🚇', 'Giao thông', '교통', 'Phương tiện, -(으)로, -에서 -까지.'),
      o(1, 13, '🍲', 'Món ăn & Mùi vị', '음식과 맛', 'Tên món ăn, 맵다/달다/짜다, bất quy tắc ㅂ.'),
      o(1, 14, '🏖️', 'Cuối tuần', '주말', 'Kể việc đã làm, -에서 (nơi diễn ra hành động), -하고.'),
      o(1, 15, '📅', 'Kế hoạch & Kỳ nghỉ', '계획과 방학', 'Tương lai -(으)ㄹ 거예요, -(으)ㄹ게요.'),
      o(1, 16, '👗', 'Quần áo & Màu sắc', '옷과 색깔', '입다/신다/쓰다, màu sắc, phủ định 안 và -지 않다.'),
      o(1, 17, '🤒', 'Cơ thể & Sức khỏe', '몸과 건강', 'Bộ phận cơ thể, 아프다, bất quy tắc 으, -(으)세요.'),
      o(1, 18, '🏡', 'Nhà cửa', '집', 'Phòng ốc, đồ nội thất, -(으)ㄴ (định ngữ tính từ).'),
      o(1, 19, '🗣️', 'Học tiếng Hàn', '한국어 공부', '-기 쉽다/어렵다, 못, lý do -아/어서.'),
      o(1, 20, '📝', 'Ôn tập Sơ cấp 1', '초급 1 복습', 'Ôn toàn bộ tiểu từ, đuôi câu và từ vựng Sơ cấp 1.'),
    ],
  },
  {
    id: 2,
    name: 'Sơ cấp 2',
    nameKo: '초급 2',
    description: 'Mở rộng giao tiếp đời sống: mô tả, so sánh, kinh nghiệm, kế hoạch.',
    color: 'from-emerald-500 to-teal-600',
    units: [
      o(2, 1, '🤗', 'Gặp gỡ & Làm quen', '만남', '-(으)ㄴ 지, -게 되다, giới thiệu người khác.'),
      o(2, 2, '🍜', 'Nhà hàng & Gọi món', '식당', '-아/어 주세요, -(으)ㄹ래요, mùi vị món ăn.'),
      o(2, 3, '🏥', 'Bệnh viện & Sức khỏe', '병원', 'Triệu chứng, -(으)ㄴ 것 같다, -지 마세요.'),
      o(2, 4, '✈️', 'Du lịch', '여행', '-아/어 봤어요 (kinh nghiệm), -(으)려고 하다.'),
      o(2, 5, '🏠', 'Thuê nhà', '집 구하기', '-는 (định ngữ động từ), so sánh 보다 더.'),
      o(2, 6, '👕', 'Quần áo & Ngoại hình', '옷과 외모', '-고 있다 (mặc), -아/어 보이다.'),
      o(2, 7, '🏦', 'Ngân hàng & Bưu điện', '은행과 우체국', '-(으)려면, -아/어야 하다.'),
      o(2, 8, '🎉', 'Lễ hội Hàn Quốc', '명절', 'Seollal, Chuseok, -(으)ㄹ 때.'),
      o(2, 9, '💬', 'Cảm xúc', '감정', '-아/어하다, -(으)ㄴ/는데요.'),
      o(2, 10, '🛒', 'Mua sắm & Đổi trả', '쇼핑과 교환', '-(으)니까, 아무 -(이)나, đổi và trả hàng.'),
      o(2, 11, '🚌', 'Hỏi đường & Đi lại', '길 찾기', '-다가, -(으)면 되다, chuyển tàu xe.'),
      o(2, 12, '🎬', 'Phim ảnh & Hẹn hò', '영화와 데이트', '-(으)ㄹ까 하다, -기로 하다.'),
      o(2, 13, '👩‍🍳', 'Nấu ăn', '요리', '-(으)ㄴ 다음에, -(으)면서, thứ tự nấu món.'),
      o(2, 14, '🏫', 'Đời sống sinh viên', '학교생활', '-아/어도 되다, -(으)면 안 되다.'),
      o(2, 15, '💼', 'Việc làm thêm', '아르바이트', '-(으)ㄴ 적이 있다, -(으)ㄹ 줄 알다.'),
      o(2, 16, '⚽', 'Thể thao', '운동', '-는 동안, -거나, tần suất.'),
      o(2, 17, '🎵', 'Âm nhạc & Giải trí', '음악과 취미', '반말 (nói thân mật) -아/어, -자.'),
      o(2, 18, '📱', 'Mạng & Điện thoại', '인터넷과 휴대폰', '-아/어지다, -기 때문에.'),
      o(2, 19, '🎁', 'Mời & Chúc mừng', '초대와 축하', '-아/어 드리다, -기 바라다, dự tiệc tân gia.'),
      o(2, 20, '📝', 'Ôn tập Sơ cấp 2', '초급 2 복습', 'Ôn toàn bộ ngữ pháp Sơ cấp 2, luyện đề TOPIK I.'),
    ],
  },
  {
    id: 3,
    name: 'Trung cấp 3',
    nameKo: '중급 3',
    description: 'Diễn đạt ý kiến, kể chuyện, văn viết -다 thể thông báo.',
    color: 'from-violet-500 to-purple-600',
    units: [
      o(3, 1, '🌟', 'Tính cách', '성격', '-(으)ㄴ/는 편이다, -아/어 보이다, mô tả con người.'),
      o(3, 2, '💼', 'Công việc & Phỏng vấn', '직장과 면접', '-기 위해서, -(으)ㄹ 자신이 있다.'),
      o(3, 3, '📰', 'Tin tức & Xã hội', '뉴스와 사회', 'Câu gián tiếp -다고 하다, -냐고 하다.'),
      o(3, 4, '🌱', 'Môi trường', '환경', '-(으)ㄹ수록, -아/어야겠다.'),
      o(3, 5, '🎬', 'Văn hóa đại chúng', '대중문화', '-던, -았/었던.'),
      o(3, 6, '🤝', 'Quan hệ con người', '인간관계', '-는 바람에, -(으)ㄹ 뻔하다.'),
      o(3, 7, '📱', 'Công nghệ', '과학 기술', '-(으)ㄴ/는 덕분에, -에 따라.'),
      o(3, 8, '🏙️', 'Đời sống đô thị', '도시 생활', '-(으)ㄴ/는 데다가, -기는 하지만.'),
      o(3, 9, '🧳', 'Kinh nghiệm du lịch', '여행 경험', '-더라고요, -(으)ㄹ 만하다.'),
      o(3, 10, '🥗', 'Thói quen & Sức khỏe', '생활 습관과 건강', '-는 대신에, -도록 하다.'),
      o(3, 11, '🛍️', 'Tiêu dùng', '소비 생활', '-(으)ㄹ 뿐만 아니라, -느라고.'),
      o(3, 12, '🏠', 'Sự cố trong nhà', '집안 문제', 'Bị động 이/히/리/기, sửa chữa đồ hỏng.'),
      o(3, 13, '👶', 'Tuổi thơ & Kỷ niệm', '어린 시절', '-곤 하다, sai khiến 이/히/리/기/우.'),
      o(3, 14, '🎎', 'Văn hóa truyền thống', '전통문화', '-(으)로 알려져 있다, -(으)며.'),
      o(3, 15, '📖', 'Sách & Truyện cổ', '책과 옛날이야기', 'Thể văn viết -(ㄴ/는)다, -았/었더니.'),
      o(3, 16, '🚨', 'Sự cố & Tai nạn', '사건과 사고', '-(으)ㄹ 뻔했다, -는 중에, thuật lại sự việc.'),
      o(3, 17, '🎤', 'Ước mơ & Tương lai', '꿈과 미래', '-았/었으면 좋겠다, -다면.'),
      o(3, 18, '🗳️', 'Ý kiến & Thảo luận', '의견과 토론', '-(으)ㄴ/는 반면에, -다고 생각하다.'),
      o(3, 19, '🌐', 'Giao lưu văn hóa', '문화 차이', '-(으)ㄴ/는 줄 알았다/몰랐다, -(으)ㄹ 텐데.'),
      o(3, 20, '📝', 'Ôn tập Trung cấp 3', '중급 3 복습', 'Ôn toàn bộ ngữ pháp Trung cấp 3, luyện đề TOPIK II.'),
    ],
  },
  {
    id: 4,
    name: 'Trung cấp 4',
    nameKo: '중급 4',
    description: 'Tiếng Hàn học thuật & TOPIK II: lập luận, tục ngữ, văn bản chuyên đề.',
    color: 'from-rose-500 to-pink-600',
    units: [
      o(4, 1, '🎓', 'Giáo dục', '교육', '-(으)ㅁ, -기 마련이다.'),
      o(4, 2, '💰', 'Kinh tế', '경제', '-(으)로 인해, đọc biểu đồ tăng giảm.'),
      o(4, 3, '🏛️', 'Lịch sử & Di sản', '역사와 문화유산', '-(으)ㄴ 채로, -에 의해.'),
      o(4, 4, '🧠', 'Tâm lý & Tinh thần', '심리', '-기 십상이다, -다 보면.'),
      o(4, 5, '📜', 'Tục ngữ & Thành ngữ', '속담과 관용어', 'Tục ngữ thông dụng trong TOPIK.'),
      o(4, 6, '🌏', 'Toàn cầu hóa', '세계화', '-(으)ㄴ/는 데 반해, -는 한.'),
      o(4, 7, '📺', 'Truyền thông & Quảng cáo', '언론과 광고', '-(으)ㄹ 법하다, -(ㄴ/는)다는 점에서.'),
      o(4, 8, '⚖️', 'Pháp luật & Đời sống', '법과 생활', '-(으)ㄹ 수밖에 없다, -(으)ㄴ/는 이상.'),
      o(4, 9, '🧬', 'Khoa học & Y học', '과학과 의학', '-(으)ㅁ으로써, -(으)로 밝혀지다.'),
      o(4, 10, '🤖', 'Trí tuệ nhân tạo', '인공지능', '-(으)ㄹ지도 모르다, -기는커녕.'),
      o(4, 11, '👵', 'Già hóa dân số', '고령화 사회', '-(으)ㅁ에 따라, -(으)ㄹ 전망이다.'),
      o(4, 12, '🏢', 'Văn hóa công sở', '직장 문화', 'Kính ngữ công sở, -(으)시지요, -고자.'),
      o(4, 13, '🖼️', 'Nghệ thuật', '예술', '-(으)ㄴ/는 듯하다, -(으)ㄹ 따름이다.'),
      o(4, 14, '📚', 'Văn học', '문학', '-(으)랴, -(으)ㄴ들, đọc thơ và truyện ngắn.'),
      o(4, 15, '🌪️', 'Khí hậu & Thiên tai', '기후와 재해', '-는 탓에, -(으)ㄹ 우려가 있다.'),
      o(4, 16, '🤲', 'Tình nguyện & Cộng đồng', '봉사와 나눔', '-(으)나마, -(으)ㅁ에도 불구하고.'),
      o(4, 17, '⚖️', 'Bình đẳng & Đa dạng', '평등과 다양성', '-든지 간에, -(으)ㄹ 게 아니라.'),
      o(4, 18, '🎙️', 'Thuyết trình', '발표', '-에 대해 말씀드리다, mở đầu và kết luận bài nói.'),
      o(4, 19, '✍️', 'Viết luận', '논술', 'Bài luận TOPIK II câu 54, -아/어야 할 것이다.'),
      o(4, 20, '📝', 'Ôn tập Trung cấp 4', '중급 4 복습', 'Ôn toàn bộ ngữ pháp Trung cấp 4, luyện đề TOPIK II.'),
    ],
  },
];

export const ALL_UNIT_OUTLINES = LEVELS.flatMap((l) => l.units);
