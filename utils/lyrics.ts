import { LyricLine } from '@/services/lyrics.service';

export interface SungLine {
  /** Seconds from the start of the song. */
  time: number;
  /** When the singer finishes the line. */
  end: number;
  text: string;
}

export const INSTRUMENTAL = '♪';
const INSTRUMENTAL_GAP_SECONDS = 6;

/** The lines worth showing, each with the time it takes to sing. */
export function sungLines(lines: LyricLine[]): SungLine[] {
  const gaps = lines.map((line, i) => (i < lines.length - 1 ? lines[i + 1].time - line.time : Infinity));
  const paces = lines
    .flatMap(({ text }, i) => (text && Number.isFinite(gaps[i]) ? [gaps[i] / text.length] : []))
    .sort((a, b) => a - b);
  const secondsPerLetter = paces[Math.floor(paces.length / 2)] ?? 0.15;

  return lines.flatMap(({ time, text }, i) => {
    const gap = gaps[i];
    // Blank lines mark the end of a phrase. Only long ones are worth showing.
    if (!text && !(gap > INSTRUMENTAL_GAP_SECONDS && Number.isFinite(gap))) return [];
    const usual = text.length * secondsPerLetter;
    // Music can follow a line with nothing to mark where the singing stopped.
    const overruns = text && text !== INSTRUMENTAL ? gap > usual * 2 + 1 : !Number.isFinite(gap);
    return [{ time, end: time + (overruns ? usual * 1.2 : gap), text: text || INSTRUMENTAL }];
  });
}

/** Splits a line into words, each with the part of the line it covers, from 0 to 1. */
export function splitWords(text: string): { text: string; from: number; to: number }[] {
  const words = text.split(/\s+/).filter(Boolean);
  const letters = words.join('').length;
  let passed = 0;
  return words.map((word) => {
    const from = passed / letters;
    passed += word.length;
    return { text: word, from, to: passed / letters };
  });
}
