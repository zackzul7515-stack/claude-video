import React, {useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {createWorld, World} from './world';

/** The Three.js world, drawn once per Remotion frame. Nothing depends on wall-clock time. */
export const Stage: React.FC = () => {
  const f = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const ref = useRef<HTMLCanvasElement>(null);
  const [world, setWorld] = useState<World | null>(null);
  const [handle] = useState(() => delayRender('three world', {timeoutInMilliseconds: 240000}));

  useEffect(() => {
    let w: World | null = null;
    let off = false;
    const load = (n: string) => new THREE.TextureLoader().loadAsync(staticFile(`citra/${n}.png`));
    Promise.all([load('logo-map'), load('logo-map-gold')]).then(([red, gold]) => {
      if (off || !ref.current) return;
      // `--scale=2` raises devicePixelRatio: draw the 3D at that true resolution too
      w = createWorld(ref.current, width, height, {red, gold}, window.devicePixelRatio);
      setWorld(w);
    });
    return () => {
      off = true;
      w?.dispose();
    };
  }, [width, height]);

  React.useLayoutEffect(() => {
    if (!world) return;
    world.render(f);
    continueRender(handle);
  }, [world, f, handle]);

  return <canvas ref={ref} style={{width, height, display: 'block'}} />;
};
