import React, {useMemo} from 'react';
import * as THREE from 'three';
import '@fontsource/cinzel/latin-700.css';
import '@fontsource/source-serif-4/latin-500-italic.css';
import {AbsoluteFill, continueRender, delayRender, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import logo from './logo.json';
import {LOGO, T, inCubic, outBack, outCubic, placeCamera, prog} from './timing';

const TITLES = [
  {from: 44, to: 98, big: 'WAYANG KULIT', small: 'Bayang yang bercerita'},
  {from: 168, to: 234, big: 'WAU BULAN', small: 'Megah menyapa langit'},
  {from: 285, to: 352, big: 'REBANA UBI', small: 'Gema yang menyatukan'},
];

/** gold that brightens where the light sweep passes; d = distance from the sweep */
const shimmer = (d: number) => {
  const k = Math.exp(-((d / 0.16) ** 2));
  return `rgb(${[[247, 255], [194, 248], [82, 222]].map(([a, b]) => Math.round(a + (b - a) * k)).join(',')})`;
};

const useFonts = () => {
  const [h] = React.useState(() => delayRender('fonts'));
  React.useEffect(() => {
    Promise.all([document.fonts.load('700 100px Cinzel', 'WAYANG'), document.fonts.load("italic 500 40px 'Source Serif 4'", 'Bayang')]).then(() => continueRender(h));
  }, [h]);
};

const Title: React.FC<(typeof TITLES)[number]> = ({from, to, big, small}) => {
  const f = useCurrentFrame();
  const {width, height} = useVideoConfig();
  if (f < from || f > to + 8) return null;
  const tall = height > width;
  const size = tall ? 104 : 118;
  const out = inCubic(prog(f, to - 6, to + 8));
  const sub = outCubic(prog(f, from + 14, from + 32));
  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'flex-end', paddingBottom: tall ? 470 : 74, perspective: 1100, opacity: 1 - out, transform: `scale(${1 + out * 0.12})`}}>
      <div style={{position: 'absolute', bottom: 0, left: 0, right: 0, height: tall ? 900 : 420, background: 'linear-gradient(transparent, rgba(20,3,4,.72) 62%, rgba(20,3,4,.82))', opacity: prog(f, from, from + 14)}} />
      <div style={{display: 'flex', transformStyle: 'preserve-3d', fontFamily: 'Cinzel', fontWeight: 700, fontSize: size, lineHeight: 1.05, letterSpacing: size * 0.05}}>
        {big.split('').map((c, i) => {
          const a = prog(f, from + i * 1.6, from + 20 + i * 1.6);
          return (
            <span key={i} style={{
              display: 'inline-block', whiteSpace: 'pre', transformOrigin: '50% 100%', opacity: Math.min(1, a * 3),
              transform: `translateY(${(1 - outCubic(a)) * 60}px) rotateX(${(1 - outBack(a, 1.6)) * -95}deg)`,
              color: shimmer(i / (big.length - 1) - interpolate(f, [from + 14, to], [-0.3, 1.3])),
              textShadow: '0 1px 0 #b97a16, 0 2px 0 #a3670f, 0 3px 0 #87530a, 0 4px 0 #6b3f07, 0 10px 22px rgba(20,2,0,.65)',
            }}>{c}</span>
          );
        })}
      </div>
      <div style={{position: 'relative', fontFamily: '"Source Serif 4", serif', fontStyle: 'italic', fontWeight: 500, fontSize: tall ? 54 : 46, color: '#fff3d6', opacity: sub, transform: `translateY(${(1 - sub) * 24}px)`, marginTop: 8}}>{small}</div>
    </AbsoluteFill>
  );
};

/** World matrix of the artwork plane -> CSS matrix3d, so the words sit in the 3D shot. */
const useArtworkMatrix = () => {
  const f = useCurrentFrame();
  const {width: w, height: h} = useVideoConfig();
  return useMemo(() => {
    const cam = new THREE.PerspectiveCamera();
    placeCamera(cam, f, w / h);
    const k = LOGO.k;
    const L = new THREE.Matrix4().set(k, 0, 0, LOGO.x - LOGO.cx * k, 0, -k, 0, LOGO.y + LOGO.cy * k, 0, 0, k, LOGO.z + LOGO.textZ, 0, 0, 0, 1);
    const V = new THREE.Matrix4().set(w / 2, 0, 0, w / 2, 0, -h / 2, 0, h / 2, 0, 0, 0, 0, 0, 0, 0, 1);
    const m = V.multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse).multiply(L);
    const e = m.elements.map((v) => v / m.elements[15]);
    e[10] = 1;
    return `matrix3d(${e.map((v) => v.toFixed(9)).join(',')})`;
  }, [f, w, h]);
};

/** The association's name and motto: the logo's own letterforms, animated letter by letter. */
const NameAndMotto: React.FC = () => {
  const f = useCurrentFrame();
  const matrix = useArtworkMatrix();
  if (f < T.name - 4) return null;
  const S = 2; // draw oversized so the projected letters stay sharp
  let n = -1, m = -1;
  return (
    <div style={{position: 'absolute', left: 0, top: 0, width: logo.w, height: logo.h, transformOrigin: '0 0', transform: matrix}}>
      <svg width={logo.w * S} height={logo.h * S} viewBox={`0 0 ${logo.w} ${logo.h}`} style={{transformOrigin: '0 0', transform: `scale(${1 / S})`, overflow: 'visible'}}>
        {logo.letters.map((l, i) => {
          const cx = l.x + l.w / 2;
          if (l.line === 'rule') {
            const a = outCubic(prog(f, T.name + 18, T.name + 40));
            const inner = l.x < 700 ? l.x + l.w : l.x;
            return <path key={i} d={l.d} fill="#b5121b" transform={`translate(${inner} 0) scale(${a} 1) translate(${-inner} 0)`} opacity={a > 0 ? 1 : 0} />;
          }
          if (l.line === 'name') {
            n++;
            const a = prog(f, T.name + n * 0.8, T.name + 18 + n * 0.8);
            const sy = outBack(a, 1.8), y = 678;
            return <path key={i} d={l.d} fill="#140606" opacity={Math.min(1, a * 3)} transform={`translate(${cx} ${y + (1 - outCubic(a)) * 34}) scale(${0.6 + 0.4 * outCubic(a)} ${Math.max(0.01, sy)}) translate(${-cx} ${-y})`} />;
          }
          m++;
          const a = prog(f, T.motto + m * 0.7, T.motto + 16 + m * 0.7), e = outCubic(a);
          return <path key={i} d={l.d} fill="#140606" opacity={e} transform={`translate(${(1 - e) * 26} ${(1 - e) * -10}) rotate(${(1 - e) * 14} ${cx} 730)`} />;
        })}
      </svg>
    </div>
  );
};

export const Words: React.FC = () => {
  useFonts();
  return (
  <>
    {TITLES.map((t) => <Title key={t.big} {...t} />)}
    <NameAndMotto />
  </>
  );
};
