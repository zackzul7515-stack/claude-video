// Edit the on-screen words here. Captions are off (LINES is empty); add lines to bring them back.
// e.g. {shot: 'b5', at: 0.3, end: 3.2, text: 'So *brave*'}
// `shot` = id in edl.json, `at` = seconds into that shot.
// *word* = accent colour.
export type Line = {shot: string; at: number; end: number; text: string; up?: number};
export const LINES: Line[] = [];
// Chapters left out here get the water transition but no title.
export const CHAPTERS: Partial<Record<number, {title: string; time: string}>> = {
  1: {title: 'We’re here', time: '2:08 PM'},
  3: {title: 'Slide time', time: '3:11 PM'},
};
