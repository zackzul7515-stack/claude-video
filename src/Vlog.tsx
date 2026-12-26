import React from 'react';
import {AbsoluteFill, Audio, Easing, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import '@fontsource/anton';
import '@fontsource-variable/bricolage-grotesque';
import edl from './edl.json';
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

let acc = 0;
const SHOTS = edl.map((s) => {
  const len = Math.round(s.dur * FPS);
  const r = {...s, from: acc, len};
  acc += len;
  return r;
});
export const TOTAL = acc;
const shot = (id: string) => SHOTS.find((s) => s.id === id)!;
const CH_STARTS = SHOTS.filter((s, i) => i > 0 && s.ch !== SHOTS[i - 1].ch);
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const out = Easing.bezier(0.16, 1, 0.3, 1);

const Shot: React.FC<{s: (typeof SHOTS)[number]; i: number}> = ({s, i}) => {
  const f = useCurrentFrame();
  const punch = interpolate(f, [0, 9], [0.05, 0], {...clamp, easing: out});
  const drift = interpolate(f, [0, s.len], i % 2 ? [0.05, 0.015] : [0.015, 0.05]);
  const isEnd = s.id === 'e3';
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <OffthreadVideo
        src={staticFile(`clips/${s.id}.mp4`)}
        volume={(v) => interpolate(v, [0, 4, s.len - (isEnd ? 45 : 4), s.len], [0, 1, 1, 0], clamp)}
        style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1 + punch + drift})`, filter: 'brightness(1.1)'}}
      />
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

// ---------- water wipe that hides each chapter cut ----------
const wave = (y: number, amp: number, ph: number) => {
  let d = `M0 ${y + Math.sin(ph) * amp}`;
  for (let x = 40; x <= 1080; x += 40) d += ` L${x} ${y + Math.sin(x / 150 + ph) * amp + Math.sin(x / 67 + ph * 1.7) * amp * 0.35}`;
  return d;
};
export const WIPE = 26;
const WaterWipe: React.FC = () => {
  const f = useCurrentFrame();
  const layer = (delay: number, color: string, amp: number) => {
    const p = (a: number, b: number) => interpolate(f - delay, [a, b], [2080, -160], {...clamp, easing: Easing.inOut(Easing.quad)});
    const top = p(0, 13), bot = p(9, 22);
    if (top >= 2080 && bot >= 2080) return null;
    const lower = wave(bot, amp, f / 5 + 2).slice(1).split(' L').reverse().join(' L').trim();
    return <path d={`${wave(top, amp, f / 5)} L${lower} Z`} fill={color} />;
  };
  return <svg width={1080} height={1920} style={{position: 'absolute'}}>{layer(0, '#fff', 34)}{layer(1.5, WATER, 40)}{layer(3, DEEP, 44)}</svg>;
};

// ---------- chapter tag ----------
const ChapterTag: React.FC<{n: number}> = ({n}) => {
  const f = useCurrentFrame() - 10;
  const {title, time} = CHAPTERS[n];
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
    <AbsoluteFill>
      <AbsoluteFill style={{background: '#04182B', opacity: dim}} />
      <Sequence from={6} layout="none"><Drops cx={540} cy={740} /></Sequence>
      <div style={{position: 'absolute', left: SAFE.right, right: SAFE.right, top: end ? 500 : 460, textAlign: 'center'}}>
        <BigWord text={end ? 'SEE YOU' : 'SPLASH'} delay={5} size={end ? 200 : 244} />
        <BigWord text={end ? 'NEXT SPLASH' : 'DAY'} delay={13} size={end ? 142 : 244} color={SUN} />
        <Squiggle delay={22} w={440} />
        <div style={{fontFamily: BODY, fontWeight: 700, fontSize: 46, lineHeight: 1.3, color: '#fff', textShadow: SHADOW, opacity: sub, transform: `translateY(${(1 - sub) * 24}px)`}}>
          Monkeys Splash Zone{end ? null : <><br />23 December 2026</>}
        </div>
      </div>
      <AbsoluteFill style={{background: '#000', opacity: black}} />
    </AbsoluteFill>
  );
};

// ---------- location pin (arrival) ----------
const Pin: React.FC<{len: number}> = ({len}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: f, fps, config: {damping: 11, stiffness: 140}});
  const w = interpolate(f, [7, 20], [0, 1], {...clamp, easing: out});
  const o = interpolate(f, [len - 6, len], [1, 0], clamp);
  return (
    <div style={{position: 'absolute', left: SAFE.left, top: 640, display: 'flex', alignItems: 'center', opacity: o}}>
      <svg width={92} height={112} viewBox="0 0 46 56" style={{transform: `translateY(${(1 - s) * -220}px)`, zIndex: 2}}>
        <path d="M23 2C11 2 3 11 3 22c0 14 20 32 20 32s20-18 20-32C43 11 35 2 23 2z" fill={SUN} /><circle cx={23} cy={22} r={8} fill={DEEP} />
      </svg>
      <div style={{clipPath: `inset(0 ${(1 - w) * 100}% 0 0 round 20px)`, background: DEEP, color: '#fff', borderRadius: 20, padding: '12px 32px 14px', marginLeft: 12, fontFamily: BODY, fontWeight: 800, fontSize: 50}}>Monkeys Canopy</div>
    </div>
  );
};

// ---------- slide counter ----------
const SlideNo: React.FC<{n: number; len: number}> = ({n, len}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: f - 3, fps, config: {damping: 10, stiffness: 170}});
  const ring = interpolate(f, [3, 24], [0, 1], {...clamp, easing: out});
  return (
    <div style={{position: 'absolute', right: SAFE.right, top: SAFE.top + 20, width: 190, height: 190, opacity: interpolate(f, [len - 5, len], [1, 0], clamp), transform: `scale(${s}) rotate(${(1 - s) * -40}deg)`}}>
      <svg width={190} height={190} style={{position: 'absolute', transform: 'rotate(-90deg)'}}>
        <circle cx={95} cy={95} r={80} fill={DEEP} />
        <circle cx={95} cy={95} r={84} fill="none" stroke={SUN} strokeWidth={11} strokeLinecap="round" pathLength={1} strokeDasharray={`${(ring * n) / 3} 1`} />
      </svg>
      <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: TITLE, fontSize: 96, color: '#fff'}}>{n}</div>
    </div>
  );
};

const Guides: React.FC = () => (
  <div style={{position: 'absolute', left: 60, right: SAFE.right, top: SAFE.top, bottom: SAFE.bottom, border: '4px dashed red'}} />
);

export const Vlog: React.FC<{guides: boolean}> = ({guides}) => (
  <AbsoluteFill style={{backgroundColor: '#000'}}>
    {SHOTS.map((s, i) => <Sequence key={s.id} from={s.from} durationInFrames={s.len} premountFor={15}><Shot s={s} i={i} /></Sequence>)}
    <AbsoluteFill style={{background: 'linear-gradient(to bottom, rgba(0,0,0,.18), transparent 25%, transparent 45%, rgba(0,0,0,.3) 65%, transparent 90%)'}} />
    {LINES.map((l, i) => {
      const len = Math.round((l.end - l.at) * FPS);
      return <Sequence key={i} from={shot(l.shot).from + Math.round(l.at * FPS)} durationInFrames={len} layout="none"><Caption text={l.text} len={len} up={l.up} /></Sequence>;
    })}
    <Sequence from={shot('title').from} durationInFrames={shot('title').len}><TitleCard len={shot('title').len} /></Sequence>
    <Sequence from={shot('e3').from} durationInFrames={shot('e3').len}><TitleCard len={shot('e3').len} end /></Sequence>
    <Sequence from={shot('a1').from + 42} durationInFrames={54} layout="none"><Pin len={54} /></Sequence>
    {(['c2', 'c3', 'c4'] as const).map((id, i) => {
      const len = shot(id).len + (id === 'c4' ? shot('c5').len : 0);
      return <Sequence key={id} from={shot(id).from} durationInFrames={len} layout="none"><SlideNo n={i + 1} len={len} /></Sequence>;
    })}
    <Sequence from={shot('d4').from + 90} durationInFrames={30} layout="none"><Drops cx={620} cy={1000} n={18} r={360} /></Sequence>
    {CH_STARTS.map((s) => (
      <React.Fragment key={s.ch}>
        <Sequence from={s.from} durationInFrames={84} layout="none"><ChapterTag n={s.ch} /></Sequence>
        <Sequence from={s.from - 12} durationInFrames={WIPE} layout="none"><WaterWipe /></Sequence>
        <Sequence from={s.from - 14}><Audio src={staticFile('whoosh.wav')} volume={0.35} /></Sequence>
      </React.Fragment>
    ))}
    {guides ? <Guides /> : null}
  </AbsoluteFill>
);
