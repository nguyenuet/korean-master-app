/**
 * Sentences in the data carry [brackets]: around the word or grammar an example is about,
 * and around the gaps of a dictation.
 */
export const plainText = (text: string) => text.replace(/[[\]]/g, '');

/** Pieces in order; every second one, starting from index 1, was in brackets */
export const splitMarks = (text: string) => text.split(/[[\]]/);
