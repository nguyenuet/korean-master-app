/**
 * Ids under which results are saved: a lesson (s1-u3), a level exam (s1-exam), a word set (t2-food-3)
 * and a dictation (dictation-2-14). The server keeps nothing else.
 */
export const RESULT_ID = /^(s[1-6]-(u([1-9]|1\d|20)|exam)|t[1-3]-[a-z]{1,20}-\d{1,2}|dictation-[1-3]-\d{1,3})$/;
