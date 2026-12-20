import { expect, test } from 'vitest';
import { cleanCollections, mergeCollections, type Collection } from '../src/shared/collections';

const make = (patch: Partial<Collection> = {}): Collection => ({ id: 'aaaaaa', name: 'A', createdAt: 1, changedAt: 1, items: {}, ...patch });

test('the latest change of an item wins, whichever copy comes first', () => {
  const added = [make({ items: { 'e:s1u1-e1': 10 } })];
  const removed = [make({ items: { 'e:s1u1-e1': -20 } })];
  expect(mergeCollections(added, removed)[0].items).toEqual({ 'e:s1u1-e1': -20 });
  expect(mergeCollections(removed, added)[0].items).toEqual({ 'e:s1u1-e1': -20 });
});

test('a deleted collection stays deleted', () => {
  const gone = [make({ deleted: true, changedAt: 2 })];
  const renamed = [make({ name: 'B', changedAt: 3 })];
  expect(mergeCollections(gone, renamed)[0].deleted).toBe(true);
});

test('any number of copies merge to the same result in any order', () => {
  let seed = 7;
  const r = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
  const items = () => Object.fromEntries(['e:1', 'e:2', 'v:3'].map((k) => [k, (r(5) + 1) * (r(2) ? 1 : -1)]));
  const copy = () =>
    cleanCollections(
      ['aaaaaa', 'bbbbbb', 'cccccc']
        .slice(0, 1 + r(3))
        .map((id) => make({ id, name: `n${r(3)}`, changedAt: r(4), items: items(), ...(r(4) ? {} : { deleted: true }) })),
    );
  for (let i = 0; i < 1000; i++) {
    const [a, b, c] = [copy(), copy(), copy()];
    expect(mergeCollections(a, b)).toEqual(mergeCollections(b, a));
    expect(mergeCollections(mergeCollections(a, b), c)).toEqual(mergeCollections(a, mergeCollections(b, c)));
  }
});

test('malformed data from storage or the network is dropped', () => {
  expect(cleanCollections(null)).toEqual([]);
  const [c] = cleanCollections([{ id: 'x' }, { id: 'abcdef', items: { 'e:ok': 5, bad: 3, 'v:text': 'no' } }]);
  expect(c).toMatchObject({ id: 'abcdef', items: { 'e:ok': 5 } });
});
