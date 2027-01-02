import React from 'react';
import '@fontsource/anton/400.css';
import '@fontsource/montserrat/700.css';
import '@fontsource/montserrat/800.css';
import '@fontsource/montserrat/900.css';
import {AbsoluteFill, Audio, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {Captions} from '../Captions';
import type {Timeline} from '../data';
import {Check, Pin, Sfx, Stamp, useIn, useOut} from '../Graphics';
import {BODY, C, HEAD, SAFE} from '../theme';
import labels from './labels.json';
import raw from './timeline.json';

const T = raw as Timeline;
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const seg = (id: string) => {
  const s = T.segments.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown segment ${id}`);
  return {from: s.from_, dur: s.dur, end: s.from_ + s.dur};
};
const wordAt = (id: string, w: string, nth = 0) => {
  const m = T.words.filter((x) => x.seg === id && x.t.toLowerCase().startsWith(w))[nth];
  if (!m) throw new Error(`Word ${w} not in ${id}`);
  return Math.round(m.s * T.fps);
};
const span = (a: string, b = a) => ({from: seg(a).from, durationInFrames: seg(b).end - seg(a).from});
const since = (id: string, w: string, end = id) => ({from: wordAt(id, w), durationInFrames: seg(end).end - wordAt(id, w)});
/** Length of one beat of the menu song, in frames. */
const BEAT = 0.44424 * T.fps;
const onBeat = (n: number) => Math.round(n * BEAT);
const box: React.CSSProperties = {position: 'absolute', left: 120, width: 840};

/* ---------- hook ---------- */
const Bar: React.FC<{children: string; at: number; bg: string; fg: string; size: number; dir: 1 | -1}> = ({children, at, bg, fg, size, dir}) => {
  const p = useIn(at);
  return <div style={{display: 'inline-block', background: bg, color: fg, fontSize: size, lineHeight: 1.15, padding: '4px 34px 14px', marginBottom: 6, whiteSpace: 'nowrap', transform: `translateX(${(1 - p) * 1000 * dir}px) rotate(-2deg)`}}>{children}</div>;
};
const headline: React.CSSProperties = {...box, top: 280, textAlign: 'center', fontFamily: HEAD, textTransform: 'uppercase'};
const HookChase: React.FC = () => (
  <div style={headline}>
    {/* first line is already on screen at frame 0 so the cover frame reads */}
    <Bar at={-20} bg={C.red} fg="#fff" size={78} dir={-1}>Nak cari makan…</Bar><br />
    <Bar at={7} bg={C.yellow} fg="#111" size={122} dir={1}>Dia lari?!</Bar>
    <Sfx n="whoosh" /><Sfx n="stamp" at={7} v={0.35} />
  </div>
);
/* ---------- story ---------- */
const Tag: React.FC<{top?: number; children: React.ReactNode}> = ({top = 300, children}) => {
  const a = useIn(), o = useOut(6);
  return (
    <div style={{...box, top, display: 'flex', justifyContent: 'center', opacity: 1 - o}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 16, background: C.cream, color: C.dark, borderRadius: 60, padding: '12px 40px 16px 30px', fontFamily: HEAD, fontSize: 64, lineHeight: 1.15, whiteSpace: 'nowrap', transform: `scale(${a})`, boxShadow: '0 12px 30px rgba(0,0,0,.35)'}}>{children}</div>
      <Sfx n="pop" v={0.35} />
    </div>
  );
};
const Title: React.FC = () => {
  const f = useCurrentFrame();
  const a = useIn(3, 11), b = useIn(14), c = useIn(22), o = useOut(6);
  return (
    <AbsoluteFill style={{background: `rgba(5,30,20,${0.55 * (1 - o)})`}}>
      <div style={{...box, top: 600, textAlign: 'center', opacity: 1 - o}}>
        <div style={{fontFamily: HEAD, fontSize: 210, lineHeight: 1.08, color: '#fff', transform: `scale(${interpolate(a, [0, 1], [1.6, 1])})`, opacity: Math.min(1, a * 1.5), textShadow: '0 14px 40px rgba(0,0,0,.6)'}}>NASI<br />PAK MAN</div>
        <div style={{height: 12, width: 620 * b, background: C.yellow, margin: '22px auto', borderRadius: 6}} />
        <div style={{fontFamily: BODY, fontWeight: 800, fontSize: 46, color: '#fff', opacity: c, transform: `translateY(${(1 - c) * 30}px)`}}>Masakan Kelantan</div>
      </div>
      <Sfx n="whoosh" /><Sfx n="stamp" at={5} v={0.4} /><Sfx n="ding" at={22} v={0.12} />
      {f < 5 ? <AbsoluteFill style={{background: '#fff', opacity: 1 - f / 5}} /> : null}
    </AbsoluteFill>
  );
};

/* ---------- food ---------- */
const DISHES: [string, string, string][] = [
  ['d1', 'Laksam', 'Menu signature'],
  ['d2', 'Nasi Kerabu', 'Ayam percik + daging bakar'],
  ['d3', 'Nasi Fusion', '3 jenis nasi dalam 1 hidangan'],
  ['d4', 'Nasi Lemak', 'Dengan ayam berempah'],
  ['d5', 'Nasi Dagang Sambal', 'Dengan ikan tongkol'],
  ['d6', 'Nasi Dagang Gulai', 'Pilih ayam atau ikan'],
  ['d7', 'Nasi Kak Wok', 'Ayam goreng, gulai + sambal'],
  ['d8', 'Nasi Pak Man', 'Sempena nama kedai'],
];
const Dish: React.FC<{no: number; name: string; sub?: string}> = ({no, name, sub}) => {
  const a = useIn(), b = useIn(4), o = useOut(6);
  return (
    <div style={{...box, top: 262, display: 'flex', alignItems: 'stretch', transform: `translateX(${-1000 * o}px)`}}>
      <div style={{width: 140, flexShrink: 0, background: C.yellow, color: '#111', fontFamily: HEAD, fontSize: 104, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '22px 0 0 22px', transform: `scale(${a})`, zIndex: 1}}>{no}</div>
      <div style={{overflow: 'hidden', borderRadius: '0 22px 22px 0'}}>
        <div style={{background: C.green, padding: '14px 36px 18px 28px', transform: `translateX(${(b - 1) * 105}%)`}}>
          <div style={{fontFamily: HEAD, textTransform: 'uppercase', fontSize: 80, lineHeight: 1.15, color: '#fff', whiteSpace: 'nowrap'}}>
            {name.split(' ').map((w, i) => <Pop key={i} at={8 + i * 5}>{w}</Pop>)}
          </div>
          {sub ? <div style={{fontFamily: BODY, fontWeight: 700, fontSize: 38, color: C.cream, whiteSpace: 'nowrap'}}>{sub}</div> : null}
        </div>
      </div>
      <Sfx n="whoosh" v={0.22} />
    </div>
  );
};
const Pop: React.FC<{at: number; children: string}> = ({at, children}) => {
  const p = useIn(at, 12);
  const f = useCurrentFrame();
  return <span style={{display: 'inline-block', marginRight: 20, transform: `scale(${interpolate(p, [0, 1], [0.5, 1])})`, opacity: Math.min(1, p * 1.6), color: f >= at && f < at + 6 ? C.yellow : '#fff'}}>{children}</span>;
};
type Label = (typeof labels)['d1'][number];
const Callout: React.FC<{l: Label; order: number}> = ({l, order}) => {
  const f = useCurrentFrame();
  // short shots bring their labels in twice as fast
  const at = l.at + onBeat(1 + order * (l.end - l.at < 60 ? 0.5 : 1));
  const p = useIn(at, 13), line = useIn(at + 3, 20);
  const last = l.end - 5;
  if (f < at || f >= l.end) return null;
  const [x, y] = l.path[Math.min(f - l.at, l.path.length - 1)];
  const w = l.text.length * 25 + 60;
  const lx = l.side === 'L' ? 130 + w / 2 : 950 - w / 2;
  const ly = l.y + (y > l.y ? 30 : -30);
  const ex = x + (lx - x) * line, ey = y + (ly - y) * line;
  const o = interpolate(f, [last, l.end], [1, 0], clamp);
  return (
    <AbsoluteFill style={{opacity: o}}>
      <svg width={1080} height={1920} style={{position: 'absolute'}}>
        <line x1={x} y1={y} x2={ex} y2={ey} stroke="#111" strokeOpacity={0.45} strokeWidth={11} strokeLinecap="round" />
        <line x1={x} y1={y} x2={ex} y2={ey} stroke="#fff" strokeWidth={6} strokeLinecap="round" />
        <circle cx={x} cy={y} r={20 * p} fill={C.yellow} stroke="#fff" strokeWidth={7} />
        <circle cx={x} cy={y} r={20 + 34 * (((f - at) % 24) / 24)} fill="none" stroke={C.yellow} strokeWidth={5} opacity={1 - ((f - at) % 24) / 24} />
      </svg>
      <div style={{position: 'absolute', top: l.y - 40, height: 80, width: w, left: lx - w / 2, display: 'flex', alignItems: 'center', justifyContent: 'center', background: C.cream, color: C.dark, borderRadius: 40, fontFamily: BODY, fontWeight: 900, fontSize: 40, whiteSpace: 'nowrap', transform: `scale(${p})`, boxShadow: '0 10px 26px rgba(0,0,0,.4)'}}>{l.text}</div>
      <Sequence from={at}><Audio src={staticFile('pop.wav')} volume={0.3} /></Sequence>
    </AbsoluteFill>
  );
};
const Food: React.FC<{id: string; no: number; name: string; sub: string; namesOnly: boolean}> = ({id, no, name, sub, namesOnly}) => {
  const f = useCurrentFrame();
  const all = labels[id as keyof typeof labels] as Label[];
  return (
    <>
      {namesOnly ? null : all.map((l, i) => <Callout key={i} l={l} order={all.slice(0, i).filter((q) => q.at === l.at).length} />)}
      <Dish no={no} name={name} sub={namesOnly ? undefined : sub} />
      {f < 4 ? <AbsoluteFill style={{background: '#fff', opacity: 0.55 * (1 - f / 4)}} /> : null}
    </>
  );
};

/* ---------- end ---------- */
const Row: React.FC<{k: string; t: string; at: number}> = ({k, t, at}) => {
  const p = useIn(at);
  return (
    <div style={{display: 'flex', alignItems: 'center', gap: 22, padding: '16px 0', opacity: p, transform: `translateX(${(1 - p) * -60}px)`}}>
      <span style={{width: 66, height: 66, borderRadius: 33, background: '#1E9E58', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}><Check size={44} /></span>
      <div style={{fontFamily: BODY, fontWeight: 700, fontSize: 38, color: '#56705F', width: 170, flexShrink: 0}}>{k}</div>
      <div style={{fontFamily: BODY, fontWeight: 900, fontSize: 42, color: C.dark, whiteSpace: 'nowrap'}}>{t}</div>
      <Sfx n="pop" at={at} v={0.35} />
    </div>
  );
};
const End: React.FC = () => {
  const a = useIn(2), c = useIn(onBeat(4), 10);
  return (
    <AbsoluteFill style={{background: 'rgba(5,30,20,.62)'}}>
      <div style={{...box, top: 400}}>
        <div style={{textAlign: 'center', fontFamily: HEAD, fontSize: 128, color: C.yellow, lineHeight: 1.1, transform: `scale(${a})`}}>NASI PAK MAN</div>
        <div style={{background: C.cream, borderRadius: 34, padding: '18px 36px', marginTop: 20, transform: `translateY(${(1 - a) * 200}px)`, opacity: a}}>
          <Row k="Lokasi" t="Kota Damansara" at={onBeat(1)} />
          <Row k="Buka" t="Isnin – Ahad" at={onBeat(2)} />
          <Row k="Masa" t="8 pagi – 5 petang" at={onBeat(3)} />
        </div>
        <div style={{textAlign: 'center', marginTop: 36, transform: `scale(${c})`}}>
          <div style={{display: 'inline-block', background: C.red, borderRadius: 26, padding: '14px 40px 22px', fontFamily: HEAD, color: '#fff', fontSize: 62, whiteSpace: 'nowrap', lineHeight: 1.2}}>NOMBOR BERAPA KORANG NAK?<br /><span style={{color: C.yellow}}>KOMEN 1 – 8</span></div>
        </div>
      </div>
      <Sfx n="whoosh" /><Sfx n="stamp" at={onBeat(4)} v={0.35} />
    </AbsoluteFill>
  );
};

/* ---------- music: 640-frame loop, up to the title card; then the supplied song to the end ---------- */
const LOOP = 640;
const Music: React.FC = () => {
  const drop = seg('title').from;
  const at = (id: string) => seg(id).from;
  const starts: number[] = [];
  for (let s = drop - LOOP * Math.ceil(drop / LOOP); s < drop; s += LOOP) starts.push(s);
  const vol = (f: number) => interpolate(f, [0, at('bukan') + 12, at('bukan') + 30, drop - 12, drop], [0, 0, 0.09, 0.09, 0], clamp);
  return <>{starts.map((s) => <Sequence key={s} from={s} durationInFrames={Math.min(LOOP, drop - s)}><Audio src={staticFile('music.wav')} volume={(f) => vol(f + s)} /></Sequence>)}
    {/* +1 frame: measured onsets sat about a frame ahead of the cuts */}
    <Sequence from={drop + 1}><Audio src={staticFile('lagu-menu.m4a')} volume={(f) => interpolate(f, [0, 3, T.frames - drop - 45, T.frames - drop - 2], [0, 0.85, 0.85, 0], clamp)} /></Sequence>
  </>;
};

/** Tension bed under the chase; its build-up always ends on the boom at `to`. */
const BED = 120;
const Tension: React.FC<{from: number; to: number}> = ({from, to}) => (
  <>
    <Sequence from={from} durationInFrames={to - from}><Audio src={staticFile('suspense.wav')} startFrom={Math.max(0, BED - (to - from))} volume={(f) => interpolate(f, [0, 5], [0, 0.42], clamp)} /></Sequence>
    <Sequence from={to}><Audio src={staticFile('boom.wav')} volume={0.5} /></Sequence>
  </>
);
const Suspense: React.FC = () => (
  <>
    <Tension from={0} to={seg('hook').end} />
    <Tension from={wordAt('open', 'eh')} to={seg('bukan').from} />
  </>
);

export const Kejar: React.FC<{guides: boolean; range?: [number, number]; namesOnly?: boolean}> = ({guides, range = [0, T.frames], namesOnly = false}) => {
  const f = useCurrentFrame();
  const s = T.segments.find((x) => f >= x.from_ && f < x.from_ + x.dur) ?? T.segments[0];
  // dishes stay unscaled so the tracked pointers sit exactly on the food
  const push = /^d\d$/.test(s.id) ? 1 : interpolate(f, [s.from_, s.from_ + s.dur], [1, 1.045]);
  const punch = [wordAt('open', 'eh'), wordAt('hambat', 'hambat'), wordAt('kelate', 'hambat')].reduce((a, p) => a + (f >= p ? 0.09 * Math.exp(-(f - p) / 6) : 0), 0);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <AbsoluteFill style={{transform: `scale(${push + punch})`}}><OffthreadVideo src={staticFile('kejar-base.mp4')} /></AbsoluteFill>
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,.25) 0%, rgba(0,0,0,0) 26%, rgba(0,0,0,0) 60%, rgba(0,0,0,.3) 100%)'}} />
      <div style={{...box, top: 238, height: 8, borderRadius: 4, background: 'rgba(255,255,255,.35)', overflow: 'hidden'}}>
        <div style={{height: '100%', width: `${((f - range[0]) / (range[1] - range[0])) * 100}%`, background: C.yellow}} />
      </div>
      <Music />
      <Suspense />
      {/* reaction sound in the short gap right after "Hambat?" */}
      <Sequence from={seg('kelate').from + 15}><Audio src={staticFile('arkk.wav')} volume={0.85} /></Sequence>
      <Sequence {...span('hook')}><HookChase /></Sequence>
      <Sequence {...span('kejar')}><Stamp text="KEJAR DIA!" /></Sequence>
      <Sequence {...since('kelate', 'kelantan', 'kelate')}><Stamp text="ORANG KELANTAN!" color={C.green} /></Sequence>
      <Sequence {...since('mana', 'kota', 'strand')}><Tag><Pin />KOTA DAMANSARA</Tag></Sequence>
      <Sequence {...since('mari', 'mari')}><Stamp text="JOM MAKAN!" /></Sequence>
      <Sequence {...span('title')}><Title /></Sequence>
      <Sequence {...span('menu')}><Tag top={1290}>JOM TENGOK MENU DIA</Tag></Sequence>
      {DISHES.map(([id, name, sub], i) => <Sequence key={id} {...span(id)}><Food id={id} no={i + 1} name={name} sub={sub} namesOnly={namesOnly} /></Sequence>)}
      <Sequence {...span('end')}><End /></Sequence>
      <Captions timeline={T} />
      {guides ? <div style={{position: 'absolute', inset: `${SAFE.top - 15}px ${SAFE.right}px ${SAFE.bottom}px ${SAFE.left}px`, border: '4px dashed cyan'}} /> : null}
    </AbsoluteFill>
  );
};

/** Menu board + the eight dishes only. Rendered muted: just the dish names over the food. */
export const MENU_RANGE: [number, number] = [seg('menu').from, seg('d8').end];
export const KejarMenu: React.FC<{guides: boolean}> = ({guides}) => (
  <Sequence from={-MENU_RANGE[0]}><Kejar guides={guides} range={MENU_RANGE} namesOnly /></Sequence>
);
