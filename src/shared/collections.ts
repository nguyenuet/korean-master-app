/**
 * Learner collections: named sets of saved words and questions.
 * Used by the browser and by the /api/progress function, so keep it free of DOM and Workers APIs.
 *
 * Every change carries a time stamp, so copies from several devices merge in any order
 * and a removal is not undone by an older copy.
 */
export interface Collection {
  id: string;
  name: string;
  createdAt: number;
  /** Time of the last rename or deletion */
  changedAt: number;
  deleted?: boolean;
  /** Item key -> time it was added; negative = time it was removed */
  items: Record<string, number>;
}

const MAX_COLLECTIONS = 300;
const MAX_ITEMS = 5000;
export const MAX_NAME = 60;

const stamp = (v: unknown) => (Number.isSafeInteger(v) ? (v as number) : 0);

/** Accept only well-formed collections from storage or the network */
export function cleanCollections(input: unknown): Collection[] {
  if (!Array.isArray(input)) return [];
  const out: Collection[] = [];
  for (const c of input.slice(0, MAX_COLLECTIONS)) {
    if (!c || typeof c !== 'object' || typeof c.id !== 'string' || !/^[a-z0-9]{6,24}$/.test(c.id)) continue;
    const items: Record<string, number> = {};
    if (!c.deleted && c.items && typeof c.items === 'object') {
      for (const [key, at] of Object.entries(c.items).slice(0, MAX_ITEMS)) {
        if (/^[ve]:.{1,80}$/u.test(key) && stamp(at)) items[key] = stamp(at);
      }
    }
    out.push({
      id: c.id,
      name:
        String(c.name ?? '')
          .trim()
          .slice(0, MAX_NAME) || 'Bộ sưu tập',
      createdAt: stamp(c.createdAt),
      changedAt: stamp(c.changedAt),
      ...(c.deleted ? { deleted: true } : {}),
      items,
    });
  }
  return out;
}

function mergeOne(a: Collection, b: Collection): Collection {
  const newest = a.changedAt === b.changedAt ? (a.name > b.name ? a : b) : a.changedAt > b.changedAt ? a : b;
  // Deleting is final: an edit made elsewhere before that device heard of it does not bring the set back
  const head = a.deleted || b.deleted ? { ...newest, deleted: true } : newest;
  const items: Record<string, number> = {};
  if (!head.deleted) {
    Object.assign(items, a.items);
    for (const [key, at] of Object.entries(b.items)) {
      const mine = items[key] ?? 0;
      if (Math.abs(at) > Math.abs(mine) || (Math.abs(at) === Math.abs(mine) && at > mine)) items[key] = at;
    }
  }
  return { ...head, items };
}

export function mergeCollections(a: Collection[], b: Collection[]): Collection[] {
  const byId = new Map(a.map((c) => [c.id, c]));
  for (const c of b) {
    const mine = byId.get(c.id);
    byId.set(c.id, mine ? mergeOne(mine, c) : c);
  }
  return [...byId.values()].sort((x, y) => x.createdAt - y.createdAt || (x.id < y.id ? -1 : 1));
}
