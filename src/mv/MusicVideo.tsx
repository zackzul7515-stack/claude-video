import React from 'react';
import '@fontsource/anton/400.css';
import '@fontsource/yellowtail/400.css';
import {AbsoluteFill, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {Doodle, SpeedLines} from './Doodles';
import {Fire, Script, Tag} from './Text';
import {HEAD, K, SAFE, at, rnd, tl} from './lib';

const cl = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const shotAt = (f: number) => tl.shots.reduce((a, s, i) => (f >= s.f ? i : a), 0);
const SPLITS = tl.shots.filter((s) => Array.isArray(s.cam));
const END = at(231.6);

/* transition style per cut: every 4th is loud, the rest stay clean so the performance reads */
type Fx = 'none' | 'flash' | 'leak' | 'glitch';
const fxOf = (i: number): Fx => {
  if (i === 0) return 'none';
  const s = tl.shots[i];
  if (Array.isArray(s.cam) || s.sec !== tl.shots[i - 1].sec) return 'flash';
  return (['none', 'none', 'leak', 'none', 'glitch', 'none', 'leak', 'none'] as Fx[])[i % 8];
};

const Footage: React.FC<{base: string}> = ({base}) => {
  const f = useCurrentFrame();
  const i = shotAt(f);
  const s = tl.shots[i];
  const k = f - s.f;
  const fx = fxOf(i);
  const split = Array.isArray(s.cam);
  const drift = interpolate(k, [0, s.n], i % 2 ? [1, 1.05] : [1.05, 1]);
  const scale = split ? 1 : drift; // slow continuous push only, nothing on the beat
  const src = staticFile(base);
  const gl = fx === 'glitch' && k < 5;
  return (
    <AbsoluteFill style={{transform: `scale(${scale})`}}>
      <OffthreadVideo src={src} />
      {gl
        ? [0, 1, 2, 3].map((n) => {
            const y = rnd(n + f * 9) * 85;
            return (
              <AbsoluteFill key={n} style={{clipPath: `inset(${y}% 0 ${Math.max(0, 94 - y - rnd(n * 5 + f) * 9)}% 0)`, transform: `translateX(${(rnd(n * 3 + f) - 0.5) * 170}px)`, filter: `hue-rotate(${n % 2 ? 40 : -40}deg) saturate(1.7)`}}>
                <OffthreadVideo muted src={src} />
              </AbsoluteFill>
            );
          })
        : null}
    </AbsoluteFill>
  );
};

const Transitions: React.FC = () => {
  const f = useCurrentFrame();
  const i = shotAt(f);
  const k = f - tl.shots[i].f;
  const fx = fxOf(i);
  if (fx === 'flash' && k < 7) return <AbsoluteFill style={{background: K.cream, opacity: interpolate(k, [0, 7], [0.85, 0], cl)}} />;
  if (fx === 'leak' && k < 16) {
    const x = interpolate(k, [0, 16], [i % 4 ? -10 : 110, i % 4 ? 70 : 30]);
    return <AbsoluteFill style={{mixBlendMode: 'screen', opacity: interpolate(k, [0, 2, 16], [0.75, 0.9, 0], cl), background: `radial-gradient(60% 75% at ${x}% 35%, rgba(255,170,60,.95), rgba(255,90,20,.55) 45%, rgba(0,0,0,0) 75%), radial-gradient(45% 50% at ${100 - x}% 85%, rgba(31,169,166,.6), rgba(0,0,0,0) 70%)`}} />;
  }
  return null;
};

const Film: React.FC = () => {
  const f = useCurrentFrame();
  const g = Math.floor(f / 2);
  return (
    <>
      <AbsoluteFill style={{background: 'radial-gradient(78% 68% at 50% 46%, rgba(0,0,0,0) 55%, rgba(4,20,22,.28) 100%)'}} />
      <AbsoluteFill style={{backgroundImage: `url(${staticFile('grain.png')})`, backgroundPosition: `${Math.floor(rnd(g) * 1024)}px ${Math.floor(rnd(g + 9) * 1024)}px`, mixBlendMode: 'overlay', opacity: 0.16}} />
    </>
  );
};

const Center: React.FC<{y: number; children: React.ReactNode}> = ({y, children}) => (
  <div style={{position: 'absolute', left: SAFE.x0, width: SAFE.x1 - SAFE.x0, top: y, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>{children}</div>
);

const Title: React.FC<{dur: number; y: number; end?: boolean}> = ({dur, y, end}) => (
  <Center y={y}>
    <Script size={end ? 104 : 88} delay={end ? 6 : 2} out={dur - 6}>{end ? 'di Duson Coffee' : 'Duson Coffee'}</Script>
    <div style={{display: 'flex', alignItems: 'center', gap: 8, marginTop: -14}}>
      <Fire size={196} delay={end ? 10 : 6} out={dur - 6}>ABE</Fire>
      <Fire size={110} delay={end ? 14 : 11} out={dur - 6}>&</Fire>
      <Fire size={196} delay={end ? 17 : 15} out={dur - 6}>ADIK</Fire>
    </div>
  </Center>
);

/* split screen = one "round" of the argument, both takes in sync */
const Round: React.FC<{n: number; dur: number}> = ({n, dur}) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [0, 6], [0, 1], {...cl, easing: (t) => 1 - (1 - t) ** 3});
  return (
    <>
      <div style={{position: 'absolute', top: 952 + 8 - 74, left: 0, width: 1080, height: 148, background: K.ink, borderTop: `8px solid ${K.cream}`, borderBottom: `8px solid ${K.cream}`, transform: `rotate(-3deg) scaleX(${p * 1.1})`}} />
      <Center y={850}>
        <div style={{transform: 'rotate(-3deg)'}}>
          <Fire size={186} delay={3} out={dur - 5}>{`ROUND ${n}`}</Fire>
        </div>
      </Center>
    </>
  );
};

const Lyric: React.FC<{words: {t: string; at: number; size: number}[]; end: number; from: number; y: number}> = ({words, end, from, y}) => (
  <Center y={y}>
    {words.map((w, i) => (
      <div key={i} style={{marginTop: i ? -w.size * 0.17 : 0, marginLeft: (i % 2 ? 1 : -1) * 24}}>
        <Fire size={w.size} delay={at(w.at) - from} out={at(end) - from - 5}>{w.t}</Fire>
      </div>
    ))}
  </Center>
);

const S: React.FC<{a: number; b: number; children: React.ReactNode}> = ({a, b, children}) => (
  <Sequence from={at(a)} durationInFrames={at(b) - at(a)}>{children}</Sequence>
);

const TAGS: {name: string; a: number; b: number; side: 'l' | 'r'}[] = [
  {name: 'ADIK', a: 5.5, b: 8.6, side: 'l'},
  {name: 'ABE', a: 33.2, b: 37.0, side: 'r'},
  {name: 'ADIK', a: 64.7, b: 69.4, side: 'l'},
  {name: 'ABE', a: 98.7, b: 103.7, side: 'r'},
  {name: 'ABE', a: 200.3, b: 204.0, side: 'r'},
];

/* every on-screen word; off by default, set the `text` prop to bring it back */
const Words: React.FC = () => (
  <>
    {SPLITS.map((s, i) => (
      <Sequence key={s.f} from={s.f} durationInFrames={s.n}><Round n={i + 1} dur={s.n} /></Sequence>
    ))}
    {TAGS.map((t) => (
      <S key={t.a} a={t.a} b={t.b}><Tag name={t.name} side={t.side} from={at(t.a)} dur={at(t.b) - at(t.a)} /></S>
    ))}
    <Sequence durationInFrames={at(5.2)}><Title dur={at(5.2)} y={1075} /></Sequence>
    {/* only sung lines that independent Whisper passes agree on */}
    <S a={8.7} b={12.4}><Lyric from={at(8.7)} end={12.4} y={1085} words={[{t: 'ADIK NAK TAHU', at: 8.78, size: 116}, {t: 'CERITA!', at: 10.5, size: 164}]} /></S>
    <S a={70.4} b={74.6}><Lyric from={at(70.4)} end={74.6} y={1065} words={[{t: 'JANGE', at: 70.5, size: 104}, {t: 'JANGE', at: 71.2, size: 118}, {t: 'JANGE!', at: 72.2, size: 140}]} /></S>
  </>
);

export const MusicVideo: React.FC<{guides: boolean; base: string; text: boolean}> = ({guides, base, text}) => (
  <AbsoluteFill style={{background: '#000'}}>
    <Footage base={base} />
    <Film />
    <Transitions />
    {text ? <Words /> : null}
    <Graphics />
    <Sequence from={END} durationInFrames={tl.frames - END}><EndCard text={text} dur={tl.frames - END} /></Sequence>
    {guides ? <div style={{position: 'absolute', left: SAFE.x0, top: SAFE.y0, width: SAFE.x1 - SAFE.x0, height: SAFE.y1 - SAFE.y0, outline: '4px dashed cyan', fontFamily: HEAD}} /> : null}
  </AbsoluteFill>
);

type D = {a: number; b: number; el: React.ComponentProps<typeof Doodle>['kind']; x: number; y: number; s?: number; r?: number; c?: string};
const DOODLES: D[] = [
  {a: 21.2, b: 23.0, el: 'zig', x: 640, y: 420, s: 1.2, r: 12},
  {a: 26.4, b: 29.2, el: 'swirl', x: 720, y: 420, s: 1.1, c: K.cream},
  {a: 39.7, b: 41.9, el: 'burst', x: 330, y: 340, s: 1.2, r: -20},
  {a: 47.2, b: 49.4, el: 'sweat', x: 170, y: 420, c: '#7FE3E0'},
  {a: 57.3, b: 59.5, el: 'swirl', x: 160, y: 420, c: K.cream},
  {a: 62.4, b: 64.5, el: 'bolt', x: 480, y: 330, s: 1.2, r: 8},
  {a: 77.5, b: 79.6, el: 'zig', x: 690, y: 420, s: 1.2, r: 10},
  {a: 82.5, b: 84.6, el: 'bolt', x: 160, y: 380, s: 1.2, r: -10},
  {a: 94.0, b: 96.0, el: 'sweat', x: 700, y: 430, c: '#7FE3E0'},
  {a: 106.4, b: 108.7, el: 'burst', x: 180, y: 380, s: 1.2, r: -15},
  {a: 116.5, b: 118.6, el: 'heart', x: 440, y: 330, s: 1.2, c: K.red},
  {a: 210.4, b: 212.5, el: 'bolt', x: 480, y: 330, s: 1.2, r: 8},
  {a: 222.9, b: 225.2, el: 'burst', x: 180, y: 380, s: 1.2, r: -15},
  {a: 227.9, b: 230.1, el: 'heart', x: 440, y: 320, s: 1.3, c: K.red},
];
const LINES: [number, number][] = [[20.7, 22.0], [39.6, 40.9], [72.3, 74.0], [113.9, 115.2], [210.3, 211.6]];

const Graphics: React.FC = () => (
  <>
    {LINES.map(([a, b]) => <S key={a} a={a} b={b}><SpeedLines dur={at(b) - at(a)} /></S>)}
    {DOODLES.map((d, i) => <S key={d.a} a={d.a} b={d.b}><Doodle kind={d.el} x={d.x} y={d.y} s={d.s} rot={d.r} color={d.c} dur={at(d.b) - at(d.a)} seed={i + 1} /></S>)}
  </>
);

const EndCard: React.FC<{dur: number; text: boolean}> = ({dur, text}) => {
  const f = useCurrentFrame();
  return (
    <>
      {text ? <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(6,40,42,.15), rgba(6,40,42,.75))', opacity: interpolate(f, [0, 10], [0, 1], cl)}} /> : null}
      {text ? <Title end dur={dur + 20} y={760} /> : null}
      <AbsoluteFill style={{background: '#000', opacity: interpolate(f, [dur - 12, dur - 1], [0, 1], cl)}} />
    </>
  );
};
