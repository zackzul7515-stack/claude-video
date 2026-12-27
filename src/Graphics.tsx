import React from 'react';
import {AbsoluteFill, Audio, Easing, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {seg, timeline, wordAt} from './data';
import {BODY, C, HEAD} from './theme';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const useIn = (delay = 0, damping = 14) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return spring({frame: f - delay, fps, config: {damping, stiffness: 190, mass: 0.7}});
};
export const useOut = (n = 8) => {
  const f = useCurrentFrame();
  const {durationInFrames: d} = useVideoConfig();
  return interpolate(f, [d - n, d - 1], [0, 1], {...clamp, easing: Easing.in(Easing.cubic)});
};
export const Sfx: React.FC<{n: string; v?: number; at?: number}> = ({n, v = 0.25, at = 0}) => (
  <Sequence from={at}><Audio src={staticFile(`${n}.wav`)} volume={v} /></Sequence>
);
export const Check: React.FC<{size?: number; color?: string}> = ({size = 40, color = '#fff'}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round"><path d="M4 13l5 5L20 6" /></svg>
);
export const Pin: React.FC = () => (
  <svg width={64} height={64} viewBox="0 0 24 24" fill={C.red}><path d="M12 1a8 8 0 0 0-8 8c0 6 8 14 8 14s8-8 8-14a8 8 0 0 0-8-8zm0 11a3 3 0 1 1 0-6 3 3 0 0 1 0 6z" /></svg>
);

const Hook: React.FC = () => {
  const a = useIn(2), b = useIn(9), o = useOut();
  return (
    <div style={{position: 'absolute', left: 120, width: 840, top: 270, textAlign: 'center', fontFamily: HEAD, textTransform: 'uppercase', opacity: 1 - o}}>
      <div style={{display: 'inline-block', background: C.red, color: '#fff', fontSize: 74, padding: '6px 34px 12px', transform: `translateX(${(1 - a) * -900}px) rotate(-2deg)`}}>Tempat makan</div>
      <br />
      <div style={{display: 'inline-block', background: C.yellow, color: '#111', fontSize: 118, lineHeight: 1.15, padding: '4px 36px 14px', marginTop: 6, transform: `translateX(${(1 - b) * 900}px) rotate(-2deg)`}}>Orang kaya je?!</div>
      <Sfx n="whoosh" /><Sfx n="stamp" at={9} v={0.3} />
    </div>
  );
};

const Location: React.FC = () => {
  const a = useIn(), o = useOut();
  return (
    <div style={{position: 'absolute', left: 120, width: 840, top: 300, display: 'flex', justifyContent: 'center', opacity: 1 - o}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 16, background: C.cream, borderRadius: 60, padding: '14px 40px 14px 24px', transform: `scale(${a})`, fontFamily: HEAD, fontSize: 68, color: C.dark, boxShadow: '0 12px 30px rgba(0,0,0,.35)'}}><Pin />DAMANSARA</div>
      <Sfx n="pop" v={0.35} />
    </div>
  );
};

const Title: React.FC = () => {
  const f = useCurrentFrame();
  const a = useIn(4, 11), b = useIn(16), c = useIn(26), o = useOut(6);
  return (
    <AbsoluteFill style={{background: `rgba(5,30,20,${0.42 * (1 - o)})`}}>
      <div style={{position: 'absolute', left: 120, width: 840, top: 600, textAlign: 'center', opacity: 1 - o}}>
        <div style={{fontFamily: BODY, fontWeight: 800, fontSize: 44, letterSpacing: 14, color: C.yellow, opacity: a}}>FOOD REVIEW</div>
        <div style={{fontFamily: HEAD, fontSize: 210, lineHeight: 1.08, color: '#fff', transform: `scale(${interpolate(a, [0, 1], [1.7, 1])})`, opacity: Math.min(1, a * 1.5), textShadow: '0 14px 40px rgba(0,0,0,.6)'}}>NASI<br />PAK MAN</div>
        <div style={{height: 12, width: 620 * b, background: C.yellow, margin: '22px auto', borderRadius: 6}} />
        <div style={{fontFamily: BODY, fontWeight: 800, fontSize: 46, color: '#fff', opacity: c, transform: `translateY(${(1 - c) * 30}px)`}}>Rasa Kelantan di Damansara</div>
      </div>
      <Sfx n="whoosh" /><Sfx n="stamp" at={6} v={0.4} /><Sfx n="ding" at={26} v={0.12} />
      {f < 5 ? <AbsoluteFill style={{background: '#fff', opacity: 1 - f / 5}} /> : null}
    </AbsoluteFill>
  );
};

const Dish: React.FC<{no: number; name: string; sub: string}> = ({no, name, sub}) => {
  const a = useIn(), b = useIn(5), o = useOut();
  return (
    <div style={{position: 'absolute', left: 120, top: 270, width: 840, display: 'flex', alignItems: 'stretch', transform: `translateX(${-1000 * o}px)`}}>
      <div style={{width: 150, background: C.yellow, color: '#111', fontFamily: HEAD, fontSize: 104, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '22px 0 0 22px', transform: `scale(${a})`, zIndex: 1}}>{no}</div>
      <div style={{overflow: 'hidden', borderRadius: '0 22px 22px 0'}}>
        <div style={{background: C.green, padding: '16px 38px 20px 30px', transform: `translateX(${(b - 1) * 105}%)`}}>
          <div style={{fontFamily: HEAD, fontSize: 78, lineHeight: 1.15, color: '#fff', whiteSpace: 'nowrap'}}>{name}</div>
          <div style={{fontFamily: BODY, fontWeight: 700, fontSize: 36, color: C.cream, whiteSpace: 'nowrap'}}>{sub}</div>
        </div>
      </div>
      <Sfx n="whoosh" v={0.2} /><Sfx n="pop" at={5} />
    </div>
  );
};

export const Stamp: React.FC<{text: string; top?: number; color?: string}> = ({text, top = 300, color = C.red}) => {
  const f = useCurrentFrame();
  const a = useIn(0, 12), o = useOut(6);
  const shake = f < 9 ? Math.sin(f * 3) * (9 - f) : 0;
  return (
    <div style={{position: 'absolute', left: 120, width: 840, top, textAlign: 'center', opacity: Math.min(1, a * 2) * (1 - o)}}>
      <div style={{display: 'inline-block', fontFamily: HEAD, fontSize: 96, lineHeight: 1.15, color: '#fff', background: color, border: '8px solid #fff', borderRadius: 20, padding: '10px 36px 16px', transform: `translateX(${shake}px) rotate(-4deg) scale(${interpolate(a, [0, 1], [2.1, 1])})`, boxShadow: '0 16px 40px rgba(0,0,0,.4)'}}>{text}</div>
      <Sfx n="stamp" v={0.4} />
    </div>
  );
};

const items = [
  ['Nasi putih', 'list1', 'putih', 0], ['Nasi dagang', 'list1', 'dagang', 0], ['Nasi kerabu', 'list1', 'kerabu', 0],
  ['Udang', 'list2', 'udang', 0], ['Sotong', 'list2', 'sotong', 0], ['Daging bakar', 'list2', 'daging', 0], ['Keropok', 'list2', 'keropok', 0],
] as const;
const Tick: React.FC<{label: string; at: number}> = ({label, at}) => {
  const p = useIn(at, 12);
  return (
    <div style={{display: 'flex', alignItems: 'center', gap: 12, background: C.cream, color: C.dark, borderRadius: 40, padding: '8px 26px 8px 10px', fontFamily: BODY, fontWeight: 800, fontSize: 38, transform: `scale(${p})`, boxShadow: '0 8px 20px rgba(0,0,0,.3)'}}>
      <span style={{width: 50, height: 50, borderRadius: 25, background: '#1E9E58', display: 'flex', alignItems: 'center', justifyContent: 'center'}}><Check size={32} /></span>{label}
      <Sfx n="pop" at={at} v={0.3} />
    </div>
  );
};
const Checklist: React.FC = () => {
  const o = useOut();
  const s0 = seg('list1').from;
  return (
    <div style={{position: 'absolute', left: 120, width: 840, top: 262, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 14, opacity: 1 - o}}>
      {items.map(([l, s, w, n]) => <Tick key={l} label={l} at={wordAt(s, w, n) - s0} />)}
    </div>
  );
};

const PriceRow: React.FC<{name: string; price: string; at: number}> = ({name, price, at}) => {
  const p = useIn(at);
  const f = useCurrentFrame();
  const v = interpolate(f, [at, at + 14], [0, Number(price)], clamp);
  return (
    <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: C.cream, borderRadius: 24, padding: '12px 16px 12px 30px', marginTop: 14, transform: `translateY(${(1 - p) * 80}px)`, opacity: p, boxShadow: '0 12px 30px rgba(0,0,0,.4)'}}>
      <div style={{fontFamily: BODY, fontWeight: 800, fontSize: 38, lineHeight: 1.15, color: C.dark}}>{name}</div>
      <div style={{fontFamily: HEAD, fontSize: 64, color: '#fff', background: C.red, borderRadius: 16, padding: '2px 22px 8px', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums'}}>RM{v.toFixed(2)}</div>
      <Sfx n="ding" at={at + 12} v={0.14} />
    </div>
  );
};
const Prices: React.FC = () => {
  const a = useIn(), o = useOut(6);
  return (
    <div style={{position: 'absolute', left: 120, width: 840, top: 1000, opacity: 1 - o}}>
      <div style={{textAlign: 'center'}}><span style={{display: 'inline-block', background: C.yellow, color: '#111', fontFamily: HEAD, fontSize: 58, padding: '4px 30px 10px', borderRadius: 16, transform: `scale(${a})`}}>SET BREAKFAST 8–11 PAGI</span></div>
      <PriceRow name="Roti bakar + 2 telur" price="14.90" at={8} />
      <PriceRow name="Nasi berlauk ayam/ikan" price="15.90" at={18} />
      <div style={{fontFamily: BODY, fontWeight: 700, fontSize: 30, color: '#fff', textAlign: 'center', marginTop: 14, textShadow: '0 2px 8px #000'}}>Harga belum termasuk 6% cukai servis</div>
      <Sfx n="whoosh" />
    </div>
  );
};

const Verdict: React.FC = () => {
  const a = useIn(2), c = useIn(52, 10);
  const row = (k: string, t: string, at: number) => <VerdictRow key={k} k={k} t={t} at={at} />;
  return (
    <AbsoluteFill style={{background: 'rgba(5,30,20,.6)'}}>
      <div style={{position: 'absolute', left: 120, width: 840, top: 420}}>
        <div style={{textAlign: 'center', fontFamily: HEAD, fontSize: 130, color: C.yellow, lineHeight: 1.1, transform: `scale(${a})`}}>VERDICT</div>
        <div style={{background: C.cream, borderRadius: 34, padding: '20px 40px', marginTop: 20, transform: `translateY(${(1 - a) * 200}px)`, opacity: a}}>
          {row('Rasa', 'Supo Kelantan', 14)}{row('Menu', 'Banyak pilihan', 24)}{row('Kombinasi', 'Jahat!', 34)}
        </div>
        <div style={{textAlign: 'center', marginTop: 36, transform: `scale(${c})`}}>
          <div style={{display: 'inline-block', background: C.red, borderRadius: 26, padding: '14px 36px 22px', fontFamily: HEAD, color: '#fff', fontSize: 64, lineHeight: 1.2}}>LAKSAM, KERABU ATAU FUSION?<br /><span style={{color: C.yellow}}>KOMEN PILIHAN KORANG</span></div>
        </div>
      </div>
      <Sfx n="whoosh" /><Sfx n="stamp" at={52} v={0.35} />
    </AbsoluteFill>
  );
};
const VerdictRow: React.FC<{k: string; t: string; at: number}> = ({k, t, at}) => {
  const p = useIn(at);
  return (
    <div style={{display: 'flex', alignItems: 'center', gap: 24, padding: '18px 0', opacity: p, transform: `translateX(${(1 - p) * -60}px)`}}>
      <span style={{width: 70, height: 70, borderRadius: 35, background: '#1E9E58', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}><Check size={46} /></span>
      <div style={{fontFamily: BODY, fontWeight: 700, fontSize: 42, color: '#56705F', width: 260}}>{k}</div>
      <div style={{fontFamily: BODY, fontWeight: 900, fontSize: 48, color: C.dark, whiteSpace: 'nowrap'}}>{t}</div>
      <Sfx n="pop" at={at} v={0.35} />
    </div>
  );
};

const span = (a: string, b: string, max = 1e9) => ({from: seg(a).from, durationInFrames: Math.min(max, seg(b).end - seg(a).from)});
const fromWord = (id: string, w: string, end = id) => ({from: wordAt(id, w), durationInFrames: seg(end).end - wordAt(id, w)});

export const Graphics: React.FC = () => (
  <>
    <Sequence {...span('hook', 'hook')}><Hook /></Sequence>
    <Sequence {...fromWord('ada', 'damansara', 'ada')}><Location /></Sequence>
    <Sequence {...span('title', 'title')}><Title /></Sequence>
    <Sequence {...span('laksam', 'laksam2', 100)}><Dish no={1} name="LAKSAM" sub="Menu signature" /></Sequence>
    <Sequence {...span('kerabu', 'popular', 118)}><Dish no={2} name="NASI KERABU" sub="Ayam percik + daging bakar" /></Sequence>
    <Sequence {...fromWord('supo', 'supo')}><Stamp text="SUPO KELANTAN!" color={C.green} /></Sequence>
    <Sequence {...fromWord('jahat', 'kombinasi')}><Stamp text="KOMBINASI JAHAT" /></Sequence>
    <Sequence {...span('fusion', 'tumpang')}><Dish no={3} name="NASI FUSION" sub="Macam nasi tumpang" /></Sequence>
    <Sequence {...span('list1', 'list2')}><Checklist /></Sequence>
    <Sequence {...span('tiga', 'tiga', 60)}><Stamp text="3 DALAM 1" /></Sequence>
    <Sequence {...span('lemak', 'rempah')}><Dish no={4} name="NASI LEMAK AYAM" sub="Rempah ayam Kelantan" /></Sequence>
    <Sequence {...span('titab', 'titab')}><Dish no={5} name="ROTI TITAB" sub="Roti bakar Kelantan" /></Sequence>
    <Sequence {...span('kakwok', 'kakwok2')}><Dish no={6} name="NASI KAK WOK" sub="Ala-ala Kak Wok" /></Sequence>
    <Sequence {...span('dagang', 'tongkol')}><Dish no={7} name="NASI DAGANG" sub="Sambal ikan tongkol" /></Sequence>
    <Sequence {...fromWord('okay', 'okay', 'sedap2')}><Stamp text="SAMBAL: LULUS" color={C.green} /></Sequence>
    <Sequence {...span('pakman', 'pakman')}><Dish no={8} name="NASI PAK MAN" sub="Sempena nama kedai" /></Sequence>
    <Sequence {...span('harga', 'harga')}><Prices /></Sequence>
    <Sequence {...span('pitih', 'pitih')}><Stamp text="TAK ADA PITIH?!" top={880} /></Sequence>
    <Sequence {...span('end', 'end')}><Verdict /></Sequence>
  </>
);

/** Thin story progress bar, just inside the top safe margin. */
export const Progress: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <div style={{position: 'absolute', left: 120, width: 840, top: 236, height: 8, borderRadius: 4, background: 'rgba(255,255,255,.35)', overflow: 'hidden'}}>
      <div style={{height: '100%', width: `${(f / timeline.frames) * 100}%`, background: C.yellow}} />
    </div>
  );
};
