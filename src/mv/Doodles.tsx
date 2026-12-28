import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {K, pulse, rnd} from './lib';

const cl = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const PATHS = {
  bolt: ['M62 4 L20 78 L56 74 L34 146 L104 56 L66 60 L92 6 Z'],
  heart: ['M75 134 C20 92 6 62 14 38 C24 10 60 10 75 40 C90 10 128 12 136 40 C144 64 128 94 75 134 Z', 'M75 40 L60 64 L86 82 L66 104 L76 132'],
  burst: ['M20 70 L-14 58', 'M34 34 L10 6', 'M76 18 L78 -20', 'M118 34 L144 8', 'M132 70 L168 60'],
  swirl: ['M20 80 C10 20 130 10 130 70 C130 130 40 130 44 80 C48 44 104 48 102 76 C100 98 74 98 74 80'],
  zig: ['M4 60 L30 20 L52 96 L78 16 L100 100 L124 22 L146 70'],
  sweat: ['M30 20 C10 54 12 72 30 74 C48 72 50 54 30 20 Z', 'M92 50 C74 82 76 98 92 100 C108 98 110 82 92 50 Z'],
};
/** Hand-drawn mark that draws on, then boils at ~10 fps. */
export const Doodle: React.FC<{kind: keyof typeof PATHS; x: number; y: number; s?: number; rot?: number; dur: number; color?: string; seed?: number}> = ({kind, x, y, s = 1, rot = 0, dur, color = K.yellow, seed = 1}) => {
  const f = useCurrentFrame();
  const b = Math.floor(f / 3) + seed * 17;
  const draw = interpolate(f, [0, 8], [1, 0], cl);
  const o = interpolate(f, [dur - 4, dur], [1, 0], cl);
  return (
    <svg viewBox="-30 -30 210 210" width={210 * s} height={210 * s} style={{position: 'absolute', left: x, top: y, overflow: 'visible', opacity: o, transform: `rotate(${rot + (rnd(b) - 0.5) * 7}deg) translate(${(rnd(b + 1) - 0.5) * 7}px, ${(rnd(b + 2) - 0.5) * 7}px) scale(${1 + pulse(f) * 0.08})`}}>
      {[K.ink, color].map((c, k) =>
        PATHS[kind].map((d, i) => <path key={`${k}${i}`} d={d} pathLength={1} strokeDasharray="1" strokeDashoffset={draw} fill="none" stroke={c} strokeWidth={k ? 10 : 20} strokeLinecap="round" strokeLinejoin="round" />),
      )}
    </svg>
  );
};

/** Radial speed lines hugging the frame edge, redrawn every other frame. */
export const SpeedLines: React.FC<{dur: number; color?: string}> = ({dur, color = K.cream}) => {
  const f = useCurrentFrame();
  const g = Math.floor(f / 2);
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, opacity: interpolate(f, [0, 2, dur - 5, dur], [0, 0.75, 0.6, 0], cl)}}>
      {Array.from({length: 46}, (_, i) => {
        const a = (i / 46) * Math.PI * 2 + rnd(i + g * 50) * 0.1;
        const r0 = 760 + rnd(i * 3 + g) * 260;
        const w = 0.006 + rnd(i + g * 7) * 0.014;
        const pt = (r: number, q: number) => `${540 + Math.cos(q) * r * 0.72},${900 + Math.sin(q) * r * 1.12}`;
        return <polygon key={i} points={`${pt(r0, a)} ${pt(1500, a - w)} ${pt(1500, a + w)}`} fill={color} />;
      })}
    </svg>
  );
};
