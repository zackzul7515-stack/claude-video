import React from 'react';
import {Composition} from 'remotion';
import {Review} from './Review';
import timeline from './timeline.json';
import {Film3D} from './golden/Film3D';
import {GoldenBliss} from './golden/GoldenBliss';
import {FPS, TOTAL} from './golden/engine';

export const Root: React.FC = () => (
  <>
    <Composition id="Review" component={Review} durationInFrames={timeline.frames} fps={timeline.fps} width={1080} height={1920} defaultProps={{guides: false}} />
    <Composition id="ReviewGuides" component={Review} durationInFrames={timeline.frames} fps={timeline.fps} width={1080} height={1920} defaultProps={{guides: true}} />
    <Composition id="GoldenFilm3D" component={Film3D} durationInFrames={TOTAL} fps={FPS} width={1080} height={1920} defaultProps={{samples: 14, scale: 1}} />
    <Composition id="GoldenBliss" component={GoldenBliss} durationInFrames={TOTAL} fps={FPS} width={1080} height={1920} defaultProps={{guides: false}} />
  </>
);
