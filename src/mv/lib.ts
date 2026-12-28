import raw from './timeline.json';
export type Shot = {f: number; n: number; cam: string | string[]; sec: string};
export const tl = raw as {fps: number; frames: number; shots: Shot[]; beats: number[]; env: number[]};
export const A0 = 0.66; // song time of the first frame
const splice = 118.7; // section A ends here, section B (song clock 200+) follows
/** song time (seconds) -> output frame */
export const at = (t: number) => Math.round((t >= 200 ? splice - A0 + (t - 200) : t - A0) * 30);
/** frames since the last beat, and that beat's index */
export const beat = (f: number) => {
  let i = 0;
  while (i + 1 < tl.beats.length && Math.round(tl.beats[i + 1]) <= f) i++;
  return {since: Math.max(0, f - Math.round(tl.beats[i])), i};
};
export const pulse = (f: number, decay = 5) => (f < tl.beats[0] ? 0 : Math.exp(-beat(f).since / decay));
/** TikTok + Instagram Reels interface-free box. All text stays inside. */
export const SAFE = {x0: 120, x1: 960, y0: 250, y1: 1440};
export const HEAD = 'Anton, sans-serif';
export const SCRIPT = 'Yellowtail, cursive';
export const K = {yellow: '#FFE03A', orange: '#FF7A1A', red: '#F0441F', teal: '#1FA9A6', ink: '#0C1B1D', cream: '#F4EBDD'};
export const FIRE = `linear-gradient(175deg, ${K.yellow} 18%, #FFB01F 48%, ${K.orange} 72%, ${K.red} 100%)`;
/** stable pseudo-random 0..1 */
export const rnd = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
