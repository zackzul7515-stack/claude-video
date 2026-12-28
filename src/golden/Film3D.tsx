import React, {useCallback, useEffect, useRef, useState} from 'react';
import {continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Engine} from './engine';

/** Three.js layer only: no words. */
export const Film3D: React.FC<{samples: number; scale: number}> = ({samples, scale}) => {
  const frame = useCurrentFrame(), {width, height} = useVideoConfig();
  const engine = useRef<Engine | null>(null), [ready, setReady] = useState(false), [boot] = useState(() => delayRender('Loading 3D'));
  const mount = useCallback((c: HTMLCanvasElement | null) => {
    if (!c || engine.current) return;
    const e = (engine.current = new Engine(c, Math.round(width * scale), Math.round(height * scale)));
    e.load((n) => staticFile(`golden/${n}.jpg`)).then(() => { setReady(true); continueRender(boot); });
  }, []);
  useEffect(() => { if (!ready) return; const h = delayRender(`3D frame ${frame}`, {timeoutInMilliseconds: 240000}); engine.current!.render(frame, samples); engine.current!.r.getContext().finish(); continueRender(h); }, [frame, ready, samples]);
  return <canvas ref={mount} style={{width, height, display: 'block'}} />;
};
