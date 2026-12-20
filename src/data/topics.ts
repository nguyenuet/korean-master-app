/** Dictation and vocabulary are sorted the same way: three stages, then topics */

/** `theme` is the level whose colours are used */
export const STAGES = [
  { id: 1, name: 'Sơ cấp', theme: 1 },
  { id: 2, name: 'Trung cấp', theme: 3 },
  { id: 3, name: 'Cao cấp', theme: 5 },
];
export const stageOf = (id: number) => STAGES[id - 1];

/** The ids are part of addresses and of saved progress: never change them */
export const TOPIC_GROUPS = [
  {
    title: 'Đời sống',
    topics: [
      { id: 'travel', name: 'Du lịch & Giao thông' },
      { id: 'food', name: 'Ăn uống' },
      { id: 'shopping', name: 'Mua sắm & Dịch vụ' },
      { id: 'health', name: 'Sức khỏe' },
      { id: 'home', name: 'Gia đình & Nhà ở' },
      { id: 'people', name: 'Cảm xúc & Quan hệ' },
      { id: 'leisure', name: 'Sở thích & Văn hóa' },
      { id: 'nature', name: 'Thời tiết & Thiên nhiên' },
    ],
  },
  {
    title: 'Công việc & Xã hội',
    topics: [
      { id: 'work', name: 'Công việc' },
      { id: 'study', name: 'Học tập' },
      { id: 'tech', name: 'Công nghệ' },
      { id: 'society', name: 'Tiền bạc & Xã hội' },
    ],
  },
];

const NAMES = new Map(TOPIC_GROUPS.flatMap((g) => g.topics.map((t) => [t.id, t.name] as const)));
export const topicName = (id: string) => NAMES.get(id) ?? '';
export const isTopic = (id: string) => NAMES.has(id);
