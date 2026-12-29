import React from 'react';
import {AbsoluteFill, Audio, Easing, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame} from 'remotion';
import '@fontsource/cinzel/400.css';
import '@fontsource/cinzel/500.css';
import '@fontsource/jost/300.css';
import '@fontsource/jost/400.css';
import {CUTS, TOTAL} from './engine';

const GOLD = 'linear-gradient(100deg, #f3d9a2 0%, #fff4d6 35%, #dba652 62%, #ffe9b8 100%)';
const io = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/** Letters arrive one after another out of a soft blur, while the tracking slowly opens. */
const Line: React.FC<{text: string; size: number; font: string; weight?: number; track: [number, number]; delay?: number; len: number; hold?: boolean; gold?: boolean}> = ({text, size, font, weight = 400, track, delay = 0, len, hold, gold}) => {
  const f = useCurrentFrame() - delay, sp = interpolate(f, [0, len], track, {...io, easing: Easing.out(Easing.quad)});
  const out = hold ? 1 : interpolate(f, [len - delay - 9, len - delay - 1], [1, 0], io);
  return (
    <div style={{fontFamily: font, fontWeight: weight, fontSize: size, lineHeight: 1.22, letterSpacing: `${sp}em`, marginRight: `${-sp}em`, whiteSpace: 'pre', opacity: out}}>
      {[...text].map((c, i) => {
        const k = interpolate(f, [i * 0.7, i * 0.7 + 13], [0, 1], {...io, easing: Easing.out(Easing.cubic)});
        return <span key={i} style={{display: 'inline-block', whiteSpace: 'pre', opacity: k, filter: k < 1 ? `blur(${(1 - k) * 12}px)` : undefined, transform: `translateY(${(1 - k) * 22}px)`, ...(gold ? {backgroundImage: GOLD, backgroundSize: '100% 100%', WebkitBackgroundClip: 'text', color: 'transparent'} : {color: '#fff3dc'})}}>{c}</span>;
      })}
    </div>
  );
};

const Words: React.FC<{from: number; to: number; y: number; big: string; small?: string; size?: number; hold?: boolean}> = ({from, to, y, big, small, size = 74, hold}) => (
  <Sequence from={from} durationInFrames={to - from} layout="none">
    <div style={{position: 'absolute', top: y, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, filter: 'drop-shadow(0 2px 18px rgba(20,8,0,.6))'}}>
      <Line text={big} size={size} font="Cinzel" weight={500} track={[0.02, 0.09]} len={to - from} gold hold={hold} />
      {small ? <Line text={small} size={36} font="Jost" track={[0.14, 0.24]} delay={7} len={to - from} hold={hold} /> : null}
    </div>
  </Sequence>
);

/** Name plate beside the portrait. */
const NamePlate: React.FC<{len: number}> = ({len}) => {
  const f = useCurrentFrame(), open = interpolate(f, [0, 16], [0, 1], {...io, easing: Easing.out(Easing.cubic)}), out = interpolate(f, [len - 9, len - 1], [1, 0], io);
  return (
    <div style={{position: 'absolute', left: 120, top: 1262, width: 476, padding: '20px 0 22px', opacity: out, clipPath: `inset(0 ${(1 - open) * 100}% 0 0)`, background: 'linear-gradient(100deg, rgba(24,11,4,.93), rgba(46,22,9,.86))', borderLeft: '5px solid #dba652', borderRadius: 4, display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'center'}}>
      <Line text="EDA EZRIN" size={62} font="Cinzel" weight={500} track={[0, 0.06]} delay={5} len={len} gold hold />
      <Line text="FOUNDER, DAZZLIN FIT" size={28} font="Jost" track={[0.05, 0.11]} delay={11} len={len} hold />
    </div>
  );
};

const EndCard: React.FC = () => {
  const f = useCurrentFrame(), n = TOTAL - CUTS[5], fade = interpolate(f, [n - 9, n - 1], [1, 0], io), rule = interpolate(f, [10, 34], [0, 300], {...io, easing: Easing.out(Easing.cubic)});
  return (
    <AbsoluteFill style={{backgroundColor: '#000', opacity: 1}}>
      <div style={{position: 'absolute', top: 760, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: fade}}>
        <Line text="DAZZLIN FIT" size={92} font="Cinzel" track={[0, 0.14]} len={n} gold hold />
        <div style={{width: rule, height: 2, background: 'linear-gradient(90deg, transparent, #dba652, transparent)', margin: '26px 0 24px'}} />
        <Line text="GOLDEN BLISS" size={40} font="Jost" track={[0.2, 0.34]} delay={9} len={n} hold />
        <div style={{height: 14}} />
        <Line text="@DazzlinHq" size={36} font="Jost" weight={300} track={[0.04, 0.1]} delay={16} len={n} hold />
      </div>
    </AbsoluteFill>
  );
};

export const GoldenBliss: React.FC<{guides: boolean; film?: string}> = ({guides, film = 'golden/film3d.mp4'}) => (
  <AbsoluteFill style={{backgroundColor: '#000'}}>
    <OffthreadVideo src={staticFile(film)} muted />
    <Words from={5} to={CUTS[1]} y={270} big="Signature Latte" />
    <Words from={106} to={CUTS[2]} y={1300} big="Rich Latte Flavour" size={68} />
    <Words from={166} to={CUTS[3]} y={1318} big="Premium Ingredients" small="DELICIOUS & CREAMY" size={62} />
    <Sequence from={CUTS[3] + 20} durationInFrames={CUTS[4] - CUTS[3] - 20} layout="none"><NamePlate len={CUTS[4] - CUTS[3] - 20} /></Sequence>
    <Words from={CUTS[4] + 101} to={CUTS[4] + 144} y={330} big="Glow From Within" />
    <Sequence from={CUTS[5]}><EndCard /></Sequence>
    <Audio src={staticFile('golden/sound.wav')} />
    {guides ? <div style={{position: 'absolute', left: 120, right: 120, top: 250, bottom: 480, border: '3px dashed #0ff'}} /> : null}
  </AbsoluteFill>
);
