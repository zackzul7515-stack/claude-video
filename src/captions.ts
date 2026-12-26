// Edit the on-screen words here. `shot` = id in edl.json, `at` = seconds into that shot.
// *word* = accent colour.
export type Line = {shot: string; at: number; end: number; text: string; up?: number};
export const LINES: Line[] = [
  {shot: 'h1', at: 0.1, end: 1.5, text: 'Our kind of *day*'},
  {shot: 'h2', at: 0.05, end: 1.4, text: 'All *together*'},
  {shot: 'a1', at: 1.2, end: 3.2, text: 'We made it', up: 330},
  {shot: 'a5', at: 0.3, end: 3, text: 'Everybody *in*'},
  {shot: 'b1', at: 1.3, end: 3.4, text: 'Our *little* one'},
  {shot: 'b3', at: 0.3, end: 3.2, text: 'Always *close by*'},
  {shot: 'b5', at: 0.3, end: 3.2, text: 'So *brave*'},
  {shot: 'b6', at: 0.5, end: 3.4, text: 'That *smile*'},
  {shot: 'c2', at: 0.3, end: 2.5, text: 'No *fear*'},
  {shot: 'c3', at: 0.8, end: 3.4, text: '*Again,* again!'},
  {shot: 'c6', at: 0.3, end: 2.5, text: 'Happiest in the *water*', up: 390},
  {shot: 'c8', at: 0.5, end: 2.9, text: 'Not *tired* yet'},
  {shot: 'd2', at: 0.3, end: 2.4, text: 'Grown-ups *play* too'},
  {shot: 'd3', at: 0.1, end: 1.6, text: 'Just hold on and *smile*'},
  {shot: 'd4', at: 0.4, end: 2.2, text: 'Easy does it'},
  {shot: 'd4', at: 2.9, end: 4, text: '*Oops!*'},
  {shot: 'd5', at: 0.2, end: 2.7, text: 'Time for a little *break*'},
  {shot: 'e1', at: 1.3, end: 2.9, text: 'Five more *minutes*'},
  {shot: 'e2', at: 0.4, end: 3.4, text: 'These are the *best* days'},
];
export const CHAPTERS: Record<number, {title: string; time: string}> = {
  1: {title: 'We’re here', time: '2:08 PM'},
  2: {title: 'Little one', time: '2:41 PM'},
  3: {title: 'Slide time', time: '3:11 PM'},
  4: {title: 'Our turn', time: '4:58 PM'},
  5: {title: 'One last swim', time: '5:16 PM'},
};
