/** Names JioSaavn suggested for a search, most likely first. */
export interface SearchNames {
  top?: string;
  /** Songs and albums. */
  titles: string[];
  artists: string[];
}

const MIN_LENGTH = 4;
const MIN_WORD_LENGTH = 3;
const MIN_SIMILARITY = 0.75;

/** Lower case, without accents, punctuation or bracketed extras such as (From "Film"). */
export const normalizeSearch = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[([].*?[)\]]/g, ' ')
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .trim();

/** Edits needed to turn one word into the other. Two swapped letters count as one edit. */
export function editDistance(a: string, b: string): number {
  const rows = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) rows[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
    }
  }
  return rows[a.length][b.length];
}

const similarity = (a: string, b: string) => 1 - editDistance(a, b) / Math.max(a.length, b.length);

/** True when `name` has the query at the start of a word, so it is right or still being typed. */
const containsQuery = (name: string, query: string) => ` ${name}`.includes(` ${query}`);

/**
 * JioSaavn sometimes puts an unrelated match first, such as the singer Khesari for "kesariya".
 * Replaces it with the first song or album that has the searched words. Playlists stay, as they fit
 * moods like "romantic" without repeating the word.
 */
export function pickTopResult<T extends { type: string; title?: string }>(search: string, top: T | undefined, titles: T[]): T | null {
  const query = normalizeSearch(search);
  if (!top || !query || top.type === 'playlist') return top ?? null;

  const unspaced = query.replaceAll(' ', '');
  const matches = (item: T) => {
    const name = normalizeSearch(item.title ?? '');
    return containsQuery(name, query) || name.replaceAll(' ', '').startsWith(unspaced);
  };
  if (matches(top) || similarity(query, normalizeSearch(top.title ?? '')) > MIN_SIMILARITY) return top;
  return titles.find(matches) ?? top;
}

/**
 * The spelling someone probably meant, or null when the search looks right.
 * Compares with names JioSaavn suggested, so it can only correct towards music that exists.
 */
export function correctSearch(search: string, { top, titles, artists }: SearchNames): string | null {
  const query = normalizeSearch(search);
  if (query.length < MIN_LENGTH) return null;

  const clean = (names: string[]) => names.map(normalizeSearch).filter(Boolean);
  const [topName] = clean(top ? [top] : []);
  const trusted = topName ? [topName, ...clean(titles)] : clean(titles);
  const unspaced = query.replaceAll(' ', '');
  if (trusted.some((name) => name.replaceAll(' ', '') === unspaced)) return null; // "ar rahman" for "a r rahman"
  // Artist names include many misspelled uploads, so they can suggest a fix but not confirm a spelling.
  if (trusted.some((name) => containsQuery(name, query))) return null;

  const names = [...trusted, ...clean(artists)].filter((name) => name !== query);
  let best: string | null = null;
  let bestScore = MIN_SIMILARITY;
  for (const name of names) {
    const score = similarity(query, name) + (name === topName ? 0.05 : 0);
    if (score > bestScore) [best, bestScore] = [name, score];
  }
  if (best) return best;

  // No single name matches, as in "beleiver imagin dragons", so fix it word by word.
  const words = [...new Set(names.flatMap((name) => name.split(' ')))].filter((word) => word.length >= MIN_WORD_LENGTH);
  const fixed = query.split(' ').map((word) => {
    if (word.length < MIN_WORD_LENGTH || words.some((known) => known.startsWith(word))) return word;
    const allowed = word.length <= 4 ? 1 : 2;
    const ranked = words.map((known) => ({ known, distance: editDistance(word, known) })).sort((a, b) => a.distance - b.distance);
    return ranked[0] && ranked[0].distance <= allowed ? ranked[0].known : word;
  });
  const corrected = fixed.join(' ');
  return corrected === query ? null : corrected;
}
