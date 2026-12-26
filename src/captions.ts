// Edit the on-screen words here. `shot` = id in edl.json, `at` = seconds into that shot.
// *word* = accent colour.
export type Line = {shot: string; at: number; end: number; text: string; up?: number};
export const LINES: Line[] = [
  {shot: 'h1', at: 0.1, end: 1.5, text: 'One *giant* roof'},
  {shot: 'h2', at: 0.05, end: 1.4, text: '*Zero* dry kids'},
  {shot: 'a1', at: 1.5, end: 3.2, text: 'We made it', up: 330},
  {shot: 'a3', at: 0.1, end: 1.8, text: '*Tickets* first'},
  {shot: 'a5', at: 0.3, end: 3.0, text: 'then straight to the *water*'},
  {shot: 'b1', at: 1.3, end: 3.4, text: 'The *smallest* swimmer here'},
  {shot: 'b3', at: 0.3, end: 3.2, text: 'Small slide to *warm up*'},
  {shot: 'b5', at: 0.3, end: 3.2, text: 'then a *bigger* one'},
  {shot: 'b6', at: 0.5, end: 3.4, text: 'That *smile* says it all'},
  {shot: 'c2', at: 0.3, end: 2.5, text: 'The *orange* one'},
  {shot: 'c3', at: 0.3, end: 3.0, text: 'The *splashy* one'},
  {shot: 'c4', at: 0.3, end: 3.3, text: 'And the *twisty* one'},
  {shot: 'c8', at: 0.5, end: 2.9, text: 'Ready for *round two*'},
  {shot: 'd2', at: 0.3, end: 2.4, text: 'Grown-ups get a *turn* too'},
  {shot: 'd3', at: 0.1, end: 1.6, text: 'Just hold on and *smile*'},
  {shot: 'd4', at: 0.4, end: 2.2, text: 'Easy does it'},
  {shot: 'd4', at: 2.9, end: 4.0, text: '*Splash!*'},
  {shot: 'd5', at: 0.2, end: 2.7, text: 'Or just *sit*. Smart move.'},
  {shot: 'e1', at: 1.3, end: 2.9, text: 'One *last* swim'},
  {shot: 'e2', at: 0.4, end: 3.4, text: 'Wet hair, *big* smiles'},
];
export const CHAPTERS: Record<number, {title: string; time: string}> = {
  1: {title: 'Arrival', time: '2:08 PM'},
  2: {title: 'Little splash', time: '2:41 PM'},
  3: {title: 'Big slides', time: '3:11 PM'},
  4: {title: 'Balance test', time: '4:58 PM'},
  5: {title: 'Last dip', time: '5:16 PM'},
};
