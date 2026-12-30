import React from 'react';
import {Composition} from 'remotion';
import {Review} from './Review';
import {CitraIntro} from './citra/CitraIntro';
import {DURATION, FPS} from './citra/timing';
import timeline from './timeline.json';

export const Root: React.FC = () => (
  <>
    <Composition id="Review" component={Review} durationInFrames={timeline.frames} fps={timeline.fps} width={1080} height={1920} defaultProps={{guides: false}} />
    <Composition id="ReviewGuides" component={Review} durationInFrames={timeline.frames} fps={timeline.fps} width={1080} height={1920} defaultProps={{guides: true}} />
    <Composition id="Citra" component={CitraIntro} durationInFrames={DURATION} fps={FPS} width={1920} height={1080} />
    <Composition id="CitraVertical" component={CitraIntro} durationInFrames={DURATION} fps={FPS} width={1080} height={1920} />
  </>
);
