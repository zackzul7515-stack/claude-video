import React from 'react';
import {AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {T} from './timing';
import {Stage} from './Stage';
import {Words} from './Words';

export const CitraIntro: React.FC = () => {
  const f = useCurrentFrame();
  const flash = f >= T.logo ? Math.exp(-(f - T.logo) / 5) * 0.55 : 0;
  const vignette = interpolate(f, [T.logo, T.name], [0.55, 0.16], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Stage />
      <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 46%, transparent 52%, rgba(30,4,2,${vignette}) 115%)`}} />
      <AbsoluteFill style={{background: '#ffe9b8', opacity: flash}} />
      <Words />
      <Audio src={staticFile('citra/music.wav')} />
    </AbsoluteFill>
  );
};
