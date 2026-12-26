import React from 'react';
import '@fontsource/anton/400.css';
import '@fontsource/montserrat/700.css';
import '@fontsource/montserrat/800.css';
import '@fontsource/montserrat/900.css';
import {AbsoluteFill, OffthreadVideo, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {Captions} from './Captions';
import {Graphics, Progress} from './Graphics';
import {timeline, wordAt} from './data';
import {SAFE} from './theme';

const punches = [wordAt('popular', 'popular'), wordAt('jahat', 'jahat'), wordAt('tiga', 'cukup'), wordAt('sedap', 'sedap'), wordAt('pitih', 'tak', 1)];

export const Review: React.FC<{guides: boolean}> = ({guides}) => {
  const f = useCurrentFrame();
  const s = timeline.segments.find((x) => f >= x.from_ && f < x.from_ + x.dur) ?? timeline.segments[0];
  const push = s.id === 'harga' ? 1 : interpolate(f, [s.from_, s.from_ + s.dur], [1, 1.045]);
  const punch = punches.reduce((a, p) => a + (f >= p ? 0.09 * Math.exp(-(f - p) / 6) : 0), 0);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <AbsoluteFill style={{transform: `scale(${push + punch})`}}>
        <OffthreadVideo src={staticFile('base.mp4')} />
      </AbsoluteFill>
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,.28) 0%, rgba(0,0,0,0) 26%, rgba(0,0,0,0) 55%, rgba(0,0,0,.35) 100%)'}} />
      <Progress />
      <Graphics />
      <Captions />
      {guides ? <div style={{position: 'absolute', inset: `${SAFE.top - 15}px ${SAFE.right}px ${SAFE.bottom}px ${SAFE.left}px`, border: '4px dashed cyan'}} /> : null}
    </AbsoluteFill>
  );
};
