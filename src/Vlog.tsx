import React from 'react';
import {AbsoluteFill, Audio, Easing, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import '@fontsource/anton';
import '@fontsource-variable/bricolage-grotesque';
import edl from './edl.json';
import LEN from './transitions.json';
import {CHAPTERS, LINES} from './captions';

export const FPS = 30;
const SUN = '#FFD43B';
const WATER = '#2FC1EE';
const DEEP = '#0B4F8A';
const TITLE = 'Anton';
const BODY = '"Bricolage Grotesque Variable"';
// Safe on both TikTok and Reels (Meta: 14% top, 35% bottom; TikTok: right-hand buttons)
export const SAFE = {left: 100, right: 180, top: 270, bottom: 672};
const SHADOW = '0 2px 6px rgba(0,0,0,.45), 0 6px 34px rgba(0,0,0,.45)';

type Tr = keyof typeof LEN;
let acc = 0;
const SHOTS = edl.map((s, i) => {
  const len = Math.round(s.dur * FPS);
  const tr = s.tr as Tr;
  const next = (edl[i + 1]?.tr ?? 'none') as Tr;
  const r = {...s, from: acc, len, tr, next, pre: LEN[tr] / 2, post: LEN[next] / 2};
  acc += len;
  return r;
});
export const TOTAL = acc;
const shot = (id: string) => SHOTS.find((s) => s.id === id)!;
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const out = Easing.bezier(0.16, 1, 0.3, 1);
const inOut = Easing.bezier(0.7, 0, 0.3, 1);

// ---------- cinematic transitions ----------
// p runs 0 -> 1 across the overlap of two shots; dir = 1 for the incoming shot, -1 for the outgoing one.
const look = (tr: Tr, p: number, dir: 1 | -1) => {
  const e = inOut(p);
  const speed = Math.sin(Math.PI * p); // blur peaks mid-move
  const off = dir === 1 ? 1 - e : -e;
  const base = {x: 0, y: 0, scale: 1, opacity: 1, bx: 0, by: 0, blur: 0};
  switch (tr) {
    case 'whipLeft': return {...base, x: off * 100, bx: speed * 60};
    case 'whipUp': return {...base, y: off * 100, by: speed * 80};
    case 'whipDown': return {...base, y: -off * 100, by: speed * 80};
    case 'zoom': return {...base, scale: dir === 1 ? 1 + 0.45 * (1 - e) : 1 + 0.6 * e, blur: speed * 14, opacity: dir === 1 ? interpolate(p, [0.3, 0.7], [0, 1], clamp) : 1};
    case 'leak':
    case 'dissolve': return {...base, opacity: dir === 1 ? Easing.inOut(Easing.sin)(p) : 1, scale: dir === 1 ? 1 + 0.03 * (1 - e) : 1 + 0.03 * e};
    default: return base;
  }
};

const Shot: React.FC<{s: (typeof SHOTS)[number]; i: number}> = ({s, i}) => {
  const f = useCurrentFrame();
  const total = s.len + s.pre + s.post;
  const drift = interpolate(f, [0, total], i % 2 ? [0.05, 0.015] : [0.015, 0.05]);
  const outAt = total - s.post * 2;
  const t = f < s.pre * 2 ? look(s.tr, (f + 0.5) / (s.pre * 2), 1) : s.post && f >= outAt ? look(s.next, (f - outAt + 0.5) / (s.post * 2), -1) : look('none', 0, 1);
  const directional = t.bx > 0.5 || t.by > 0.5;
  const id = `mb-${s.id}`;
  const filter = `brightness(1.1)${directional ? ` url(#${id})` : ''}${t.blur > 0.5 ? ` blur(${t.blur}px)` : ''}`;
  return (
    <AbsoluteFill style={{opacity: t.opacity, transform: `translate(${t.x}%, ${t.y}%)`}}>
      {directional ? <svg width={0} height={0} style={{position: 'absolute'}}><filter id={id} x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation={`${t.bx} ${t.by}`} edgeMode="duplicate" /></filter></svg> : null}
      <OffthreadVideo muted src={staticFile(`clips/${s.id}.mp4`)}
        style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${(1 + drift) * t.scale})`, filter}} />
    </AbsoluteFill>
  );
};

// Warm film-burn glow sweeping over the cut
const LightLeak: React.FC<{len: number; flip: boolean}> = ({len, flip}) => {
  const f = useCurrentFrame();
  const p = (f + 0.5) / len;
  const o = Math.pow(Math.sin(Math.PI * p), 1.3);
  const x = interpolate(p, [0, 1], flip ? [115, -15] : [-15, 115]);
  return (
    <AbsoluteFill style={{mixBlendMode: 'screen', opacity: o}}>
      <AbsoluteFill style={{background: `radial-gradient(ellipse 75% 60% at ${x}% 32%, rgba(255,196,110,.95), rgba(255,120,40,.6) 42%, transparent 75%)`}} />
      <AbsoluteFill style={{background: `radial-gradient(ellipse 60% 45% at ${100 - x * 0.7}% 78%, rgba(255,90,60,.6), rgba(200,40,60,.25) 50%, transparent 78%)`}} />
      <AbsoluteFill style={{background: `rgba(255,214,160,${0.28 * o})`}} />
    </AbsoluteFill>
  );
};

// ---------- word-by-word captions ----------
const Caption: React.FC<{text: string; len: number; up?: number}> = ({text, len, up = 0}) => {
  const f = useCurrentFrame();
  const words: {w: string; hot: boolean}[] = [];
  text.split(/(\*[^*]+\*)/).forEach((p) => {
    const hot = p.startsWith('*');
    p.replace(/\*/g, '').trim().split(/\s+/).filter(Boolean).forEach((w) => {
      if (/^[.,!?]+$/.test(w) && words.length) words[words.length - 1].w += w;
      else words.push({w, hot});
    });
  });
  const step = Math.min(8, (len * 0.55) / words.length);
  const exit = interpolate(f, [len - 5, len], [1, 0], clamp);
  return (
    <div style={{position: 'absolute', left: SAFE.right, right: SAFE.right, bottom: SAFE.bottom + 10 + up, opacity: exit,
      textAlign: 'center', textWrap: 'balance', fontFamily: BODY, fontWeight: 800,
      fontSize: 82, lineHeight: 1.08, letterSpacing: '-0.025em', color: '#fff', textShadow: SHADOW}}>
      {words.map(({w, hot}, i) => {
        const t = f - i * step;
        const p = interpolate(t, [0, 6], [0, 1], {...clamp, easing: out});
        return (
          <React.Fragment key={i}><span style={{display: 'inline-block', opacity: p, color: hot ? SUN : '#fff',
            transform: `translateY(${(1 - p) * 34}px) scale(${interpolate(p, [0, 1], [0.86, 1])})`}}>{w}</span>{' '}</React.Fragment>
        );
      })}
    </div>
  );
};

// ---------- chapter tag ----------
const ChapterTag: React.FC<{id: string}> = ({id}) => {
  const f = useCurrentFrame() - 6;
  const {title, time} = CHAPTERS[id];
  const p = interpolate(f, [0, 16], [0, 1], {...clamp, easing: out});
  const x = interpolate(f, [58, 70], [0, 1], {...clamp, easing: Easing.in(Easing.cubic)});
  return (
    <>
    <AbsoluteFill style={{background: 'linear-gradient(to bottom, rgba(4,24,43,.72), rgba(4,24,43,.55) 25%, transparent 40%)', opacity: p * (1 - x)}} />
    <div style={{position: 'absolute', left: SAFE.left, top: SAFE.top + 20, color: '#fff', textShadow: SHADOW, opacity: 1 - x, transform: `translateX(${-60 * x}px)`}}>
      <div style={{overflow: 'hidden', padding: '6px 8px 0 0'}}>
        <div style={{fontFamily: TITLE, fontSize: 124, lineHeight: 1.12, transform: `translateY(${(1 - p) * 115}%)`}}>{title}</div>
      </div>
      <div style={{height: 8, width: 300 * interpolate(f, [6, 24], [0, 1], {...clamp, easing: out}), background: SUN, borderRadius: 4, margin: '10px 0 14px'}} />
      <div style={{fontFamily: BODY, fontWeight: 700, fontSize: 44, opacity: interpolate(f, [12, 22], [0, 1], clamp), fontVariantNumeric: 'tabular-nums'}}>{time}</div>
    </div>
    </>
  );
};

// ---------- droplets burst ----------
const Drops: React.FC<{cx: number; cy: number; n?: number; r?: number}> = ({cx, cy, n = 22, r = 520}) => {
  const f = useCurrentFrame();
  return (
    <svg width={1080} height={1920} style={{position: 'absolute'}}>
      {new Array(n).fill(0).map((_, i) => {
        const rnd = (k: number) => Math.abs(Math.sin(i * 91.7 + k * 47.3) * 9999) % 1;
        const a = (i / n) * Math.PI * 2 + rnd(1) * 0.4;
        const t = interpolate(f, [0, 26], [0, 1], {...clamp, easing: out});
        const d = r * (0.55 + rnd(2) * 0.6) * t;
        const size = (8 + rnd(3) * 20) * interpolate(f, [0, 5, 30], [0, 1, 0], clamp);
        const y = cy + Math.sin(a) * d * 0.8 + Math.pow(f / 26, 2) * 90;
        return <circle key={i} cx={cx + Math.cos(a) * d} cy={y} r={size} fill={[WATER, '#fff', SUN][i % 3]} />;
      })}
    </svg>
  );
};

const BigWord: React.FC<{text: string; delay: number; size: number; color?: string}> = ({text, delay, size, color = '#fff'}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <div style={{display: 'flex', justifyContent: 'center', fontFamily: TITLE, fontSize: size, lineHeight: 1.12, color, textShadow: SHADOW}}>
      {text.split('').map((c, i) => {
        const s = spring({frame: f - delay - i * 2, fps, config: {damping: 13, stiffness: 150, mass: 0.7}});
        return <span key={i} style={{display: 'inline-block', whiteSpace: 'pre', opacity: Math.min(1, s * 2), transform: `translateY(${(1 - s) * 170}px) rotate(${(1 - s) * (i % 2 ? 14 : -14)}deg)`}}>{c}</span>;
      })}
    </div>
  );
};

const Squiggle: React.FC<{delay: number; w: number}> = ({delay, w}) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [delay, delay + 18], [0, 1], {...clamp, easing: out});
  let d = 'M10 30';
  for (let x = 10; x <= w - 10; x += 6) d += ` L${x} ${30 + Math.sin(x / 22) * 14}`;
  return <svg width={w} height={60} style={{display: 'block', margin: '6px auto'}}><path d={d} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} stroke={WATER} strokeWidth={13} strokeLinecap="round" fill="none" opacity={p > 0 ? 1 : 0} /></svg>;
};

const TitleCard: React.FC<{len: number; end?: boolean}> = ({len, end}) => {
  const f = useCurrentFrame();
  const dim = interpolate(f, [0, 12], [0, end ? 0.5 : 0.38], clamp);
  const sub = interpolate(f, [26, 38], [0, 1], {...clamp, easing: out});
  const black = end ? interpolate(f, [len - 16, len - 2], [0, 1], clamp) : 0;
  return (
    <AbsoluteFill style={{opacity: end ? 1 : interpolate(f, [len - 12, len], [1, 0], clamp)}}>
      <AbsoluteFill style={{background: '#04182B', opacity: dim}} />
      <Sequence from={6} layout="none"><Drops cx={540} cy={740} /></Sequence>
      <div style={{position: 'absolute', left: SAFE.right, right: SAFE.right, top: end ? 500 : 460, textAlign: 'center'}}>
        <BigWord text={end ? 'UNTIL' : 'FAMILY'} delay={5} size={end ? 200 : 244} />
        <BigWord text={end ? 'NEXT TIME' : 'DAY'} delay={13} size={end ? 180 : 244} color={SUN} />
        <Squiggle delay={22} w={440} />
        <div style={{fontFamily: BODY, fontWeight: 700, fontSize: 46, lineHeight: 1.3, color: '#fff', textShadow: SHADOW, opacity: sub, transform: `translateY(${(1 - sub) * 24}px)`}}>
          {end ? null : '23 December 2026'}
        </div>
      </div>
      <AbsoluteFill style={{background: '#000', opacity: black}} />
    </AbsoluteFill>
  );
};

const Guides: React.FC = () => (
  <div style={{position: 'absolute', left: 60, right: SAFE.right, top: SAFE.top, bottom: SAFE.bottom, border: '4px dashed red'}} />
);

const FadeIn: React.FC = () => <AbsoluteFill style={{background: '#000', opacity: interpolate(useCurrentFrame(), [0, 14], [1, 0], clamp)}} />;

export const Vlog: React.FC<{guides: boolean}> = ({guides}) => (
  <AbsoluteFill style={{backgroundColor: '#000'}}>
    {SHOTS.map((s, i) => <Sequence key={s.id} from={s.from - s.pre} durationInFrames={s.len + s.pre + s.post}><Shot s={s} i={i} /></Sequence>)}
    <AbsoluteFill style={{background: 'linear-gradient(to bottom, rgba(0,0,0,.18), transparent 25%)'}} />
    {LINES.map((l, i) => {
      const len = Math.round((l.end - l.at) * FPS);
      return <Sequence key={i} from={shot(l.shot).from + Math.round(l.at * FPS)} durationInFrames={len} layout="none"><Caption text={l.text} len={len} up={l.up} /></Sequence>;
    })}
    <Sequence from={shot('title').from} durationInFrames={shot('title').len}><TitleCard len={shot('title').len} /></Sequence>
    <Sequence from={shot('e3').from} durationInFrames={shot('e3').len}><TitleCard len={shot('e3').len} end /></Sequence>
    {SHOTS.filter((s) => CHAPTERS[s.id]).map((s) => <Sequence key={s.id} from={s.from} durationInFrames={84} layout="none"><ChapterTag id={s.id} /></Sequence>)}
    {SHOTS.filter((s) => s.tr === 'leak').map((s, i) => (
      <Sequence key={s.id} from={s.from - 15} durationInFrames={34}><LightLeak len={34} flip={i % 2 === 1} /></Sequence>
    ))}
    <FadeIn />
    <Audio src={staticFile('music/reunited.mp3')} volume={(f) => interpolate(f, [TOTAL - 45, TOTAL - 2], [1, 0], clamp)} />
    {guides ? <Guides /> : null}
  </AbsoluteFill>
);
