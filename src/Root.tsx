import React from 'react';
import {Composition} from 'remotion';
import {Vlog, TOTAL, FPS} from './Vlog';
export const Root: React.FC = () => (
  <Composition id="Vlog" component={Vlog} durationInFrames={TOTAL} fps={FPS} width={1080} height={1920} defaultProps={{guides: false}} />
);
