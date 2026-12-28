import React from 'react';
import {Composition} from 'remotion';
import {Review} from './Review';
import {MusicVideo} from './mv/MusicVideo';
import {tl} from './mv/lib';
import timeline from './timeline.json';

export const Root: React.FC = () => (
  <>
    <Composition id="Review" component={Review} durationInFrames={timeline.frames} fps={timeline.fps} width={1080} height={1920} defaultProps={{guides: false}} />
    <Composition id="ReviewGuides" component={Review} durationInFrames={timeline.frames} fps={timeline.fps} width={1080} height={1920} defaultProps={{guides: true}} />
    <Composition id="MusicVideo" component={MusicVideo} durationInFrames={tl.frames} fps={tl.fps} width={1080} height={1920} defaultProps={{guides: false, base: 'duson-base.mp4', text: false}} />
    {/* real 4K: render with --scale 2 */}
    <Composition id="MusicVideo4K" component={MusicVideo} durationInFrames={tl.frames} fps={tl.fps} width={1080} height={1920} defaultProps={{guides: false, base: 'duson-base-4k.mp4', text: false}} />
    <Composition id="MusicVideoGuides" component={MusicVideo} durationInFrames={tl.frames} fps={tl.fps} width={1080} height={1920} defaultProps={{guides: true, base: 'duson-base.mp4', text: false}} />
  </>
);
