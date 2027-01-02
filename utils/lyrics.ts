import { LyricLine } from '@/services/lyrics.service';

export interface SungWord {
  text: string;
  /** When the word is sung, in seconds from the start of the song. */
  from: number;
  to: number;
  /** False when it continues the part before it, as in a word split into syllables. */
  startsWord: boolean;
  endsWord: boolean;
}

export interface SungLine {
  /** Seconds from the start of the song. */
  time: number;
  /** When the singer finishes the line. */
  end: number;
  text: string;
  words: SungWord[];
}

export const INSTRUMENTAL = '♪';
const INSTRUMENTAL_GAP_SECONDS = 6;
// Most lyrics only say when a line starts. Across 167 recordings with word times, these came closest to where the singing stops.
const SUNG_SHARE_OF_GAP = 0.85;
const LONGEST_TO_USUAL = 1.1;

/** The lines worth showing, each with the time every word takes to sing. */
export function sungLines(lines: LyricLine[]): SungLine[] {
  const gaps = lines.map((line, i) => (i < lines.length - 1 ? lines[i + 1].time - line.time : Infinity));
  const paces = lines
    .flatMap(({ text }, i) => (text && Number.isFinite(gaps[i]) ? [gaps[i] / text.length] : []))
    .sort((a, b) => a - b);
  const secondsPerLetter = paces[Math.floor(paces.length / 2)] ?? 0.15;

  return lines.flatMap((line, i) => {
    const gap = gaps[i];
    const text = line.text || INSTRUMENTAL;
    // Blank lines mark where the singing stops. Only long ones are worth showing.
    if (!line.text && !(gap > INSTRUMENTAL_GAP_SECONDS && Number.isFinite(gap))) return [];

    const endIsKnown = Number.isFinite(gap) && (line.words || text === INSTRUMENTAL || lines[i + 1].text === '');
    const length = endIsKnown ? gap : Math.min(gap * SUNG_SHARE_OF_GAP, text.length * secondsPerLetter * LONGEST_TO_USUAL);
    const sung = { time: line.time, end: line.time + length, text };
    return [{ ...sung, words: line.words ? timedWords(line.words, sung.end) : evenWords(sung) }];
  });
}

/** Each word lasts until the next one starts, so a held word fills slowly and a quick one fast. */
function timedWords(parts: NonNullable<LyricLine['words']>, end: number): SungWord[] {
  return parts.map(({ text, time }, i) => ({
    text: text.trim(),
    from: time,
    to: parts[i + 1]?.time ?? end,
    startsWord: i === 0 || /\s$/.test(parts[i - 1].text),
    endsWord: i === parts.length - 1 || /\s$/.test(text),
  }));
}

/** Shares the line's time between its words by their length. */
function evenWords({ text, time, end }: Omit<SungLine, 'words'>): SungWord[] {
  const words = text.split(/\s+/).filter(Boolean);
  const secondsPerLetter = (end - time) / words.join('').length;
  let from = time;
  return words.map((word) => {
    const to = from + word.length * secondsPerLetter;
    const sung = { text: word, from, to, startsWord: true, endsWord: true };
    from = to;
    return sung;
  });
}
