// Edit the on-screen words here. Captions are off (LINES is empty); add lines to bring them back.
// e.g. {shot: 'b5', at: 0.3, end: 3.2, text: 'So *brave*'}
// `shot` = id in edl.json, `at` = seconds into that shot.
// *word* = accent colour.
export type Line = {shot: string; at: number; end: number; text: string; up?: number};
export const LINES: Line[] = [];
export const CHAPTERS: Record<number, {title: string; time: string}> = {
  1: {title: 'We’re here', time: '2:08 PM'},
  2: {title: 'Little one', time: '2:41 PM'},
  3: {title: 'Slide time', time: '3:11 PM'},
  4: {title: 'Our turn', time: '4:58 PM'},
  5: {title: 'One last swim', time: '5:16 PM'},
};
