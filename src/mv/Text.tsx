import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {FIRE, HEAD, K, SCRIPT, pulse, tl} from './lib';

const cl = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/** Slanted flame-gradient lettering with a chunky extruded edge. */
export const Fire: React.FC<{children: string; size: number; delay?: number; out?: number; style?: React.CSSProperties}> = ({children, size, delay = 0, out = 1e9, style}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = spring({frame: f - delay, fps, config: {damping: 11, stiffness: 230, mass: 0.6}});
  const q = interpolate(f, [out, out + 5], [0, 1], cl);
  const base: React.CSSProperties = {fontFamily: HEAD, fontSize: size, lineHeight: 1.12, whiteSpace: 'nowrap', padding: '0 .12em', letterSpacing: 1};
  return (
    <div style={{position: 'relative', display: 'inline-block', opacity: f < delay ? 0 : 1 - q, transform: `skewX(-9deg) scale(${interpolate(p, [0, 1], [0.55, 1]) + q * 0.25 + pulse(f) * 0.03}) rotate(${(1 - p) * -7}deg)`, ...style}}>
      <div style={{...base, position: 'absolute', inset: 0, color: K.ink, WebkitTextStroke: `${size * 0.11}px ${K.ink}`, textShadow: `${size * 0.035}px ${size * 0.06}px 0 ${K.ink}, 0 ${size * 0.12}px ${size * 0.2}px rgba(0,0,0,.45)`}}>{children}</div>
      <div style={{...base, position: 'relative', background: FIRE, WebkitBackgroundClip: 'text', color: 'transparent'}}>{children}</div>
    </div>
  );
};

/** Brush-script line that writes itself on. */
export const Script: React.FC<{children: string; size: number; delay?: number; out?: number; color?: string}> = ({children, size, delay = 0, out = 1e9, color = '#fff'}) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [delay, delay + 14], [0, 100], cl);
  return (
    <div style={{fontFamily: SCRIPT, fontSize: size, lineHeight: 1.25, color, padding: '0 .2em', whiteSpace: 'nowrap', clipPath: `inset(-20% ${100 - p}% -20% 0)`, opacity: interpolate(f, [out, out + 5], [1, 0], cl), textShadow: '0 4px 14px rgba(0,0,0,.65), 0 0 3px rgba(0,0,0,.7)'}}>{children}</div>
  );
};

/** Who is singing: sticker with a live level meter. */
export const Tag: React.FC<{name: string; from: number; dur: number; side: 'l' | 'r'}> = ({name, from, dur, side}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = spring({frame: f, fps, config: {damping: 13, stiffness: 200}}) - interpolate(f, [dur - 6, dur], [0, 1], cl);
  const dir = side === 'l' ? -1 : 1;
  return (
    <div style={{position: 'absolute', top: 1275, [side === 'l' ? 'left' : 'right']: 130, display: 'flex', alignItems: 'center', gap: 20, padding: '12px 28px', background: name === 'ABE' ? K.teal : K.orange, border: `6px solid ${K.ink}`, borderRadius: 18, transform: `translateY(${(1 - p) * 60}px) rotate(${dir * 3}deg) scale(${0.6 + 0.4 * p + pulse(f + from) * 0.03})`, opacity: Math.max(0, Math.min(1, p * 1.6))}}>
      <div style={{fontFamily: HEAD, fontSize: 66, lineHeight: 1.15, color: K.cream}}>{name}</div>
      <div style={{display: 'flex', gap: 7, height: 56, alignItems: 'center'}}>
        {[0, 1, 2, 3, 4].map((i) => {
          const e = tl.env[Math.max(0, Math.min(tl.frames - 1, f + from - i * 2))] ?? 0;
          return <div key={i} style={{width: 9, borderRadius: 5, background: K.cream, height: 10 + 46 * e * (0.55 + 0.45 * Math.abs(Math.sin((f + from) * 0.42 + i * 1.7)))}} />;
        })}
      </div>
    </div>
  );
};
