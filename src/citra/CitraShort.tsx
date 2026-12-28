import React from 'react';
import {AbsoluteFill, Audio, Sequence} from 'remotion';
import {Chart, chartRowTimes} from './Chart';
import {a, AjkTeaser, Background, BODY, Burst, Center, Flash, Floor, FPS, Gold, Group, HEAD, Logo, Member, MemberScene, Pill, pop, Sparks, useT} from './Citra';

export const SHORT_DURATION = Math.round(45 * FPS);
const CHART_AT = 35.62;
const AJK = 'AHLI JAWATANKUASA';
// role_t: role is spoken; flip/name_t: name is spoken and the member turns to face us
const CAST: Member[] = [
  {id: 'fadil', name: ['FADIL', 'TURBO'], role: 'PENGERUSI', start: 11.2, role_t: 12.85, flip: 13.98, name_t: 14.02, end: 15.36},
  {id: 'poyie', name: ['POYIE', 'GASI'], role: 'TIMBALAN PENGERUSI', start: 15.36, role_t: 15.42, flip: 16.66, name_t: 16.7, end: 17.92},
  {id: 'jemi', name: ['JEMI', 'INTAN BERLIAN'], role: 'TIMBALAN PENGERUSI 2', start: 17.92, role_t: 17.98, flip: 19.38, name_t: 19.42, end: 21.2},
  {id: 'emie', name: ['EMIE', 'SUKMASARI'], role: 'SETIAUSAHA', start: 21.2, role_t: 21.26, flip: 22.17, name_t: 22.21, end: 23.56},
  {id: 'fendi', name: ['FENDI', 'KENALI'], role: 'BENDAHARI', start: 23.56, role_t: 23.62, flip: 24.48, name_t: 24.52, end: 25.68},
  {id: 'raden', name: ['RADEN', 'MAS UJI'], role: AJK, start: 27.98, role_t: 28.05, flip: 28.14, name_t: 28.18, end: 29.4},
  {id: 'ajea', name: ['AJEA', 'GETING'], role: AJK, start: 29.4, role_t: 29.46, flip: 29.54, name_t: 29.58, end: 30.56},
  {id: 'amran', name: ['AMRAN', 'DBA'], role: AJK, start: 30.56, role_t: 30.64, flip: 30.72, name_t: 30.76, end: 32.3},
];

const Line: React.FC<{at: number; size: number; font?: string; color?: string; children: React.ReactNode}> = ({at, size, font = BODY, color = '#fff', children}) => {
  const k = pop(useT(), at);
  return <div style={{fontFamily: font, fontWeight: font === BODY ? 900 : 400, fontSize: size, lineHeight: 1.2, color, textAlign: 'center', whiteSpace: 'nowrap', textShadow: '0 5px 0 #3A0209', opacity: Math.min(1, k * 2), transform: `translateY(${(1 - k) * 40}px)`}}>{children}</div>;
};
const Slam: React.FC<{at: number; size: number; children: React.ReactNode}> = ({at, size, children}) => {
  const k = pop(useT(), at, 11, 210);
  return <div style={{opacity: Math.min(1, k * 2), transform: `scale(${1.8 - 0.8 * k})`}}><Gold size={size}>{children}</Gold></div>;
};

const Opening: React.FC = () => {
  const t = useT();
  if (t < 3.45) return (
    <AbsoluteFill><Background heat={0.4} /><Burst at={0.02} y={700} />
      <Center top={520}>
        <Logo w={920} style={{transform: `scale(${1.25 - 0.25 * pop(t + 0.12, 0) + t * 0.012})`}} /><div style={{height: 50}} />
        <Pill size={48}>PENGENALAN</Pill>
        <Slam at={0.42} size={150}>JAWATANKUASA</Slam>
        <Line at={1.34} size={47}>PERSATUAN CITRA BUDAYA</Line><Line at={1.9} size={47} color="#FFD24A">KELANTAN</Line>
      </Center><Sparks /></AbsoluteFill>
  );
  if (t < 6.1) return (
    <AbsoluteFill><Background heat={0.6} /><Group side="b" at={2.6} dim={0.3} top={640} /><Burst at={3.7} y={820} />
      <Center top={690}><Slam at={3.68} size={122}>ASSALAMUALAIKUM</Slam><Line at={4.6} size={62}>dan salam sejahtera</Line></Center>
      <Center top={238}><Logo w={360} /></Center><Sparks /><Flash at={3.45} s={0.5} /></AbsoluteFill>
  );
  if (t < 8.15) return (
    <AbsoluteFill><Background heat={0.4} /><Group side="b" at={6.1} dim={0.8} top={400} /><Floor />
      <Center top={238}><Logo w={360} /></Center>
      <Center top={1230}>{t < 7.36 ? <Slam at={6.28} size={132}>HADIRIN SEKALIAN!</Slam> : <Line at={7.38} size={120} font={HEAD}>INILAH BARISAN...</Line>}</Center>
      <Sparks /><Flash at={6.1} s={0.4} /></AbsoluteFill>
  );
  return (
    <AbsoluteFill><Background heat={1} /><Group side="b" at={6.1} dim={0.28} top={640} /><Burst at={8.18} y={760} /><Burst at={9.74} y={860} />
      <Center top={500}><Slam at={8.18} size={164}>JAWATANKUASA</Slam>
        <Logo w={900} style={{marginTop: 40, transform: `scale(${pop(t, 8.98)})`}} /><div style={{height: 30}} />
        <Line at={9.4} size={52}>PERSATUAN CITRA BUDAYA</Line></Center>
      <Sparks /><Flash at={8.15} s={0.6} /></AbsoluteFill>
  );
};

const Final: React.FC = () => {
  const t = useT();
  return (
    <AbsoluteFill><Background heat={1} />{[32.35, 34.35].map((h) => <Burst key={h} at={h} />)}
      <Group side="f" at={32.3} top={535} gap={315} />
      <AbsoluteFill style={{background: 'linear-gradient(180deg,transparent 56%,rgba(30,3,10,.85) 65%,#1C030B 80%,#3A0610 100%)'}} />
      <Center top={225}><Logo w={760} style={{transform: `scale(${1.3 - 0.3 * pop(t, 32.3)})`}} />
        <div style={{fontFamily: BODY, fontWeight: 900, fontSize: 44, color: '#fff', marginTop: 14, whiteSpace: 'nowrap'}}>PERSATUAN CITRA BUDAYA KELANTAN</div></Center>
      <Center top={1195}>
        {t < 33.36 ? <Slam at={32.36} size={132}>HADIRIN SEKALIAN!</Slam>
          : <><Line at={33.39} size={56}>BERIKAN TEPUKAN</Line><Slam at={34.2} size={128}>PALING GEMURUH!</Slam></>}
      </Center><Sparks /><Flash at={32.3} s={0.6} /></AbsoluteFill>
  );
};

const HITS = [0, 3.68, 8.18, ...CAST.map((m) => m.name_t), 26.4, 34.2, ...chartRowTimes(CHART_AT)];
// after the voice ends: a soft gendang pattern that fades out under the chart
const TAIL = [0, 1, 2, 3, 4].flatMap((bar) => [0, 0.5, 0.75].map((o) => ({at: 38.9 + bar + o, v: (o ? 0.13 : 0.24) * (1 - bar * 0.17)})));
export const CitraShort: React.FC = () => {
  const t = useT();
  const m = CAST.find((x) => t >= x.start && t < x.end);
  return (
    <AbsoluteFill style={{background: '#12020A'}}>
      {t < CAST[0].start ? <Opening /> : m ? <MemberScene m={m} /> : t < 32.3 ? <AjkTeaser at={25.68} hit={26.4} /> : t < CHART_AT ? <Final /> : <Chart at={CHART_AT} />}
      {t >= 11.2 && t < 12.85 && <Center top={1130}><Line at={11.25} size={72}>MENERAJUI</Line><Line at={11.72} size={72}>PERSATUAN</Line></Center>}
      <Audio src={a('voice2.wav')} />
      {HITS.map((h) => <Sequence key={h} from={Math.round(h * FPS)} durationInFrames={33} layout="none"><Audio src={a('drum.wav')} volume={0.32} /></Sequence>)}
      {TAIL.map((h) => <Sequence key={h.at} from={Math.round(h.at * FPS)} durationInFrames={33} layout="none"><Audio src={a('drum.wav')} volume={h.v} /></Sequence>)}
      {CAST.slice(0, 5).map((x) => <Sequence key={x.id} from={Math.round((x.name_t - 0.7) * FPS)} durationInFrames={21} layout="none"><Audio src={a('swell.wav')} volume={0.16} /></Sequence>)}
    </AbsoluteFill>
  );
};
