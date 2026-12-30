import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import logo from './logo.json';
import {FPS, HERO, T, heroScale} from './timing';

const SHIFT = 34; // the lettering sits a little lower than in the flat logo, to clear the plate's rim
const clampOpts = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const ease = Easing.bezier(0.16, 1, 0.3, 1);

/** The two lines of lettering, traced from the logo itself, animated glyph by glyph. */
export const Words: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  if (t < T.name - 0.1) return null;
  const s = heroScale(t);
  const sheen = interpolate(t, [T.sweep - 0.3, T.sweep + 1.3], [0, 1700], {...clampOpts, easing: Easing.inOut(Easing.cubic)});
  const rule = interpolate(t, [T.rules, T.rules + 0.8], [0, 1], {...clampOpts, easing: ease});
  const line = (glyphs: {d: string; x0: number; x1: number}[], start: number, step: number, y: number, fill: string, rise: number, turn: number) => {
    const mid = (glyphs.length - 1) / 2;
    return glyphs.map((g, i) => {
      const at = start + Math.abs(i - mid) * step;
      const k = interpolate(t, [at, at + 0.75], [0, 1], {...clampOpts, easing: ease});
      const cx = (g.x0 + g.x1) / 2;
      const blur = (1 - k) * 7;
      return (
        <g key={i} opacity={Math.min(1, k * 1.6)} style={{filter: blur > 0.15 ? `blur(${blur}px)` : undefined}}
          transform={`translate(${(cx - 787) * 0.35 * (1 - k)} ${rise * (1 - k)}) translate(${cx} ${y}) scale(${Math.max(0.02, 1 - turn * (1 - k))} ${1 + 0.5 * (1 - k)}) translate(${-cx} ${-y})`}>
          <path d={g.d} fill={fill} fillRule="evenodd" />
        </g>
      );
    });
  };
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <defs>
          <linearGradient id="ivory" gradientUnits="userSpaceOnUse" x1={sheen - 260} x2={sheen + 60} y1={600} y2={680}>
            <stop offset="0" stopColor="#f3e6d2" /><stop offset=".5" stopColor="#ffffff" /><stop offset="1" stopColor="#f3e6d2" />
          </linearGradient>
          <linearGradient id="gilt" gradientUnits="userSpaceOnUse" x1={sheen - 320} x2={sheen} y1={680} y2={760}>
            <stop offset="0" stopColor="#e9b949" /><stop offset=".5" stopColor="#fff0c0" /><stop offset="1" stopColor="#e9b949" />
          </linearGradient>
        </defs>
        <g transform={`translate(540 960) scale(${s}) translate(${-HERO.x} ${-HERO.y + SHIFT})`} style={{filter: 'drop-shadow(0 0 9px rgba(255,170,90,.28))'}}>
          {line(logo.name, T.name, 0.035, 678, 'url(#ivory)', 26, 0.9)}
          {line(logo.tagline, T.tagline, 0.022, 740, 'url(#gilt)', 18, 0.3)}
          <rect x={124 + 97 * (1 - rule)} y={658} width={97 * rule} height={4.5} rx={2.2} fill="#e0101c" />
          <rect x={1342} y={658} width={97 * rule} height={4.5} rx={2.2} fill="#e0101c" />
        </g>
      </svg>
    </AbsoluteFill>
  );
};
