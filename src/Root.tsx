import React from 'react';
import {Composition, Still} from 'remotion';
import {Review} from './Review';
import {Carta, CartaStill} from './carta/Carta';
import {TOTAL} from './carta/data';
import timeline from './timeline.json';

export const Root: React.FC = () => (
  <>
    <Composition id="Review" component={Review} durationInFrames={timeline.frames} fps={timeline.fps} width={1080} height={1920} defaultProps={{guides: false}} />
    <Composition id="ReviewGuides" component={Review} durationInFrames={timeline.frames} fps={timeline.fps} width={1080} height={1920} defaultProps={{guides: true}} />
    <Composition id="Carta" component={Carta} durationInFrames={TOTAL} fps={30} width={1080} height={1920} />
    <Still id="CartaPoster" component={CartaStill} width={1080} height={1920} />
  </>
);
