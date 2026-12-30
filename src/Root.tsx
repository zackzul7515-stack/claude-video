import React from 'react';
import {Composition} from 'remotion';
import {Review} from './Review';
import {CitraLogo} from './citra/CitraLogo';
import {DURATION, FPS} from './citra/timing';
import timeline from './timeline.json';

export const Root: React.FC = () => (
  <>
    <Composition id="Review" component={Review} durationInFrames={timeline.frames} fps={timeline.fps} width={1080} height={1920} defaultProps={{guides: false}} />
    <Composition id="ReviewGuides" component={Review} durationInFrames={timeline.frames} fps={timeline.fps} width={1080} height={1920} defaultProps={{guides: true}} />
    <Composition id="CitraLogo" component={CitraLogo} durationInFrames={DURATION * FPS} fps={FPS} width={1080} height={1920} defaultProps={{quality: 1, scale: 1}} />
  </>
);
