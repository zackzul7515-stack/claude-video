import React from 'react';
import '@fontsource/cinzel/700.css';
import '@fontsource/cinzel/900.css';
import '@fontsource/cormorant-garamond/600.css';
import '@fontsource/cormorant-garamond/600-italic.css';
import {AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, random, staticFile, useCurrentFrame} from 'remotion';
import {CAST, CHART, CHART_AT, CLOSE, OPEN, Person} from './data';

const GOLD = 'linear-gradient(180deg,#FFF3C4 0%,#F0C75E 42%,#B97F1E 62%,#FFE59A 100%)';
const IVORY = '#FFF9EC', MAROON = '#7D0D17', NIGHT = '#1C0508';
const HEAD = 'Cinzel, serif', TEXT = '"Cormorant Garamond", serif';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const ease = (f: number, a: number, b: number, from = 0, to = 1) => interpolate(f, [a, b], [from, to], {...clamp, easing: Easing.out(Easing.cubic)});
const goldText: React.CSSProperties = {background: GOLD, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent'};

// Pointed dome taken from the crest in the association's logo.
const DOME = 'M50 0 C56 14 100 24 100 58 L100 140 L0 140 L0 58 C0 24 44 14 50 0 Z';

const Songket: React.FC<{color: string; opacity: number; shift?: number}> = ({color, opacity, shift = 0}) => (
  <svg width="100%" height="100%" style={{position: 'absolute', inset: 0, opacity}}>
    <defs>
      <pattern id={`s${color.slice(1)}`} width="120" height="120" patternUnits="userSpaceOnUse" patternTransform={`translate(0 ${shift})`}>
        <g fill="none" stroke={color} strokeWidth="2">
          <path d="M60 0 L120 60 L60 120 L0 60 Z" /><path d="M60 14 L106 60 L60 106 L14 60 Z" strokeDasharray="5 5" />
        </g>
        <g fill={color}>
          {[0, 45, 90, 135, 180, 225, 270, 315].map((r) => <path key={r} d="M60 60 Q53 45 60 32 Q67 45 60 60" transform={`rotate(${r} 60 60)`} />)}
        </g>
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill={`url(#s${color.slice(1)})`} />
  </svg>
);

const Figure: React.FC<{p: Person; x: number; y: number; w: number}> = ({p, x, y, w}) => {
  const k = w / p.face[2];
  return <Img src={staticFile(`carta/${p.id}.webp`)} style={{position: 'absolute', left: x - p.face[0] * k, top: y - p.face[1] * k, width: p.size[0] * k, height: p.size[1] * k, maxWidth: 'none'}} />;
};

const Dust: React.FC = () => {
  const f = useCurrentFrame();
  return <>{Array.from({length: 46}, (_, i) => {
    const sp = 1 + random(`v${i}`) * 2.2, y = 1920 - ((random(`y${i}`) * 1920 + f * sp) % 1960), r = 2 + random(`r${i}`) * 5;
    return <div key={i} style={{position: 'absolute', left: random(`x${i}`) * 1080 + Math.sin(f / 40 + i) * 22, top: y, width: r, height: r, borderRadius: r, background: '#FFD978', opacity: 0.25 + 0.5 * Math.abs(Math.sin(f / 22 + i)), boxShadow: '0 0 10px #FFC94A'}} />;
  })}</>;
};

const Hall: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: `radial-gradient(circle at 50% 34%, #A3141F 0%, ${MAROON} 30%, #3D080E 66%, ${NIGHT} 100%)`}}>
      <Songket color="#E9B949" opacity={0.13} shift={f * 0.35} />
      <AbsoluteFill style={{opacity: 0.2, transform: `rotate(${f * 0.08}deg) scale(1.6)`, transformOrigin: '50% 34%', background: 'repeating-conic-gradient(from 0deg at 50% 34%, #FFD56B 0deg 5deg, transparent 5deg 18deg)', WebkitMaskImage: 'radial-gradient(circle at 50% 34%, #000 0, transparent 46%)'}} />
    </AbsoluteFill>
  );
};

const Portrait: React.FC<{p: Person & {dur: number}; i: number}> = ({p, i}) => {
  const f = useCurrentFrame();
  const side = i % 2 ? 1 : -1;
  const inn = ease(f, 0, 20), out = interpolate(f, [p.dur - 8, p.dur], [1, 0], clamp);
  const longest = Math.max(...p.name.map((n) => n.length));
  const size = Math.min(112, 840 / (longest * 0.8));
  const top = p.name.length > 1 ? 1100 : 1150;
  return (
    <AbsoluteFill style={{opacity: out}}>
      <svg viewBox="-3 -3 106 146" style={{position: 'absolute', left: 130, top: 190, width: 820, height: 1130, opacity: inn, transform: `scale(${0.92 + 0.08 * inn})`, WebkitMaskImage: 'linear-gradient(#000 55%, transparent 84%)'}}>
        <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFF0B8" /><stop offset=".5" stopColor="#C98F2B" /><stop offset="1" stopColor="#FFE08A" /></linearGradient></defs>
        <path d={DOME} fill="#4A070D" fillOpacity=".55" stroke="url(#g)" strokeWidth="1.5" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - ease(f, 0, 30)} />
        <path d={DOME} fill="none" stroke="#F0C75E" strokeWidth=".4" transform="translate(4 6) scale(.92)" opacity={inn} />
      </svg>
      <AbsoluteFill style={{opacity: ease(f, 2, 14), transform: `translateX(${side * (1 - ease(f, 2, 24)) * 170}px) scale(${interpolate(f, [0, p.dur], [1, 1.05])})`, transformOrigin: '50% 45%', WebkitMaskImage: `linear-gradient(#000 ${top - 170}px, transparent ${top + 20}px)`}}>
        <div style={{position: 'absolute', inset: 0, filter: 'drop-shadow(0 0 26px rgba(255,205,96,.45))'}}><Figure p={p} x={540} y={670} w={250 * (p.zoom ?? 1)} /></div>
      </AbsoluteFill>
      <div style={{position: 'absolute', left: 90, right: 90, top, textAlign: 'center'}}>
        <div style={{fontFamily: HEAD, fontWeight: 700, fontSize: 42, letterSpacing: 3, color: '#FFE3A0', opacity: ease(f, 8, 18), textTransform: 'uppercase', textShadow: '0 2px 12px #000'}}>{p.role}</div>
        <div style={{height: 3, margin: '14px auto 10px', width: 640 * ease(f, 10, 30), background: 'linear-gradient(90deg,transparent,#F4CC68,transparent)'}} />
        {p.name.map((n, k) => {
          const e = ease(f, 14 + k * 5, 28 + k * 5);
          return <div key={n} style={{filter: 'drop-shadow(0 5px 8px rgba(0,0,0,.65))', opacity: e, transform: `translateY(${(1 - e) * 36}px)`}}><div style={{...goldText, fontFamily: HEAD, fontWeight: 900, fontSize: size, lineHeight: 1.12, textTransform: 'uppercase', whiteSpace: 'nowrap'}}>{n}</div></div>;
        })}
        <div style={{fontFamily: TEXT, fontStyle: 'italic', fontWeight: 600, fontSize: 50, color: IVORY, marginTop: 14, opacity: ease(f, 26, 40), textShadow: '0 2px 10px #000'}}>{p.line}</div>
      </div>
    </AbsoluteFill>
  );
};

const Sweep: React.FC = () => {
  const f = useCurrentFrame();
  return <div style={{position: 'absolute', top: -300, height: 2520, width: 420, left: interpolate(f, [0, 18], [-700, 1300]), transform: 'rotate(14deg)', background: 'linear-gradient(90deg,transparent,rgba(255,214,110,.75),#FFF6D5,rgba(255,214,110,.75),transparent)', mixBlendMode: 'screen'}} />;
};

const Paper: React.FC = () => (
  <AbsoluteFill style={{background: IVORY}}>
    <Songket color="#C9982F" opacity={0.12} />
    <div style={{position: 'absolute', inset: 26, border: '6px solid #C9982F'}} />
    <div style={{position: 'absolute', inset: 40, border: `2px solid ${MAROON}`}} />
  </AbsoluteFill>
);
// Blend, scale and opacity stay on the image itself: a wrapper would isolate it and show its white box.
const Logo: React.FC<{w: number; top: number; scale?: number; opacity?: number}> = ({w, top, scale = 1, opacity = 1}) => <Img src={staticFile('carta/logo.webp')} style={{position: 'absolute', width: w, left: 540 - w / 2, top, opacity, transform: `scale(${scale})`, mixBlendMode: 'multiply'}} />;

const Opening: React.FC = () => {
  const f = useCurrentFrame();
  const open = ease(f, 6, 44);
  return (
    <AbsoluteFill>
      <Paper />
      <Logo w={940} top={560} scale={1.12 - 0.12 * ease(f, 6, 60)} />
      <div style={{position: 'absolute', left: 90, right: 90, top: 1120, textAlign: 'center', opacity: ease(f, 48, 66), transform: `translateY(${(1 - ease(f, 48, 66)) * 30}px)`}}>
        <div style={{fontFamily: HEAD, fontWeight: 900, fontSize: 82, lineHeight: 1.15, color: MAROON}}>CARTA<br />ORGANISASI</div>
      </div>
      {[-1, 1].map((s) => (
        <div key={s} style={{position: 'absolute', top: 0, bottom: 0, width: 541, left: s < 0 ? 0 : 539, transform: `translateX(${s * open * 580}px)`, background: `linear-gradient(${s < 0 ? 90 : 270}deg,${NIGHT},${MAROON})`, borderRight: s < 0 ? '7px solid #E9BC55' : undefined, borderLeft: s > 0 ? '7px solid #E9BC55' : undefined, overflow: 'hidden'}}><Songket color="#E9B949" opacity={0.3} /></div>
      ))}
    </AbsoluteFill>
  );
};

// ---- final chart ----
const by = (id: string) => CAST.find((p) => p.id === id)!;
type Card = {id: string; x: number; y: number; w: number; h: number; at: number};
const CARDS: Card[] = [
  {id: 'fadil', x: 540, y: 372, w: 250, h: 270, at: 14},
  {id: 'poyie', x: 300, y: 748, w: 216, h: 230, at: 36}, {id: 'jemi', x: 780, y: 748, w: 216, h: 230, at: 45},
  {id: 'emie', x: 300, y: 1084, w: 216, h: 230, at: 72}, {id: 'fendi', x: 780, y: 1084, w: 216, h: 230, at: 81},
  ...['raden', 'ajea', 'amran', 'man'].map((id, i) => ({id, x: 180 + i * 240, y: 1450, w: 196, h: 212, at: 108 + i * 9})),
];
const LINES: [string, number][] = [
  ['M540 740 V1418', 30], ['M408 880 H672', 34], ['M408 1216 H672', 70], ['M180 1446 V1418 H900 V1446 M420 1418 V1446 M660 1418 V1446', 104],
];
const Chart: React.FC<{still?: boolean}> = ({still}) => {
  const frame = useCurrentFrame();
  const f = still ? 999 : frame;
  return (
    <AbsoluteFill>
      <Paper />
      <Logo w={490} top={54} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 312, textAlign: 'center', fontFamily: HEAD, fontWeight: 900, fontSize: 50, color: MAROON}}>CARTA ORGANISASI</div>
      <AbsoluteFill style={{transform: 'translateY(40px)'}}>
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
        {LINES.map(([d, at]) => <path key={d} d={d} fill="none" stroke="#B98524" strokeWidth={5} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - ease(f, at, at + 22)} opacity={f < at ? 0 : 1} />)}
      </svg>
      {CARDS.map((c) => {
        const p = by(c.id), e = ease(f, c.at, c.at + 16), big = c.id === 'fadil', ajk = c.y > 1400;
        const nameSize = big ? 44 : ajk ? 25 : 32, plate = ajk ? 236 : big ? 420 : 400;
        return (
          <div key={c.id} style={{position: 'absolute', left: c.x - plate / 2, top: c.y, width: plate, opacity: e, transform: `translateY(${(1 - e) * 40}px) scale(${0.9 + 0.1 * e})`}}>
            <div style={{position: 'relative', margin: '0 auto', width: c.w, height: c.h, overflow: 'hidden', border: '5px solid #D9A83F', borderRadius: `${c.w / 2}px ${c.w / 2}px 12px 12px`, boxSizing: 'border-box', background: `radial-gradient(circle at 50% 35%, #B51A26, ${MAROON} 55%, #3D080E)`}}>
              <Figure p={p} x={c.w / 2 - 5} y={c.h * 0.54} w={c.w * 0.37} />
            </div>
            <div style={{position: 'relative', marginTop: -12, background: `linear-gradient(180deg,#96121D,#5E0811)`, border: '3px solid #D9A83F', borderRadius: 10, textAlign: 'center', padding: ajk ? '6px 2px 8px' : '6px 4px 8px', boxSizing: 'border-box'}}>
              <div style={{fontFamily: HEAD, fontWeight: 700, fontSize: ajk ? 24 : big ? 28 : 23, color: '#FFDF94', textTransform: 'uppercase'}}>{ajk ? 'AJK' : p.role}</div>
              <div style={{fontFamily: HEAD, fontWeight: 900, fontSize: nameSize, lineHeight: 1.12, color: '#fff', textTransform: 'uppercase', whiteSpace: 'nowrap'}}>{p.name.join(' ')}</div>
            </div>
          </div>
        );
      })}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const Close: React.FC = () => {
  const f = useCurrentFrame();
  return <AbsoluteFill><Paper /><Logo w={960} top={660} opacity={ease(f, 0, 16)} scale={interpolate(f, [0, CLOSE], [0.95, 1.02])} /><AbsoluteFill style={{background: '#000', opacity: interpolate(f, [CLOSE - 24, CLOSE - 2], [0, 1], clamp)}} /></AbsoluteFill>;
};

export const CartaStill: React.FC = () => <Chart still />;
export const Carta: React.FC = () => (
  <AbsoluteFill style={{background: NIGHT}}>
    <Audio src={staticFile('carta/music.mp3')} />
    <Sequence from={OPEN - 4} durationInFrames={CHART_AT - OPEN + 8}><Hall /><Dust /></Sequence>
    <Sequence durationInFrames={OPEN}><Opening /></Sequence>
    {CAST.map((p, i) => <Sequence key={p.id} from={p.from} durationInFrames={p.dur}><Portrait p={p} i={i} /></Sequence>)}
    <Sequence from={CHART_AT} durationInFrames={CHART}><Chart /></Sequence>
    <Sequence from={CHART_AT + CHART} durationInFrames={CLOSE}><Close /></Sequence>
    {[...CAST.map((p) => p.from), CHART_AT, CHART_AT + CHART].map((t) => <Sequence key={t} from={t - 9} durationInFrames={18}><Sweep /></Sequence>)}
  </AbsoluteFill>
);
