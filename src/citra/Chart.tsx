import React from 'react';
import {AbsoluteFill, Img} from 'remotion';
import {a, Background, BODY, Burst, Center, Flash, Gold, HEAD, Logo, pop, Sparks, useT} from './Citra';

// cx/top: where the head sits in the cut-out, so every portrait is framed alike
type Node = {id: string; name: string; role: string; x: number; cx: number; top: number};
const AJK = 'AHLI JAWATANKUASA';
const ROWS: Node[][] = [
  [{id: 'fadil', name: 'FADIL TURBO', role: 'PENGERUSI', x: 540, cx: 334, top: 95}],
  [{id: 'poyie', name: 'POYIE GASI', role: 'TIMBALAN PENGERUSI', x: 290, cx: 375, top: 85},
    {id: 'jemi', name: 'JEMI INTAN BERLIAN', role: 'TIMBALAN PENGERUSI 2', x: 790, cx: 355, top: 20}],
  [{id: 'emie', name: 'EMIE SUKMASARI', role: 'SETIAUSAHA', x: 290, cx: 340, top: 80},
    {id: 'fendi', name: 'FENDI KENALI', role: 'BENDAHARI', x: 790, cx: 353, top: 120}],
  [{id: 'raden', name: 'RADEN MAS UJI', role: AJK, x: 200, cx: 343, top: 25},
    {id: 'ajea', name: 'AJEA GETING', role: AJK, x: 540, cx: 359, top: 30},
    {id: 'amran', name: 'AMRAN DBA', role: AJK, x: 880, cx: 351, top: 70}],
];
const Y0 = 478, STEP = 298, PH = 176, WIN = 470;
export const chartRowTimes = (at: number) => ROWS.map((_, i) => at + 0.3 + i * 0.62);

export const Chart: React.FC<{at: number}> = ({at}) => {
  const t = useT();
  const times = chartRowTimes(at);
  return (
    <AbsoluteFill>
      <Background heat={0.45} />
      <AbsoluteFill style={{background: 'rgba(20,2,8,.42)'}} />
      <Burst at={at} y={400} />
      <Center top={205}>
        <Logo w={440} style={{transform: `scale(${pop(t + 0.1, at)})`}} />
        <div style={{transform: `scale(${pop(t, at + 0.06)})`}}><Gold size={84}>CARTA ORGANISASI</Gold></div>
      </Center>
      <svg width="1080" height="1920" style={{position: 'absolute'}}>
        {ROWS.slice(1).map((row, i) => {
          const y = Y0 + (i + 1) * STEP, bus = y - 13, from = i === 0 ? y - 22 : y - STEP - 13;
          const k = Math.min(1, Math.max(0, (t - times[i + 1] + 0.3) / 0.3));
          const l = row[0].x, r = row[row.length - 1].x;
          return (
            <g key={i} stroke="#FFD24A" strokeWidth={5} fill="none" opacity={k ? 1 : 0}>
              <path d={`M540 ${from} V${from + (bus - from) * k}`} />
              <path d={`M${540 - (540 - l) * k} ${bus} H${540 + (r - 540) * k}`} />
              {k === 1 && row.map((n) => <path key={n.id} d={`M${n.x} ${bus} V${y + 4}`} />)}
            </g>
          );
        })}
      </svg>
      {ROWS.map((row, i) => row.map((n, j) => {
        const k = pop(t, times[i] + j * 0.1, 13, 200), s = PH / WIN;
        return (
          <div key={n.id} style={{position: 'absolute', left: n.x - 250, width: 500, top: Y0 + i * STEP, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: Math.min(1, k * 2), transform: `scale(${0.6 + 0.4 * k})`}}>
            <div style={{width: PH, height: PH, border: '5px solid #FFD24A', borderRadius: 20, overflow: 'hidden', position: 'relative', background: 'linear-gradient(180deg,#C4101F,#4A0410)', boxSizing: 'content-box'}}>
              <Img src={a(`${n.id}_f.png`)} style={{position: 'absolute', width: 742 * s, left: PH / 2 - n.cx * s, top: -n.top * s, maxWidth: 'none'}} />
            </div>
            <div style={{fontFamily: BODY, fontWeight: 900, fontSize: 23, color: '#fff', background: '#C4101F', border: '3px solid #FFD24A', padding: '2px 14px', marginTop: -3, position: 'relative', whiteSpace: 'nowrap'}}>{n.role}</div>
            <div style={{fontFamily: HEAD, fontSize: 46, lineHeight: 1.15, color: '#fff', whiteSpace: 'nowrap', textShadow: '0 4px 0 #3A0209', marginTop: 2}}>{n.name}</div>
          </div>
        );
      }))}
      <Center top={1662}><div style={{fontFamily: BODY, fontWeight: 800, fontStyle: 'italic', fontSize: 34, color: '#FFE7A6', opacity: pop(t, times[3] + 0.6)}}>“Menyatukan Seni, Memartabatkan Warisan”</div></Center>
      <Sparks /><Flash at={at} s={0.6} />
    </AbsoluteFill>
  );
};
