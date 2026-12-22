/// <reference types="vite/client" />

/** Built from data/units and data/words by vite.config.ts */
declare module 'virtual:search-index' {
  type Pair = [ko: string, vi: string];
  const index: {
    /** Lesson id, its words, its grammar (pattern, meaning) */
    units: [id: string, vocab: Pair[], grammar: Pair[]][];
    /** Stage, topic, position inside the topic, title, words */
    sets: [stage: number, topic: string, n: number, title: string, words: Pair[]][];
  };
  export default index;
}
