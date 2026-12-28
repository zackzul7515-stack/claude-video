import React from 'react';
import {Composition} from 'remotion';
import {Review} from './Review';
import {Citra, DURATION, FPS} from './citra/Citra';
import {CitraShort, SHORT_DURATION} from './citra/CitraShort';
import timeline from './timeline.json';

export const Root: React.FC = () => (
  <>
    <Composition id="Review" component={Review} durationInFrames={timeline.frames} fps={timeline.fps} width={1080} height={1920} defaultProps={{guides: false}} />
    <Composition id="ReviewGuides" component={Review} durationInFrames={timeline.frames} fps={timeline.fps} width={1080} height={1920} defaultProps={{guides: true}} />
    <Composition id="Citra" component={Citra} durationInFrames={DURATION} fps={FPS} width={1080} height={1920} />
    <Composition id="CitraShort" component={CitraShort} durationInFrames={SHORT_DURATION} fps={FPS} width={1080} height={1920} />
  </>
);
