import React from 'react';
import '@fontsource/anton/400.css';
import '@fontsource/montserrat/700.css';
import '@fontsource/montserrat/800.css';
import '@fontsource/montserrat/900.css';
import {AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, random, spring, staticFile, useCurrentFrame} from 'remotion';
import words from './words.json';

export const FPS = 30;
export const DURATION = Math.round(143.4 * FPS);
export const HEAD = 'Anton, sans-serif';
export const BODY = 'Montserrat, sans-serif';
const GOLD = 'linear-gradient(180deg,#FFF3B8 0%,#FFD24A 38%,#E79A16 62%,#FFE28A 100%)';
export const a = (f: string) => staticFile('citra/' + f);
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const useT = () => useCurrentFrame() / FPS;
export const pop = (t: number, at: number, damping = 13, stiffness = 190) =>
  t < at ? 0 : spring({frame: (t - at) * FPS, fps: FPS, config: {damping, stiffness, mass: 0.7}});

export type Member = {id: string; name: string[]; role: string; start: number; role_t: number; name_t: number; end: number; flip?: number};
export const MEMBERS: Member[] = [
  {id: 'fadil', name: ['FADIL', 'TURBO'], role: 'PENGERUSI', start: 17.3, role_t: 22.6, name_t: 23.08, end: 33.1},
  {id: 'poyie', name: ['POYIE', 'GASI'], role: 'TIMBALAN PENGERUSI', start: 33.1, role_t: 37.6, name_t: 38.86, end: 48.5},
  {id: 'jemi', name: ['JEMI', 'INTAN BERLIAN'], role: 'TIMBALAN PENGERUSI 2', start: 48.5, role_t: 51.42, name_t: 53.0, end: 61.45},
  {id: 'emie', name: ['EMIE', 'SUKMASARI'], role: 'SETIAUSAHA', start: 61.45, role_t: 65.56, name_t: 66.6, end: 75.1},
  {id: 'fendi', name: ['FENDI', 'KENALI'], role: 'BENDAHARI', start: 75.1, role_t: 78.8, name_t: 79.62, end: 87.0},
  {id: 'raden', name: ['RADEN', 'MAS UJI'], role: 'AHLI JAWATANKUASA', start: 94.1, role_t: 96.46, name_t: 96.6, end: 104.0},
  {id: 'ajea', name: ['AJEA', 'GETING'], role: 'AHLI JAWATANKUASA', start: 104.0, role_t: 108.56, name_t: 108.7, end: 113.4},
  {id: 'amran', name: ['AMRAN', 'DBA'], role: 'AHLI JAWATANKUASA', start: 113.4, role_t: 115.75, name_t: 115.9, end: 122.8},
];
// lines the picture itself spells out, so the caption stays off
const SPELLED = /^(Pengenalan|Budaya itu|Seni itu|Warisan itu|Inilah|Pengerusi Fadil|Timbalan|Setiausaha|Bendahari Fendi|Raden|Ajea|Amran|Ahli Jawatankuasa)/;
const GROUP_AT = 122.8;
const FINAL_AT = 135.3;

export const Background: React.FC<{heat?: number}> = ({heat = 0}) => {
  const t = useT();
  return (
    <AbsoluteFill style={{background: 'radial-gradient(120% 75% at 50% 42%,#8E0B18 0%,#4A0410 42%,#17030A 78%,#0C0206 100%)'}}>
      <Img src={a('rays.png')} style={{position: 'absolute', left: -760, top: -500, width: 2600, height: 2600, opacity: 0.13 + heat * 0.25, transform: `rotate(${t * 5}deg)`}} />
      <Img src={a('songket.png')} style={{position: 'absolute', left: 0, top: 0, opacity: 0.13}} />
    </AbsoluteFill>
  );
};

export const Sparks: React.FC = () => {
  const t = useT();
  return (
    <svg width="1080" height="1920" style={{position: 'absolute', left: 0, top: 0}}>
      {Array.from({length: 38}, (_, i) => {
        const sp = 90 + random('s' + i) * 190;
        const y = 1960 - ((random('y' + i) * 2000 + t * sp) % 2000);
        const x = random('x' + i) * 1080 + Math.sin(t * 1.3 + i) * 26;
        return <circle key={i} cx={x} cy={y} r={1.6 + random('r' + i) * 3.6} fill="#FFCF5A" opacity={0.25 + 0.55 * Math.abs(Math.sin(t * 2 + i))} />;
      })}
    </svg>
  );
};

export const Burst: React.FC<{at: number; y?: number}> = ({at, y = 760}) => {
  const t = useT() - at;
  if (t < 0 || t > 1) return null;
  const k = Easing.out(Easing.cubic)(t);
  return (
    <svg width="1080" height="1920" style={{position: 'absolute', left: 0, top: 0}}>
      <circle cx="540" cy={y} r={120 + k * 820} fill="none" stroke="#FFD24A" strokeWidth={26 * (1 - k)} opacity={1 - k} />
      {Array.from({length: 34}, (_, i) => {
        const an = random('a' + i + at) * Math.PI * 2, d = 200 + random('d' + i + at) * 800, l = 20 + 60 * random('l' + i);
        const x = 540 + Math.cos(an) * d * k, yy = y + Math.sin(an) * d * k + 200 * t * t;
        return <line key={i} x1={x} y1={yy} x2={x + Math.cos(an) * l * (1 - k)} y2={yy + Math.sin(an) * l * (1 - k)} stroke={i % 3 ? '#FFD24A' : '#FF4B3A'} strokeWidth={7} strokeLinecap="round" opacity={1 - t} />;
      })}
    </svg>
  );
};

export const Flash: React.FC<{at: number; s?: number}> = ({at, s = 0.85}) => {
  const t = useT();
  const o = t < at ? 0 : interpolate(t, [at, at + 0.28], [s, 0], clamp);
  return o ? <AbsoluteFill style={{background: '#FFF1C4', opacity: o}} /> : null;
};

export const Gold: React.FC<{size: number; children: React.ReactNode; style?: React.CSSProperties}> = ({size, children, style}) => (
  <div style={{filter: 'drop-shadow(0 7px 0 #5A0510)', ...style}}>
    <div style={{fontFamily: HEAD, fontSize: size, lineHeight: 1.16, textAlign: 'center', whiteSpace: 'nowrap', background: GOLD, WebkitBackgroundClip: 'text', color: 'transparent', padding: '0 12px'}}>{children}</div>
  </div>
);
export const Logo: React.FC<{w: number; style?: React.CSSProperties}> = ({w, style}) => <Img src={a('logo.png')} style={{width: w, display: 'block', ...style}} />;
export const Center: React.FC<{top: number; children: React.ReactNode; style?: React.CSSProperties}> = ({top, children, style}) => (
  <div style={{position: 'absolute', left: 0, right: 0, top, display: 'flex', flexDirection: 'column', alignItems: 'center', ...style}}>{children}</div>
);
export const Pill: React.FC<{children: React.ReactNode; size?: number}> = ({children, size = 42}) => (
  <div style={{fontFamily: BODY, fontWeight: 900, fontSize: size, color: '#fff', background: '#C4101F', border: '4px solid #FFD24A', padding: '8px 34px', letterSpacing: 2, whiteSpace: 'nowrap'}}>{children}</div>
);
export const Floor: React.FC<{soft?: boolean}> = ({soft}) => <AbsoluteFill style={{background: soft ? 'linear-gradient(180deg,transparent 50%,rgba(20,2,8,.62) 66%,rgba(20,2,8,.7) 80%,#12020A 99%)' : 'linear-gradient(180deg,transparent 50%,rgba(30,3,10,.8) 68%,#1C030B 82%,#3A0610 100%)'}} />;

/* ---------- captions ---------- */
const lines = words.map((ws, i) => {
  const next = words[i + 1]?.[0].t ?? 142;
  const last = ws[ws.length - 1].t;
  return {ws, start: ws[0].t, end: Math.min(next, last + 1.3), text: ws.map((w) => w.w).join(' ')};
});
const Captions: React.FC = () => {
  const t = useT();
  const l = lines.find((x) => t >= x.start - 0.04 && t < x.end - 0.04);
  if (!l || SPELLED.test(l.text) || l.start > GROUP_AT) return null;
  const k = pop(t, l.start - 0.04);
  const long = l.text.length > 34;
  return (
    <Center top={1290} style={{height: 200, justifyContent: 'center'}}>
      <div style={{width: 880, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '2px 18px', fontFamily: BODY, fontWeight: 900, fontSize: long ? 58 : 66, lineHeight: 1.2, transform: `translateY(${(1 - k) * 30}px) scale(${0.92 + 0.08 * k})`}}>
        {l.ws.map((w, i) => {
          const on = t >= w.t - 0.04;
          return <span key={i} style={{display: 'inline-block', color: w.e && on ? '#FFD24A' : '#fff', opacity: on ? 1 : 0.38, transform: `scale(${w.e ? 1 + 0.12 * Math.sin(Math.min(1, Math.max(0, (t - w.t) / 0.3)) * Math.PI) : 1})`, textShadow: '0 4px 0 #3A0209,0 0 22px rgba(0,0,0,.85)'}}>{w.w}</span>;
        })}
      </div>
    </Center>
  );
};

/* ---------- scenes ---------- */
const Person: React.FC<{id: string; side: 'f' | 'b'; w: number; style?: React.CSSProperties}> = ({id, side, w, style}) => (
  <Img src={a(`${id}_${side}.png`)} style={{position: 'absolute', width: w * (side === 'f' ? 742 / 700 : 1), ...style}} />
);

export const MemberScene: React.FC<{m: Member}> = ({m}) => {
  const t = useT();
  const flip = m.flip ?? m.role_t;
  const front = t >= flip;
  const turn = front ? interpolate(t, [flip, flip + 0.2], [0.05, 1], {...clamp, easing: Easing.out(Easing.back(1.6))}) : interpolate(t, [flip - 0.14, flip], [1, 0.05], clamp);
  const enter = pop(t, m.start, 16, 120);
  const push = front ? 1.0 + 0.055 * Math.min(1, (t - flip) / 7) + 0.09 * (1 - pop(t, flip, 12, 160)) : 0.93 + 0.05 * ((t - m.start) / (flip - m.start));
  const n = pop(t, m.name_t, 11, 210), r = pop(t, m.role_t);
  const second = m.name[1];

  const shake = t > m.name_t && t < m.name_t + 0.35 ? Math.sin((t - m.name_t) * 95) * 12 * (1 - (t - m.name_t) / 0.35) : 0;
  return (
    <AbsoluteFill style={{transform: `translate(${shake}px,${shake * 0.6}px)`}}>
      <Background heat={front ? 1 : 0} />
      {front && [0, 1, 2, 3, 4].map((i) => (
        <div key={i} style={{position: 'absolute', top: 300 + i * 205, left: 0, whiteSpace: 'nowrap', fontFamily: HEAD, fontSize: 190, lineHeight: 1, color: 'transparent', WebkitTextStroke: '3px rgba(255,205,90,.34)', transform: `translateX(${(i % 2 ? -1 : 1) * (t - flip) * 70 - 700}px)`}}>
          {(m.name.join(' ') + ' • ').repeat(6)}
        </div>
      ))}
      <Burst at={flip} />
      <AbsoluteFill style={{transform: `translateY(${(1 - enter) * 500}px) scale(${push})`, transformOrigin: '50% 45%'}}>
        <Person id={m.id} side={front ? 'f' : 'b'} w={840} style={{left: front ? 116 : 120, top: 385, transform: `scaleX(${turn})`, transformOrigin: '48% 50%', filter: front ? undefined : 'brightness(.62) contrast(1.1)'}} />
      </AbsoluteFill>
      <Floor soft />
      <Center top={238}><Logo w={360} /></Center>
      {t >= m.role_t && (
        <Center top={1000}>
          <div style={{transform: `scale(${r})`}}><Pill>{m.role}</Pill></div>
          {n > 0 && <div style={{transform: `scale(${2.1 - 1.1 * n})`, opacity: Math.min(1, n * 2), marginTop: 2}}>
            <Gold size={second.length > 10 ? 132 : m.name.join(' ').length > 13 ? 142 : m.name.join(' ').length > 11 ? 158 : 178}>{m.name.join(' ')}</Gold>
          </div>}
        </Center>
      )}
      <Sparks />
      <Flash at={flip} />
      <Flash at={m.start} s={0.35} />
    </AbsoluteFill>
  );
};

const FRONT = ['jemi', 'fadil', 'poyie', 'emie'];
const BACK = ['fendi', 'raden', 'ajea', 'amran'];
export const Group: React.FC<{side: 'f' | 'b'; at: number; dim?: number; top?: number; gap?: number}> = ({side, at, dim = 1, top = 560, gap = 345}) => {
  const t = useT();
  const row = (ids: string[], y: number, w: number, step: number, d: number) => ids.map((id, i) => {
    const k = pop(t, at + d + i * 0.09, 15, 130);
    return <Person key={id} id={id} side={side} w={w} style={{left: 540 + (i - 1.5) * step - w / 2, top: y + (1 - k) * 700, opacity: Math.min(1, k * 3), zIndex: i === 1 || i === 2 ? 2 : 1}} />;
  });
  return (
    <AbsoluteFill style={{filter: dim < 1 ? `brightness(${dim})` : undefined, transform: `scale(${1 + Math.min(12, Math.max(0, t - at)) * 0.005})`}}>
      <AbsoluteFill>{row(BACK, top, 410, 246, 0.25)}</AbsoluteFill>
      <AbsoluteFill>{row(FRONT, top + gap, 460, 250, 0)}</AbsoluteFill>
    </AbsoluteFill>
  );
};

const Opening: React.FC = () => {
  const t = useT();
  const st: [number, number, string, string[]][] = [
    [3.4, 5.15, 'BUDAYA', ['MARUAH!']], [5.15, 6.84, 'SENI', ['JIWA!']], [6.84, 9.0, 'WARISAN', ['NYAWA', 'BANGSA!']],
  ];
  const cur = st.find((s) => t >= s[0] && t < s[1]);
  const hit = [4.3, 6.0, 7.66];
  const i = cur ? st.indexOf(cur) : 0;
  return (
    <AbsoluteFill>
      <Background heat={t > 13.2 ? 1 : 0.2} />
      {t < 3.4 && <>
        <Burst at={0.02} y={800} />
        <Center top={520}><Logo w={920} style={{transform: `scale(${1.25 - 0.25 * pop(t + 0.12, 0) + t * 0.012})`}} />
          <div style={{height: 50}} />
          <Pill size={48}>PENGENALAN</Pill>
          <div style={{transform: `scale(${pop(t, 0.42)})`}}><Gold size={150}>JAWATANKUASA</Gold></div>
          <div style={{fontFamily: BODY, fontWeight: 900, fontSize: 47, color: '#fff', opacity: pop(t, 1.3), marginTop: 14}}>PERSATUAN CITRA BUDAYA</div>
          <div style={{fontFamily: BODY, fontWeight: 900, fontSize: 47, color: '#FFD24A', opacity: pop(t, 1.3)}}>KELANTAN</div>
        </Center>
      </>}
      {cur && <>
        <Person id={['fadil', 'poyie', 'jemi'][i]} side="b" w={1000} style={{left: 40, top: 560 - (t - cur[0]) * 30, filter: 'brightness(.3)'}} />
        <Burst at={hit[i]} y={960} />
        <Center top={i === 2 ? 540 : 640}>
          <div style={{fontFamily: HEAD, fontSize: 170, lineHeight: 1.15, color: '#fff', textShadow: '0 8px 0 #5A0510', transform: `translateX(${(1 - pop(t, cur[0])) * -900}px)`}}>{cur[2]}</div>
          <div style={{fontFamily: BODY, fontWeight: 900, fontSize: 62, color: '#FFD24A', margin: '4px 0'}}>ITU</div>
          {cur[3].map((w, j) => { const k = pop(t, hit[i] + j * 0.5, 11, 210); return <div key={w} style={{opacity: Math.min(1, k * 2), transform: `scale(${2 - k})`}}><Gold size={i === 2 ? 230 : 280}>{w}</Gold></div>; })}
        </Center>
        <Flash at={cur[0]} s={0.4} />
      </>}
      {t >= 9 && t < 13.2 && <><Group side="b" at={9} dim={0.75} top={400} /><Floor /><Center top={238}><Logo w={360} /></Center></>}
      {t >= 13.2 && <>
        <Group side="b" at={12} dim={0.28} top={640} />
        <Burst at={14.16} y={800} />
        <Center top={440}>
          <div style={{fontFamily: HEAD, fontSize: 110, color: '#fff', transform: `scale(${pop(t, 13.2)})`}}>INILAH DIA...</div>
          <div style={{transform: `scale(${pop(t, 14.12)})`}}><Gold size={158}>JAWATANKUASA</Gold></div>
          <Logo w={880} style={{marginTop: 40, transform: `scale(${pop(t, 14.9)})`}} />
          <div style={{fontFamily: BODY, fontWeight: 900, fontSize: 48, color: '#fff', marginTop: 30, opacity: pop(t, 15.6)}}>PERSATUAN CITRA BUDAYA</div>
        </Center>
        <Flash at={14.14} s={0.6} />
      </>}
      <Sparks />
    </AbsoluteFill>
  );
};

export const AjkTeaser: React.FC<{at?: number; hit?: number}> = ({at = 87, hit = 92.24}) => {
  const t = useT();
  return (
    <AbsoluteFill>
      <Background heat={t > hit ? 1 : 0.2} />
      <Burst at={hit} y={900} />
      <AbsoluteFill style={{filter: `brightness(${t > hit ? 0.85 : 0.6})`, transform: `scale(${1 + (t - at) * 0.012})`}}>
        {['raden', 'amran', 'ajea'].map((id, i) => { const k = pop(t, at + i * 0.14, 15, 120); return <Person key={id} id={id} side="b" w={600} style={{left: [-50, 530, 240][i], top: [520, 520, 640][i] + (1 - k) * 700}} />; })}
      </AbsoluteFill>
      <Floor />
      <Center top={238}><Logo w={360} /></Center>
      {t > hit && <Center top={1120}>
        <div style={{transform: `scale(${pop(t, hit)})`}}><Pill size={52}>AHLI</Pill></div>
        <div style={{transform: `scale(${pop(t, hit + 0.31, 11)})`}}><Gold size={166}>JAWATANKUASA</Gold></div>
      </Center>}
      <Sparks /><Flash at={hit} s={0.6} /><Flash at={at} s={0.35} />
    </AbsoluteFill>
  );
};

const CHANT = lines.filter((l) => l.start > GROUP_AT && l.start < FINAL_AT);
const GroupScene: React.FC = () => {
  const t = useT();
  const l = [...CHANT].reverse().find((x) => t >= x.start - 0.04);
  const loud = l && l.ws[0].e;
  const k = l ? pop(t, l.start - 0.04, 11, 210) : 0;
  const shake = l && loud && t - l.start < 0.35 ? Math.sin((t - l.start) * 95) * 12 : 0;
  return (
    <AbsoluteFill style={{transform: `translate(${shake}px,${shake * 0.5}px)`}}>
      <Background heat={1} />
      {l && loud && <Burst at={l.start} y={900} />}
      <Group side="f" at={GROUP_AT} top={390} />
      <Floor />
      <Center top={238}><Logo w={360} /></Center>
      {l && <Center top={1130} style={{height: 330, justifyContent: 'center'}}>
        {loud ? <div style={{transform: `scale(${1.8 - 0.8 * k})`}}>{(l.text.length > 14 ? l.text.split(' ') : [l.text]).map((w) => <Gold key={w} size={l.text.length > 14 ? 150 : 200}>{w}</Gold>)}</div>
          : <div style={{fontFamily: BODY, fontWeight: 900, fontSize: l.text.length > 20 ? 62 : 86, color: '#fff', textAlign: 'center', width: 860, lineHeight: 1.2, textShadow: '0 5px 0 #3A0209', transform: `scale(${0.8 + 0.2 * k})`}}>{l.text}</div>}
      </Center>}
      <Sparks />
      {l && loud && <Flash at={l.start} s={0.5} />}
      <Flash at={GROUP_AT} s={0.5} />
    </AbsoluteFill>
  );
};

const Final: React.FC = () => {
  const t = useT();
  return (
    <AbsoluteFill>
      <Background heat={1} />
      <Burst at={FINAL_AT} /><Burst at={137.45} /><Burst at={139.2} />
      <Group side="f" at={GROUP_AT} top={535} gap={315} />
      <AbsoluteFill style={{background: 'linear-gradient(180deg,transparent 56%,rgba(30,3,10,.85) 65%,#1C030B 80%,#3A0610 100%)'}} />
      <Center top={225}><Logo w={760} style={{transform: `scale(${1.3 - 0.3 * pop(t, FINAL_AT)})`}} />
        <div style={{fontFamily: BODY, fontWeight: 900, fontSize: 44, color: '#fff', marginTop: 14, whiteSpace: 'nowrap'}}>PERSATUAN CITRA BUDAYA KELANTAN</div>
      </Center>
      <Center top={1195}>
        {t < 137.2 ? <><div style={{fontFamily: BODY, fontWeight: 900, fontSize: 56, color: '#fff'}}>BERIKAN TEPUKAN</div>
          <div style={{transform: `scale(${pop(t, 136.2, 11)})`}}><Gold size={128}>PALING GEMURUH!</Gold></div></>
          : <><div style={{transform: `scale(${pop(t, 137.42, 11)})`}}><Gold size={150}>JAWATANKUASA</Gold></div>
            <div style={{fontFamily: BODY, fontWeight: 800, fontStyle: 'italic', fontSize: 42, color: '#FFE7A6', opacity: pop(t, 139.2), textAlign: 'center', lineHeight: 1.3}}>“Menyatukan Seni,<br />Memartabatkan Warisan”</div></>}
      </Center>
      <Sparks /><Flash at={FINAL_AT} s={0.6} />
    </AbsoluteFill>
  );
};

const HITS = [0, 4.3, 6.0, 7.66, 14.14, ...MEMBERS.map((m) => m.name_t), 92.24, 125.6, 127.58, 129.74, 132.34, 133.36, 134.28, 137.42];
export const Citra: React.FC = () => {
  const t = useT();
  const m = MEMBERS.find((x) => t >= x.start && t < x.end);
  return (
    <AbsoluteFill style={{background: '#12020A'}}>
      {t < MEMBERS[0].start ? <Opening /> : m ? <MemberScene m={m} /> : t < 94.1 ? <AjkTeaser /> : t < FINAL_AT ? <GroupScene /> : <Final />}
      <Captions />
      <Audio src={a('voice.wav')} />
      {HITS.map((h) => <Sequence key={h} from={Math.round(h * FPS)} durationInFrames={33} layout="none"><Audio src={a('drum.wav')} volume={0.32} /></Sequence>)}
      {MEMBERS.map((x) => <Sequence key={x.id} from={Math.round((x.role_t - 0.7) * FPS)} durationInFrames={21} layout="none"><Audio src={a('swell.wav')} volume={0.16} /></Sequence>)}
    </AbsoluteFill>
  );
};
