import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useDelayRender} from 'remotion';
import {CitraScene} from './scene';
import {Words} from './Words';

/** quality scales the number of blur samples per frame; scale the 3D resolution. */
export const CitraLogo: React.FC<{quality: number; scale: number}> = ({quality, scale}) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<CitraScene | null>(null);
  const frame = useCurrentFrame();
  const {delayRender, continueRender} = useDelayRender();
  useLayoutEffect(() => {
    const h = delayRender(`3D frame ${frame}`, {timeoutInMilliseconds: 240000});
    scene.current ??= new CitraScene(canvas.current!, Math.round(1080 * scale), Math.round(1920 * scale), quality);
    scene.current.render(frame);
    continueRender(h);
  }, [frame, quality, scale, delayRender, continueRender]);
  return (
    <AbsoluteFill style={{backgroundColor: '#070406'}}>
      <canvas ref={canvas} style={{width: 1080, height: 1920}} />
      <Words />
      <Audio src={staticFile('citra-sound.wav')} />
    </AbsoluteFill>
  );
};
