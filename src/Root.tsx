import React from 'react';
import {Composition} from 'remotion';
import {Review} from './Review';
import {Kejar, KejarMenu, MENU_RANGE} from './kejar/Kejar';
import kejar from './kejar/timeline.json';
import timeline from './timeline.json';

export const Root: React.FC = () => (
  <>
    <Composition id="Review" component={Review} durationInFrames={timeline.frames} fps={timeline.fps} width={1080} height={1920} defaultProps={{guides: false}} />
    <Composition id="ReviewGuides" component={Review} durationInFrames={timeline.frames} fps={timeline.fps} width={1080} height={1920} defaultProps={{guides: true}} />
    <Composition id="Kejar" component={Kejar} durationInFrames={kejar.frames} fps={kejar.fps} width={1080} height={1920} defaultProps={{guides: false}} />
    <Composition id="KejarMenu" component={KejarMenu} durationInFrames={MENU_RANGE[1] - MENU_RANGE[0]} fps={kejar.fps} width={1080} height={1920} defaultProps={{guides: false}} />
    <Composition id="KejarGuides" component={Kejar} durationInFrames={kejar.frames} fps={kejar.fps} width={1080} height={1920} defaultProps={{guides: true}} />
  </>
);
