import React, {useMemo} from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {timeline as defaultTimeline, Timeline, Word} from './data';
import {BODY, C} from './theme';

type Page = {words: Word[]; start: number; end: number};
const MAX_CHARS = 16;
const paginate = (timeline: Timeline): Page[] => {
  const segEnd = (id: string) => {
    const s = timeline.segments.find((x) => x.id === id)!;
    return s.from_ + s.dur;
  };
  const out: Page[] = [];
  let cur: Word[] = [];
  const flush = () => {
    if (cur.length) out.push({words: cur, start: cur[0].s, end: segEnd(cur[0].seg) / timeline.fps});
    cur = [];
  };
  for (const w of timeline.words) {
    const len = cur.reduce((n, x) => n + x.t.length + 1, 0) + w.t.length;
    if (cur.length && (cur[0].seg !== w.seg || cur.length >= 4 || len > MAX_CHARS || /[.?!]$/.test(cur[cur.length - 1].t))) flush();
    cur.push(w);
  }
  flush();
  out.forEach((p, i) => {
    if (out[i + 1]) p.end = Math.min(p.end, out[i + 1].start);
  });
  return out;
};

export const Captions: React.FC<{timeline?: Timeline}> = ({timeline = defaultTimeline}) => {
  const pages = useMemo(() => paginate(timeline), [timeline]);
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const page = pages.find((p) => frame >= Math.round(p.start * fps) && frame < Math.round(p.end * fps));
  if (!page) return null;
  const active = page.words.reduce((a, w, i) => (frame >= Math.round(w.s * fps) ? i : a), 0);
  return (
    <div style={{position: 'absolute', left: 120, width: 840, top: 1130, height: 280, display: 'flex', flexWrap: 'wrap', alignContent: 'center', justifyContent: 'center', gap: '6px 34px'}}>
      {page.words.map((w, i) => {
        const start = Math.round(w.s * fps);
        const p = spring({frame: frame - start, fps, config: {damping: 13, stiffness: 260, mass: 0.6}});
        const on = i === active;
        return (
          <span
            key={i}
            style={{
              fontFamily: BODY, fontWeight: 900, fontSize: 80, lineHeight: 1.12, textTransform: 'uppercase', letterSpacing: -1,
              color: on ? C.yellow : '#fff', opacity: frame >= start ? 1 : 0.4,
              transform: `translateY(${interpolate(p, [0, 1], [10, 0])}px) scale(${interpolate(p, [0, 1], [0.86, on ? 1.06 : 1])})`,
              WebkitTextStroke: '14px #101010', paintOrder: 'stroke fill', textShadow: '0 8px 18px rgba(0,0,0,.45)',
            }}
          >
            {w.t.replace(/[.,]+$/, '')}
          </span>
        );
      })}
    </div>
  );
};
