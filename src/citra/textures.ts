import * as THREE from 'three';
import {rng} from './timing';

type C = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
export const canvas = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!] as const;
};
export const toTex = (c: HTMLCanvasElement, srgb = true) => {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
};

// ---- awan larat vocabulary -------------------------------------------------
const leaf = (g: C, x: number, y: number, a: number, len: number, w: number, curl = 0.35) => {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.beginPath();
  g.moveTo(0, 0);
  g.bezierCurveTo(len * 0.2, -w, len * 0.7, -w * 1.1, len, len * curl * 0.6);
  g.bezierCurveTo(len * 0.75, -w * 0.05, len * 0.45, w * 0.75, 0, 0);
  g.fill();
  g.restore();
};
export const flower = (g: C, x: number, y: number, r: number, cols: string[], n = 8) => {
  cols.forEach((c, i) => {
    const q = r * (1 - i / (cols.length + 0.3));
    g.fillStyle = c;
    for (let k = 0; k < n; k++) {
      const a = ((k + (i % 2) / 2) / n) * TAU;
      g.beginPath();
      g.ellipse(x + Math.cos(a) * q * 0.55, y + Math.sin(a) * q * 0.55, q * 0.46, q * 0.25, a, 0, TAU);
      g.fill();
    }
  });
};
/** A curling tendril with leaves on both sides. */
const tendril = (g: C, x: number, y: number, a: number, size: number, dir: number, cStem: string, cLeaf: string[], turns = 1.35) => {
  const N = 46;
  const pts: [number, number, number][] = [];
  let px = x, py = y, ang = a;
  const step = (size * 3.1) / N;
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    pts.push([px, py, ang]);
    const s = step * (1 - u * 0.72);
    ang += (dir * turns * TAU * (0.35 + 1.5 * u)) / N / 1.1;
    px += Math.cos(ang) * s;
    py += Math.sin(ang) * s;
  }
  for (let i = 3; i < N - 4; i += 5) {
    const [lx, ly, la] = pts[i];
    const l = size * 0.52 * (1 - (i / N) * 0.62);
    g.fillStyle = cLeaf[(i / 5) % cLeaf.length | 0];
    const out = -dir;
    g.save();
    g.translate(lx, ly);
    g.rotate(la);
    g.scale(1, out);
    leaf(g, 0, 0, 0.75, l, l * 0.34);
    g.restore();
  }
  g.strokeStyle = cStem;
  g.lineCap = 'round';
  for (let i = 0; i < N; i++) {
    g.lineWidth = size * 0.085 * (1 - (i / N) * 0.6);
    g.beginPath();
    g.moveTo(pts[i][0], pts[i][1]);
    g.lineTo(pts[i + 1][0], pts[i + 1][1]);
    g.stroke();
  }
  const e = pts[N];
  g.fillStyle = cLeaf[0];
  g.beginPath();
  g.arc(e[0], e[1], size * 0.1, 0, TAU);
  g.fill();
};

// ---- wau bulan --------------------------------------------------------------
// drawn in a 2000 x 2600 space, mirrored about x = 1000
const wingPath = (g: C, k = 1) => {
  const cx = 1000, cy = 800;
  const p = (x: number, y: number) => [cx + (x - cx) * (1 - (1 - k) * 0.55), cy + (y - cy) * k] as const;
  const q = (a: number[], f: 'moveTo' | 'bezierCurveTo') => {
    const o: number[] = [];
    for (let i = 0; i < a.length; i += 2) o.push(...p(a[i], a[i + 1]));
    (g[f] as (...n: number[]) => void)(...o);
  };
  g.beginPath();
  q([1000, 560], 'moveTo');
  q([1330, 500, 1700, 560, 1960, 640], 'bezierCurveTo');
  q([1900, 860, 1560, 1130, 1000, 1080], 'bezierCurveTo');
  q([440, 1130, 100, 860, 40, 640], 'bezierCurveTo');
  q([300, 560, 670, 500, 1000, 560], 'bezierCurveTo');
  g.closePath();
};
const moonPath = (g: C, k = 1) => {
  const R = 640 * (1 - (1 - k) * 0.22), r = 470 / (1 - (1 - k) * 0.3);
  const cy = 1790, iy = 1545 - (1 - k) * 40;
  // intersection of the two circles
  const d = cy - iy;
  const a = (R * R - r * r + d * d) / (2 * d);
  const h = Math.sqrt(R * R - a * a);
  const y = cy - a;
  g.beginPath();
  g.arc(1000, cy, R, Math.atan2(y - cy, h), Math.atan2(y - cy, -h), false);
  g.arc(1000, iy, r, Math.atan2(y - iy, -h), Math.atan2(y - iy, h), true);
  g.closePath();
};
const mirrored = (g: C, fn: () => void) => {
  fn();
  g.save();
  g.translate(2000, 0);
  g.scale(-1, 1);
  fn();
  g.restore();
};
export const WAU_ASPECT = 2600 / 2000;
export const wauTextures = (base: string, hue: 'red' | 'blue' | 'green') => {
  const S = 0.75;
  const pal = {
    red: {in: '#2a0508', leaf: ['#f6c544', '#e4572e', '#ffe08a'], acc: '#1f8a5b'},
    blue: {in: '#07122e', leaf: ['#f6c544', '#39a0c8', '#ffe08a'], acc: '#d8342b'},
    green: {in: '#04231a', leaf: ['#f6c544', '#3fae6a', '#ffe08a'], acc: '#d8342b'},
  }[hue];
  const mk = (draw: (g: C) => void) => {
    const [c, g] = canvas(2000 * S, 2600 * S);
    g.scale(S, S);
    draw(g);
    return toTex(c);
  };
  const back = mk((g) => {
    // spine, bow (busur), head
    g.fillStyle = '#d9a441';
    g.fillRect(988, 150, 24, 2330);
    g.strokeStyle = '#d9a441';
    g.lineWidth = 20;
    g.beginPath();
    g.moveTo(640, 360);
    g.quadraticCurveTo(1000, 170, 1360, 360);
    g.stroke();
    g.strokeStyle = '#fff1c4';
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(640, 360);
    g.lineTo(1360, 360);
    g.stroke();
    g.fillStyle = base;
    g.beginPath();
    g.moveTo(1000, 90);
    g.bezierCurveTo(1090, 250, 1120, 420, 1000, 600);
    g.bezierCurveTo(880, 420, 910, 250, 1000, 90);
    g.fill();
    // waist
    g.beginPath();
    g.moveTo(1000, 1000);
    g.bezierCurveTo(1190, 1250, 1130, 1700, 1000, 2060);
    g.bezierCurveTo(870, 1700, 810, 1250, 1000, 1000);
    g.fill();
    for (const [p, cols] of [[wingPath, 0], [moonPath, 1]] as const) {
      void cols;
      p(g, 1);
      g.fillStyle = '#f2c14a';
      g.fill();
      p(g, 0.95);
      g.fillStyle = base;
      g.fill();
      p(g, 0.84);
      g.fillStyle = '#f2c14a';
      g.fill();
      p(g, 0.815);
      g.fillStyle = pal.in;
      g.fill();
    }
  });
  const front = mk((g) => {
    const L = pal.leaf;
    g.save();
    wingPath(g, 0.86);
    g.clip();
    mirrored(g, () => {
      tendril(g, 1090, 850, -0.2, 190, 1, L[0], L);
      tendril(g, 1120, 760, 0.3, 170, -1, L[0], [L[1], L[0]]);
      tendril(g, 1330, 800, 0.1, 170, 1, L[0], L);
      tendril(g, 1420, 740, 0.2, 150, -1, L[0], [L[2], L[1]]);
      tendril(g, 1590, 760, 0.05, 130, 1, L[0], L);
      tendril(g, 1680, 700, 0.0, 90, -1, L[0], [L[1], L[0]]);
      flower(g, 1330, 690, 60, ['#fff1c4', pal.acc, L[0]], 6);
      flower(g, 1560, 850, 55, ['#fff1c4', pal.acc, L[0]], 6);
    });
    g.restore();
    g.save();
    moonPath(g, 0.86);
    g.clip();
    mirrored(g, () => {
      tendril(g, 1060, 2250, 0.1, 165, -1, L[0], L);
      tendril(g, 1220, 2290, -0.5, 150, 1, L[0], [L[1], L[0]]);
      tendril(g, 1360, 2140, -0.8, 150, -1, L[0], L);
      tendril(g, 1460, 2010, -1.0, 130, 1, L[0], [L[2], L[1]]);
      tendril(g, 1540, 1840, -1.4, 105, -1, L[0], L);
      tendril(g, 1570, 1680, -1.6, 70, 1, L[0], [L[1], L[0]]);
      flower(g, 1265, 2170, 52, ['#fff1c4', pal.acc, L[0]], 6);
    });
    g.restore();
    // scallops along the bands
    g.fillStyle = '#ffe9a8';
    flower(g, 1000, 810, 190, ['#f2c14a', '#d8342b', '#fff1c4', pal.acc, '#f2c14a'], 10);
    flower(g, 1000, 2215, 120, ['#f2c14a', '#d8342b', '#fff1c4', pal.acc], 8);
    flower(g, 1000, 1400, 95, ['#f2c14a', '#fff1c4', pal.acc], 8);
    mirrored(g, () => {
      g.fillStyle = '#f2c14a';
      leaf(g, 1000, 1690, -1.1, 210, 60);
      leaf(g, 1000, 1850, -1.2, 170, 50);
      leaf(g, 1000, 1160, 1.2, 180, 50);
      leaf(g, 1000, 480, -1.25, 260, 50);
    });
    flower(g, 1000, 430, 55, ['#fff1c4', '#d8342b', '#f2c14a'], 6);
  });
  return {back, front};
};

// ---- wayang kulit -------------------------------------------------------------
/** Pohon beringin. Colour = light the hide lets through, alpha = how much hide there is. */
export const gununganTexture = () => {
  const [c, g] = canvas(1024, 1536);
  const M = (fn: () => void) => {
    fn();
    g.save();
    g.translate(1024, 0);
    g.scale(-1, 1);
    fn();
    g.restore();
  };
  const body = (k: number) => {
    const X = (x: number) => 512 + (x - 512) * k, Y = (y: number) => 760 + (y - 760) * k;
    g.beginPath();
    g.moveTo(X(512), Y(24));
    g.bezierCurveTo(X(560), Y(230), X(960), Y(470), X(950), Y(850));
    g.bezierCurveTo(X(940), Y(1060), X(850), Y(1130), X(760), Y(1160));
    g.lineTo(X(800), Y(1400));
    g.lineTo(X(224), Y(1400));
    g.lineTo(X(264), Y(1160));
    g.bezierCurveTo(X(174), Y(1130), X(84), Y(1060), X(74), Y(850));
    g.bezierCurveTo(X(64), Y(470), X(464), Y(230), X(512), Y(24));
    g.closePath();
  };
  g.fillStyle = '#1c0603';
  g.fillRect(500, 1380, 24, 156);
  body(1);
  g.fill();
  // flame-like leaves round the rim
  M(() => {
    for (let i = 0; i < 15; i++) {
      const u = i / 14, y = 150 + u * 900;
      const x = 512 + 445 * Math.sin(Math.min(1, u * 1.12) * 1.5) ** 0.95;
      g.fillStyle = '#1c0603';
      leaf(g, x - 26, y + 10, -1.0 + u * 0.7, 92, 34);
    }
  });
  // perforated border
  g.globalCompositeOperation = 'destination-out';
  g.setLineDash([3, 21]);
  g.lineCap = 'round';
  g.lineWidth = 11;
  body(0.94);
  g.stroke();
  g.setLineDash([]);
  g.lineWidth = 7;
  body(0.895);
  g.stroke();
  g.globalCompositeOperation = 'source-over';
  // carved-out openwork field, then the tree on top of it
  g.save();
  body(0.86);
  g.clip();
  g.globalCompositeOperation = 'destination-out';
  g.fillStyle = 'rgba(0,0,0,.93)';
  g.fillRect(0, 0, 1024, 1150);
  g.globalCompositeOperation = 'source-over';
  const D = '#250804', R = '#7a1408', O = '#8a3a08';
  g.fillStyle = D;
  g.beginPath();
  g.moveTo(440, 1160);
  g.bezierCurveTo(500, 1000, 480, 700, 505, 170);
  g.lineTo(519, 170);
  g.bezierCurveTo(544, 700, 524, 1000, 584, 1160);
  g.fill();
  M(() => {
    const rows: [number, number, number, number][] = [[1075, 0.0, 150, 1], [960, -0.35, 168, -1], [860, -0.1, 175, 1], [740, -0.5, 165, -1], [640, -0.25, 150, 1], [530, -0.6, 128, -1], [430, -0.5, 100, 1], [330, -0.8, 78, -1], [250, -0.8, 50, 1]];
    for (const [y, a, s, d] of rows) tendril(g, 520, y, a, s, d, D, [D, R, D, O]);
    tendril(g, 690, 1010, 0.1, 105, 1, D, [D, R]);
    tendril(g, 730, 830, -0.3, 105, -1, D, [D, O]);
    tendril(g, 690, 640, -0.6, 85, 1, D, [D, R]);
    g.fillStyle = R;
    // a pair of birds
    g.beginPath();
    g.ellipse(640, 556, 46, 22, -0.4, 0, TAU);
    g.fill();
    g.beginPath();
    g.arc(600, 535, 17, 0, TAU);
    g.fill();
    leaf(g, 665, 545, -0.2, 95, 20);
  });
  g.restore();
  // plinth
  g.globalCompositeOperation = 'destination-out';
  M(() => {
    for (let i = 0; i < 5; i++) {
      const x = 512 + 22 + i * 44;
      g.beginPath();
      g.moveTo(x, 1215);
      g.lineTo(x + 15, 1255);
      g.lineTo(x, 1295);
      g.lineTo(x - 15, 1255);
      g.fill();
      g.beginPath();
      g.arc(x + 22, 1330, 7, 0, TAU);
      g.arc(x + 22, 1185, 6, 0, TAU);
      g.fill();
    }
  });
  g.globalCompositeOperation = 'source-over';
  return toTex(c, false);
};

/** A refined (halus) prince in profile, facing right, standing on a naga-prowed base. */
export const puppetTexture = () => {
  const [c, g] = canvas(900, 1400);
  const D = '#1c0603', R = '#7a1408';
  g.fillStyle = D;
  g.strokeStyle = D;
  g.lineJoin = 'round';
  const poly = (p: number[][], closed = true) => {
    g.beginPath();
    g.moveTo(p[0][0], p[0][1]);
    for (const q of p.slice(1)) (q.length === 2 ? g.lineTo(q[0], q[1]) : q.length === 4 ? g.quadraticCurveTo(q[0], q[1], q[2], q[3]) : g.bezierCurveTo(q[0], q[1], q[2], q[3], q[4], q[5]));
    if (closed) g.closePath();
  };
  // rod
  g.fillRect(424, 900, 14, 500);
  // crown: tiered spire
  poly([[430, 40], [438, 120, 462, 150], [455, 175], [486, 190], [476, 222], [512, 240], [500, 275], [535, 296], [372, 316], [350, 280], [376, 262], [372, 230], [396, 212], [396, 180], [415, 160], [425, 120, 430, 40]]);
  g.fill();
  // back ornament of the crown (wing)
  poly([[380, 310], [250, 300, 205, 190], [232, 232, 280, 225], [240, 160, 262, 110], [285, 200, 345, 225], [400, 250, 400, 310]]);
  g.fill();
  // face, profile right
  poly([[380, 300], [534, 296], [540, 330], [578, 362], [592, 372], [566, 384], [570, 396], [556, 402], [562, 414], [545, 420], [540, 446, 500, 446], [470, 446], [468, 500], [392, 500], [396, 440], [360, 400, 380, 300]]);
  g.fill();
  // torso + collar
  poly([[372, 480], [490, 480], [545, 505, 560, 560], [530, 600, 500, 700], [492, 760], [372, 760], [365, 700], [330, 600, 312, 560], [325, 505, 372, 480]]);
  g.fill();
  // back arm, hand on hip
  g.lineWidth = 34;
  g.beginPath();
  g.moveTo(330, 550);
  g.quadraticCurveTo(200, 640, 235, 700);
  g.quadraticCurveTo(290, 770, 375, 765);
  g.stroke();
  // front arm raised, pointing
  g.beginPath();
  g.moveTo(545, 555);
  g.quadraticCurveTo(620, 690, 680, 640);
  g.lineTo(790, 505);
  g.stroke();
  g.lineWidth = 12;
  g.beginPath();
  g.moveTo(785, 510);
  g.lineTo(838, 440);
  g.moveTo(790, 510);
  g.lineTo(845, 488);
  g.stroke();
  // sarong and sash
  poly([[362, 740], [500, 740], [600, 860, 640, 1090], [560, 1110], [540, 1040], [520, 1130], [330, 1130], [250, 1090], [300, 900, 362, 740]]);
  g.fill();
  poly([[365, 750], [200, 800, 130, 960], [190, 930, 215, 950], [170, 1010, 185, 1070], [250, 900, 372, 850]]);
  g.fill();
  poly([[495, 750], [600, 770, 690, 900], [640, 890, 620, 905], [670, 960, 660, 1010], [600, 880, 490, 830]]);
  g.fill();
  // legs + base with naga prow
  g.fillRect(350, 1110, 46, 90);
  g.fillRect(486, 1110, 46, 90);
  poly([[330, 1180], [560, 1180], [580, 1200], [330, 1200]]);
  g.fill();
  poly([[190, 1200], [650, 1200], [740, 1200, 740, 1120], [735, 1080, 700, 1085], [720, 1050, 775, 1070], [830, 1130, 760, 1225], [720, 1275, 620, 1272], [240, 1272], [150, 1260, 110, 1160], [150, 1200, 190, 1200]]);
  g.fill();
  // coloured translucent panels
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = R;
  g.fillRect(360, 770, 160, 330);
  g.fillStyle = '#8a3a08';
  g.fillRect(372, 505, 120, 60);
  g.globalCompositeOperation = 'destination-out';
  // chisel work
  const dot = (x: number, y: number, r: number) => {
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
  };
  const dia = (x: number, y: number, w: number, h: number) => {
    poly([[x, y - h], [x + w, y], [x, y + h], [x - w, y]]);
    g.fill();
  };
  g.fillStyle = '#000';
  poly([[505, 340], [530, 330, 552, 350], [530, 356, 505, 340]]);
  g.fill();
  for (let i = 0; i < 7; i++) dot(392 + i * 21, 303, 5);
  for (let i = 0; i < 4; i++) dia(432, 150 + i * 40, 7 + i * 3, 13);
  for (let i = 0; i < 7; i++) dot(352 + i * 27, 540 - Math.sin((i / 6) * Math.PI) * -26, 6);
  for (let i = 0; i < 5; i++) dot(382 + i * 24, 745, 6);
  for (let r = 0; r < 8; r++) for (let i = -3; i <= 3; i++) dia(440 + i * (20 + r * 3.2) + (r % 2) * 10, 800 + r * 38, 6, 11);
  for (let i = 0; i < 6; i++) dot(290 - i * 25, 812 + i * 22, 6);
  for (let i = 0; i < 5; i++) dot(560 + i * 19, 800 + i * 20, 5);
  for (let i = 0; i < 14; i++) dia(230 + i * 34, 1236, 9, 15);
  for (let i = 0; i < 4; i++) dot(345 - i * 28, 262 - i * 12, 6);
  g.lineWidth = 4;
  g.strokeStyle = '#000';
  g.beginPath();
  g.moveTo(300, 595);
  g.lineTo(322, 622);
  g.moveTo(592, 640);
  g.lineTo(616, 616);
  g.moveTo(745, 545);
  g.lineTo(768, 562);
  g.stroke();
  g.globalCompositeOperation = 'source-over';
  return toTex(c, false);
};

// ---- songket -------------------------------------------------------------------
export const songketTexture = () => {
  const [c, g] = canvas(1024, 1024);
  g.fillStyle = '#6d0710';
  g.fillRect(0, 0, 1024, 1024);
  const n = 4, s = 1024 / n;
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= n; j++)
      for (const o of [0, 0.5]) {
        const x = (i + o) * s, y = (j + o) * s;
        g.strokeStyle = '#c8922c';
        for (const [r, w] of [[0.46, 5], [0.4, 3]]) {
          g.lineWidth = w;
          g.beginPath();
          g.moveTo(x, y - r * s);
          g.lineTo(x + r * s, y);
          g.lineTo(x, y + r * s);
          g.lineTo(x - r * s, y);
          g.closePath();
          g.stroke();
        }
        flower(g, x, y, s * 0.2, ['#e8b84a', '#8a1018', '#f7dc8c'], 8);
        g.fillStyle = '#e8b84a';
        for (let k = 0; k < 4; k++) {
          const a = (k / 4) * TAU;
          g.beginPath();
          g.arc(x + Math.cos(a) * s * 0.29, y + Math.sin(a) * s * 0.29, 6, 0, TAU);
          g.fill();
        }
      }
  // woven threads
  for (let y = 0; y < 1024; y += 4) {
    g.fillStyle = 'rgba(20,0,0,.22)';
    g.fillRect(0, y, 1024, 1.5);
    g.fillRect(y, 0, 1, 1024);
  }
  const t = toTex(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

// ---- rebana ubi ------------------------------------------------------------------
export const drumFace = (v: number) => {
  const [c, g] = canvas(1024, 1024);
  const cols = [['#c8161d', '#f2b632', '#0f6b46'], ['#0d4f8a', '#f2b632', '#c8161d'], ['#0f6b46', '#f2b632', '#c8161d']][v % 3];
  g.translate(512, 512);
  g.fillStyle = '#efe0bd';
  g.beginPath();
  g.arc(0, 0, 512, 0, TAU);
  g.fill();
  const N = 16;
  for (let i = 0; i < N; i++) {
    g.save();
    g.rotate((i / N) * TAU);
    g.fillStyle = cols[i % 2 ? 0 : 2];
    g.beginPath();
    g.moveTo(0, -190);
    g.bezierCurveTo(70, -260, 110, -380, 20, -470);
    g.bezierCurveTo(10, -380, -40, -300, 0, -190);
    g.fill();
    g.fillStyle = cols[1];
    g.beginPath();
    g.ellipse(-44, -400, 15, 38, 0.2, 0, TAU);
    g.fill();
    g.restore();
  }
  g.lineWidth = 16;
  for (const [r, k] of [[484, 0], [178, 0], [152, 1]]) {
    g.strokeStyle = cols[k];
    g.beginPath();
    g.arc(0, 0, r, 0, TAU);
    g.stroke();
  }
  flower(g, 0, 0, 140, [cols[0], cols[1], '#fff3d2', cols[2], cols[1]], 8);
  // hide mottling
  const r = rng(5 + v);
  for (let i = 0; i < 500; i++) {
    g.fillStyle = `rgba(90,50,10,${0.05 * r()})`;
    g.beginPath();
    g.arc((r() - 0.5) * 1000, (r() - 0.5) * 1000, 10 + r() * 50, 0, TAU);
    g.fill();
  }
  return toTex(c);
};
export const drumBody = (v: number) => {
  const [c, g] = canvas(1024, 512);
  const cols = [['#b3121a', '#f2b632', '#0f6b46'], ['#0d4f8a', '#f2b632', '#c8161d'], ['#0f6b46', '#f2b632', '#c8161d']][v % 3];
  g.fillStyle = cols[0];
  g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 16; i++) {
    const x = i * 64;
    g.fillStyle = cols[1];
    g.beginPath();
    g.moveTo(x, 512);
    g.lineTo(x + 32, 230);
    g.lineTo(x + 64, 512);
    g.fill();
    g.fillStyle = cols[2];
    g.beginPath();
    g.moveTo(x + 12, 512);
    g.lineTo(x + 32, 330);
    g.lineTo(x + 52, 512);
    g.fill();
    flower(g, x + 32, 120, 30, ['#f7dc8c', cols[2], '#f2b632'], 6);
  }
  g.fillStyle = cols[1];
  g.fillRect(0, 40, 1024, 10);
  g.fillRect(0, 190, 1024, 10);
  return toTex(c);
};

// ---- halo behind the logo -----------------------------------------------------------
export const haloTexture = () => {
  const [c, g] = canvas(2048, 2048);
  g.translate(1024, 1024);
  g.fillStyle = g.strokeStyle = '#fff';
  const ring = (r: number, w: number) => {
    g.lineWidth = w;
    g.beginPath();
    g.arc(0, 0, r, 0, TAU);
    g.stroke();
  };
  ring(1000, 6); ring(976, 3); ring(800, 5); ring(560, 5); ring(540, 2);
  const N = 32;
  for (let i = 0; i < N; i++) {
    g.save();
    g.rotate((i / N) * TAU);
    // pucuk rebung: bamboo-shoot triangles
    for (const [k, w] of [[1, 5], [0.72, 4], [0.45, 3]]) {
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(-76 * k, -806);
      g.lineTo(0, -806 - 165 * k);
      g.lineTo(76 * k, -806);
      g.stroke();
    }
    g.restore();
  }
  for (let i = 0; i < 16; i++) {
    g.save();
    g.rotate((i / 16) * TAU);
    if (i % 2) g.scale(-1, 1);
    tendril(g, 0, -575, -1.2, 84, 1, '#fff', ['#fff']);
    g.restore();
  }
  return toTex(c, false);
};

export const waterNormals = () => {
  const n = 256;
  const h = new Float32Array(n * n);
  const r = rng(11);
  for (let w = 0; w < 46; w++) {
    const kx = Math.round((r() - 0.5) * 18), ky = Math.round((r() - 0.5) * 18), p = r() * TAU;
    const a = 1 / (1 + Math.hypot(kx, ky)) ;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) h[y * n + x] += a * Math.sin(((kx * x + ky * y) / n) * TAU + p);
  }
  const d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const dx = (h[y * n + ((x + 1) % n)] - h[y * n + ((x + n - 1) % n)]) * 3;
      const dy = (h[((y + 1) % n) * n + x] - h[((y + n - 1) % n) * n + x]) * 3;
      const l = Math.hypot(dx, dy, 1), i = (y * n + x) * 4;
      d[i] = (-dx / l * 0.5 + 0.5) * 255;
      d[i + 1] = (-dy / l * 0.5 + 0.5) * 255;
      d[i + 2] = (1 / l * 0.5 + 0.5) * 255;
      d[i + 3] = 255;
    }
  const t = new THREE.DataTexture(d, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
};
