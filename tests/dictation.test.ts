import { expect, test } from 'vitest';
import { DICTATION_LEVELS, loadDictations, partsOf, sameByEar, spokenText } from '../src/data/dictation';
import { eraseLetter, letterOfKey, typeLetter } from '../src/lib/hangulInput';

const type = (letters: string) => [...letters].reduce(typeLetter, '');

test('letters join into syllables', () => {
  expect(type('ㅎㅏㄴㄱㅜㄱㅇㅓ')).toBe('한국어');
  expect(type('ㅇㅏㄴㅈㅇㅏㅇㅛ')).toBe('앉아요');
  expect(type('ㅇㅣㄹㄱㅓ')).toBe('일거');
  expect(type('ㄱㅏㅂㅅㅣ')).toBe('갑시');
  expect(type('ㅇㅗㅐㅇㅛ')).toBe('왜요');
  expect(type('ㅇㅣㅆㅇㅓ')).toBe('있어');
  expect(type('ㅇㅏㄸㅏ')).toBe('아따');
  expect([...'qnr'].map((k) => letterOfKey(k)).join('')).toBe('ㅂㅜㄱ');
  expect(letterOfKey('T')).toBe('ㅆ');
  expect(letterOfKey('Enter')).toBeUndefined();
});

test('erasing takes one letter at a time', () => {
  const steps = ['앉', '안', '아', 'ㅇ', ''];
  steps.slice(1).forEach((to, i) => expect(eraseLetter(steps[i])).toBe(to));
  expect(eraseLetter('와')).toBe('오');
});

test('spaces and punctuation do not count', () => {
  expect(sameByEar('한잔', '한 잔')).toBe(true);
  expect(sameByEar('한 잔. ', '한 잔')).toBe(true);
  expect(sameByEar('시끄러웠죠', '시끄러웠지요')).toBe(true);
  expect(sameByEar('한 장', '한 잔')).toBe(false);
  expect(sameByEar(undefined, '한 잔')).toBe(false);
});

test('every conversation can be completed', async () => {
  for (const { id } of DICTATION_LEVELS) {
    const list = await loadDictations(id);
    expect(list.length).toBeGreaterThanOrEqual(10);
    expect(new Set(list.map((d) => d.titleKo)).size).toBe(list.length);
    for (const d of list) {
      const gaps = partsOf(d.lines)
        .flat()
        .filter((p) => p.gap !== undefined);
      expect(gaps.length, d.title).toBeGreaterThanOrEqual(8);
      expect(gaps.map((g) => g.gap)).toEqual(gaps.map((_, i) => i));
      expect(d.speakers.A.gender).not.toBe(d.speakers.B.gender);
      // Digits and Latin letters could be written several ways
      for (const g of gaps) expect(g.text).toMatch(/^[가-힣 ]+$/);
      for (const l of d.lines) expect(spokenText(l.ko)).not.toMatch(/[[\]]/);
    }
  }
});
