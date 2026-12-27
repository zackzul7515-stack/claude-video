import raw from './timeline.json';
export type Word = {t: string; s: number; e: number; seg: string};
export type Timeline = {fps: number; frames: number; words: Word[]; segments: {id: string; from_: number; dur: number}[]};
export const timeline = raw as Timeline;
export const seg = (id: string) => {
  const s = timeline.segments.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown segment ${id}`);
  return {from: s.from_, dur: s.dur, end: s.from_ + s.dur};
};
/** Absolute frame at which the nth occurrence of a word starts inside a segment. */
export const wordAt = (id: string, w: string, nth = 0) => {
  const m = timeline.words.filter((x) => x.seg === id && x.t.toLowerCase().startsWith(w));
  if (!m[nth]) throw new Error(`Word ${w} not in ${id}`);
  return Math.round(m[nth].s * timeline.fps);
};
