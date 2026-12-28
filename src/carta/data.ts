// face = [centre x, centre y, face width] in pixels of the cut-out, so everyone is framed alike.
export type Person = {id: string; role: string; name: string[]; line: string; face: [number, number, number]; size: [number, number]; zoom?: number; bars: number};
export const PEOPLE: Person[] = [
  {id: 'fadil', role: 'Pengerusi', name: ['Fadil Turbo'], line: 'Nakhoda yang teguh di hadapan', face: [400, 250, 250], size: [768, 1024], bars: 2},
  {id: 'poyie', role: 'Timbalan Pengerusi 1', name: ['Poyie Gasi'], line: 'Gagah menggalas amanah', face: [480, 270, 190], size: [894, 894], bars: 2},
  {id: 'jemi', role: 'Timbalan Pengerusi 2', name: ['Jemi Intan', 'Berlian'], line: 'Bersinar bak permata', face: [282, 445, 150], size: [576, 1024], bars: 2},
  {id: 'emie', role: 'Setiausaha', name: ['Emie', 'Sukmasari'], line: 'Penyusun kata, penggerak bicara', face: [492, 605, 148], size: [1024, 1280], bars: 2},
  {id: 'fendi', role: 'Bendahari', name: ['Fendi Kenali'], line: 'Penjaga khazanah, pemegang amanah', face: [452, 310, 210], size: [960, 1280], bars: 2},
  {id: 'raden', role: 'Ahli Jawatankuasa', name: ['Raden', 'Mas Uji'], line: 'Berjiwa pahlawan', face: [235, 310, 195], size: [593, 1042], bars: 1.5},
  {id: 'ajea', role: 'Ahli Jawatankuasa', name: ['Ajea Geting'], line: 'Bersemangat waja', face: [460, 410, 230], size: [960, 1280], bars: 1.5},
  {id: 'amran', role: 'Ahli Jawatankuasa', name: ['Amran DBA'], line: 'Teguh berbakti', face: [324, 292, 297], size: [860, 1120], zoom: 1.12, bars: 1.5},
  {id: 'man', role: 'Ahli Jawatankuasa', name: ['Man Khan'], line: 'Setia pada warisan', face: [395, 330, 320], size: [894, 894], zoom: 1.3, bars: 1.5},
];
export const FPS = 30;
export const BAR = 72; // 4 beats at 100 bpm
export const OPEN = 2 * BAR, CHART = 5 * BAR, CLOSE = 2 * BAR;
let t = OPEN;
export const CAST = PEOPLE.map((p) => { const from = t; t += p.bars * BAR; return {...p, from, dur: p.bars * BAR}; });
export const CHART_AT = t;
export const TOTAL = t + CHART + CLOSE;
