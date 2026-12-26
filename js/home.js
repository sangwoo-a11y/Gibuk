// 10-21 집 외부. 좌표: 대문 중앙이 (0,0), -x = 집 쪽(서), +z = 남, 단위 m
import { THREE, tree, shrub, thuja, solid, rng, withCut, KEEP, cutAt } from './kit.js';
export const F = .6; // 실내 바닥 높이
// 0.6배 사진의 문 높이(문틀 2.13 m)를 자로 삼아 다시 잰 값
export const UP = .4, NZ = [[-3.24, -.7]], SOUTH = 1.0, NORTH = -1.2, HT = 3.35 + UP;
// 실내 사진 30장을 한꺼번에 풀어 잡은 벽면 (안쪽 면 기준). 거실만 앞(동)으로 나오고 현관·동쪽 방은 안으로 들어간 ㄱ자
export const SPAWN = []; // 들고 옮길 수 있는 물건의 자리
export const PLAN = { W: -28.8, N: -6.1, X0: -26.6, V: -23.45, LW: -25.24, E: -20.16, EE: -22, BW: -26.3, EB: -20.8, HN: -2.9, HS: -.94, LN: -1.25, LS: 2.97, S: 7.33, UE: -27.02, US: 5.52, DV: -25.45 };
const PI = Math.PI, BACK = 9.9; // 뒤란 담

export function buildHome(B, doors) {
  yard(B); fences(B); gate(B); withCut({ z: [[-99, SOUTH]] }, () => { southBuildings(B, doors); props(B); }); withCut({ z: [[99, NORTH]] }, () => northSheds(B));
  house(B); withCut({ y: [[2.55, UP]], x: [[-24.95, -23.5, 0, 1]], z: NZ }, () => roofTop(B)); hut(B); KEEP.push([-30.6, 2, -8, -17.8, 12, 8.4]); westSide(B); pole(B);
}

function yard(B) {
  B.box('yard', -32, -.3, -9 + NORTH, 0, .03, 10.6 + SOUTH, false); solid(-32, -.3, -9 + NORTH, 0, .03, 10.6 + SOUTH);
  // 감나무 흙밭, 화단
  withCut({ z: [[99, NORTH]] }, () => {
  B.box('litter', -16.6, 0, -5, -11.1, .07, -1.9, false).box('litter', -6.4, 0, -4.5, -.9, .1, -3.25, false).box('litter', -22.3, 0, -8.9, -18.7, .14, -7.35, false);
  const R = rng(5);
  for (let x = -6.4; x < -.9; x += .17) B.obox('tileRoofO', x, .1, -3.2, .12, .13, .2, .55 + R() * .2, 0, .12);     // 비스듬히 세운 벽돌 테두리
  for (let x = -22.3; x < -18.7; x += .21) B.obox('tileRoofO', x + .1, .1, -7.3, .2, .16, .1);
  B.box('conc', -22.3, .17, -7.36, -18.7, .2, -7.24, false);
  });
}

function capWall(B, axis, c, a0, a1, h, mat = 'cream', cap = 'capWhite') {
  const t = .09;
  if (axis === 'x') B.box(mat, a0, 0, c - t, a1, h, c + t).box(cap, a0, h, c - t - .04, a1, h + .16, c + t + .04);
  else B.box(mat, c - t, 0, a0, c + t, h, a1).box(cap, c - t - .04, h, a0, c + t + .04, h + .16, a1);
}
function blockWall(B, axis, c, a0, a1, h) { // 윗줄이 구멍 뚫린 시멘트 블록 담
  const t = .08, w = (k, a, b, p, q, col, d = t) => axis === 'x' ? B.box(k, a, p, c - d, b, q, c + d, col) : B.box(k, c - d, p, a, c + d, q, b, col);
  w('block', a0, a1, 0, h, true); w('concDark', a0, a1, h + .17, h + .25, true, .11);
  solid(axis === 'x' ? a0 : c - t, h, axis === 'x' ? c - t : a0, axis === 'x' ? a1 : c + t, h + .2, axis === 'x' ? c + t : a1);
  for (let a = a0; a < a1; a += .2) w('block', a, a + .055, h, h + .17, false);
}
function fences(B) {
  const S = SOUTH, N = NORTH; capWall(B, 'z', 0, 3.1, 9.2 + S, 1.3); capWall(B, 'z', 0, -4.6 + N, -3.1, 1.25);
  capWall(B, 'x', -4.6 + N, -4, 0, 1.25); capWall(B, 'x', -4.6 + N, -6.6, -4, 1.55);
  capWall(B, 'x', 9.2 + S, -9.2, 0, 1.3); capWall(B, 'x', BACK, -32, -17.2, 1.35);
  capWall(B, 'x', -9 + N, -30.4, -18.5, 1.45); blockWall(B, 'x', -9 + N, -32, -30.4, 1.2); blockWall(B, 'z', -32, -9 + N, BACK, 1.2);
  // 왼쪽 담 앞 마른 덩굴 그물
  for (let i = 0; i < 30; i++) B.tube('leafDry', [.13, .05, 3.2 + i * .23], [.13, 1.25, 3.2 + i * .23 + (i % 2 ? .45 : -.4)], .006, .006, 3);
}
function gate(B) {
  for (const s of [-1, 1]) {
    const z = s * 2.95; B.box('brick', -.31, 0, z - .31, .31, 2.05, z + .31).box('brick', -.36, 2.05, z - .36, .36, 2.13, z + .36, false).box('brick', -.31, 2.13, z - .31, .31, 2.22, z + .31, false);
    B.cyl('rust', 0, 2.22, z, .02, .02, .22, 6);
  }
  B.ball('lamp', 0, 2.55, 2.95, .17).ring('rust', 0, 2.55, 2.95, .175, .012, 0, PI / 2); // 왼쪽 우윳빛 등
  B.ball('glass', 0, 2.62, -2.95, .24, .2, .24, 16).cyl('white', 0, 2.46, -2.95, .03, .07, .2, 8).cyl('rust', 0, 2.4, -2.95, .03, .03, .08, 6);
  B.pic('plate', .32, 1.86, -2.95, .32, .19, 'e'); B.box('rust', .313, 1.15, 2.88, .33, 1.35, 3.03, false);
}

// ───────── 남쪽: 변소, 헛간, 사랑방 ─────────
function southBuildings(B, doors) {
  // 변소: 마당에서는 막힌 벽만 보이고, 헛간을 지나 뒤(남쪽) 골목으로 돌아가야 소변기 칸과 문이 나온다
  { const X0 = -3.7, X1 = -1.2, Z0 = 5, Z1 = 7.35, M = -2.42, h = 2.2;
    B.box('cream', X0, 0, Z0, X1, h, Z0 + .12).box('cream', X0, 0, Z0 + .12, X0 + .12, h, Z1).wall('cream', 'z', X1 - .12, X1, Z0 + .12, Z1, 0, h, [[5.55, 6.0, 1.5, 1.95]]).box('cream', M - .06, 0, Z0 + .12, M + .06, h, Z1).box('cream', X0 + .12, 2.05, Z1 - .12, X1 - .12, h, Z1).box('cream', M + .06, 0, Z1 - .12, M + .2, 2.05, Z1).box('cream', X1 - .24, 0, Z1 - .12, X1 - .12, 2.05, Z1);
    B.box('conc', X0 - .25, h, Z0 - .25, X1 + .25, h + .17, Z1 + .42).box('capWhite', X0 - .27, h + .02, Z1 + .4, X1 + .27, h + .15, Z1 + .43, false).cyl('ivory', X1 - .35, h + .15, Z0 + .4, .13, .13, 1.3, 14);
    for (const [a, b] of [[X0 + .12, M - .06], [M + .06, X1 - .12]]) { const t = 'tileFloor'; B.box(t, a, .03, Z0 + .12, b, .07, Z1, false).box(t, a, .07, Z0 + .12, b, .95, Z0 + .135, false).box(t, a, .07, Z0 + .12, a + .015, .95, Z1 - .01, false).box(t, b - .015, .07, Z0 + .12, b, .95, Z1 - .01, false).box('white', a, .95, Z0 + .12, b, h - .01, Z0 + .13, false).box('white', a, .95, Z0 + .12, a + .01, h - .01, Z1 - .01, false).box('white', a, h - .02, Z0 + .12, b, h, Z1 - .12, false).box('ivory', a, .93, Z0 + .12, a + .02, .965, Z1 - .01, false).box('ivory', a, .93, Z0 + .12, b, .965, Z0 + .14, false); }
    B.box('white', M - .07, .95, Z0 + .12, M - .06, h - .01, Z1 - .01, false).wall('white', 'z', X1 - .13, X1 - .12, Z0 + .12, Z1 - .01, .95, h - .01, [[5.55, 6.0, 1.5, 1.95]]);
    const ux = (X0 + .12 + M - .06) / 2; B.ball('white', ux, .8, Z0 + .28, .19, .2, .15, 20).ball('grey', ux, .84, Z0 + .37, .13, .13, .075, 18).cyl('white', ux, .07, Z0 + .26, .035, .05, .6, 12); // 소변기
    const qx = (M + .06 + X1 - .12) / 2; B.ball('grey', qx, .08, Z0 + 1.0, .14, .07, .3, 20).ball('black', qx, .1, Z0 + 1.02, .09, .055, .22, 18).ball('grey', qx, .15, Z0 + 1.27, .13, .12, .08, 16).cyl('grey', M + .14, .07, Z0 + .22, .05, .05, 2, 10); // 화변기
    B.win('z', X1 - .06, 5.55, 6.0, 1.5, 1.95, 1, 'woodDark', 'frost').cyl('chrome', X1 - .2, .85, Z0 + 1.45, .07, .07, .12, 14).cyl('white', X1 - .22, .82, Z0 + 1.45, .05, .05, .1, 14);
    for (const x of [M + .2, X1 - .3]) B.box('rust', x, .03, Z1 - .1, x + .06, 2.05, Z1 + .02, false); doors.add({ x: M + .26, z: Z1 - .03, w: X1 - .3 - M - .26, h: 1.95, y: .05, dir: 'x', side: 1, kind: 'alu', label: '변소 문' });
    B.box('sack', X0 + .2, .07, Z1 - .32, X0 + .5, .45, Z1 - .08, false).cyl('red', X0 + .26, .45, Z1 - .2, .04, .04, .05, 10).cyl('purple', X0 + .42, .45, Z1 - .2, .06, .06, .05, 12).box('ivory', X0 - .012, 1.1, Z1 - .5, X0, 1.24, Z1 - .42, false);
    // 뒤 골목: 담을 넘은 마른 덩굴, 접힌 건조대, 담 위 장식 쇠
    const R = rng(41); for (let i = 0; i < 46; i++) { const z = 8.0 + R() * 1.0, x = -.14 - R() * .06; B.path('leafDry', [[x, 1.45, z], [x - .1 - R() * .12, 1.5 + R() * .35, z + (R() - .5) * .3], [x - .16 - R() * .1, .9 + R() * .3, z + (R() - .5) * .35], [x - .1 - R() * .25, .1 + R() * .5, z + (R() - .5) * .4]], .006, 3); if (i % 3 === 0) B.ball('leaf', x - .1, 1.45 + R() * .5, z, .05, .015, .04, 6); }
    for (const x of [-1.7, -1.15]) B.tube('chrome', [x, .05, 8.75], [x, 1.42, 9.02], .017).ball('black', x, 1.43, 9.02, .035); for (let i = 0; i < 9; i++) B.tube('chrome', [-1.7, .25 + i * .13, 8.79 + i * .026], [-1.15, .25 + i * .13, 8.79 + i * .026], .006);
    for (let i = 0; i < 4; i++) B.ring('white', -.35 - i * .24, 1.58, 9.2, .1, .012, 0).ring('white', -.35 - i * .24, 1.55, 9.2, .05, .01, 0); B.tube('white', [-.2, 1.48, 9.2], [-1.3, 1.48, 9.2], .012).tube('white', [-.2, 1.7, 9.2], [-1.3, 1.7, 9.2], .012);
  }

  // 헛간 뒤/옆 조립식 벽
  B.box('ivory', -9.2, 0, 9.0, -4.4, 2.75, 9.08).box('steel', -9.2, 1.15, 8.95, -4.4, 1.22, 9.0, false); for (const x of [-4.5, -6.8, -9.1]) B.box('steel', x - .05, 0, 8.9, x + .05, 2.8, 9, false);
  // 사랑방 + 사과창고
  const h = 2.95;
  B.wall('cream', 'x', 5.2, 5.38, -17.2, -9.2, 0, h, [[-11.7, -10.8, .2, 2.12], [-15.1, -14.15, .05, 2.2]]).wall('cream', 'z', -9.38, -9.2, 5.38, 10.42, 0, h, [[6.8, 7.75, 1.15, 2.2]])
    .box('cream', -17.2, 0, 10.42, -9.2, h, 10.6).box('cream', -17.2, 0, 5.38, -17.02, h, 10.42).box('cream', -12.75, 0, 5.38, -12.6, h, 10.42);
  B.win('z', -9.29, 6.8, 7.75, 1.15, 2.2); B.box('conc', -17.5, h, 4.9, -8.9, h + .1, 10.9);
  for (const [a, b, c, d] of [[-17.5, 4.9, -8.9, 5.02], [-17.5, 10.78, -8.9, 10.9], [-17.5, 4.9, -17.38, 10.9], [-9.02, 4.9, -8.9, 10.9]]) B.box('green', a, h, b, c, h + .62, d);
  B.box('roof', -17.4, h + .1, 5, -9, h + .13, 10.8, false);
  // 사랑방 내부 (敬天愛人 족자)
  B.box('grey', -12.6, .03, 5.38, -9.38, .2, 10.42).box('floral', -12.6, .2, 10.38, -9.38, 2.55, 10.41, false).box('floral', -12.59, .2, 5.4, -12.57, 2.55, 10.4, false).box('floral', -9.41, .2, 5.4, -9.39, 1.15, 10.4, false).box('floral', -9.41, 1.15, 7.75, -9.39, 2.55, 10.4, false).box('ceil', -12.6, 2.55, 5.38, -9.38, 2.58, 10.42, false);
  B.pic('hanja', -11, 1.35, 10.36, .45, 1.25, 'n').box('tube', -11.05, 2.48, 7.3, -10.95, 2.55, 8.5, false);
  B.obox('straw', -12.2, 1.1, 6.4, .25, 2, .5, 0, 0, .15).obox('quiltP', -12.35, 1.1, 7.8, .18, 1.75, 1.1, 0, 0, .1).obox('plank', -12.2, 1.05, 7, .06, 1.9, .3, 0, 0, .18);
  fan(B, -9.9, .2, 6.1, 'crop'); B.obox('carton', -10.2, .4, 6.8, .5, .4, .4, .2).obox('carton', -11.5, .45, 9.8, .5, .5, .4, .1).lump('quiltP', -11.1, .75, 8.8, .5, .25, .4, 2).obox('woodRed', -9.6, .8, 6.6, .08, 1.2, .9, 0, 0, -.1).cyl('blue', -12, .2, 8.9, .18, .2, .4).lump('quiltG', -11.7, .85, 8.6, .35, .3, .3, 5);
  doors.add({ x: -11.7, z: 5.29, w: .9, h: 1.9, y: .2, dir: 'x', side: 1, kind: 'wdoor', label: '사랑방 문', open: 0 });
  B.box('cream', -11.9, 0, 4.75, -10.6, .2, 5.2).box('woodRed', -11.76, .2, 5.17, -11.7, 2.16, 5.21, false).box('woodRed', -10.8, .2, 5.17, -10.74, 2.16, 5.21, false).box('woodRed', -11.76, 2.1, 5.17, -10.74, 2.16, 5.21, false);
  // 사과창고: 레일에 매달린 미닫이 판넬문. 서쪽으로 밀어 연다
  B.box('chrome', -16.9, 2.33, 5.06, -13.4, 2.41, 5.18, false);
  doors.slide({ x0: -15.25, x1: -14, z0: 5.08, z1: 5.16, y0: .07, y1: 2.32, dx: -1.2, label: '사과창고 문', make: q => { q.box('ivory', -15.25, .07, 5.08, -14, 2.32, 5.16, false); for (const s of [5.066, 5.16]) { q.box('ladder', -15.25, .95, s, -14, 1.03, s + .014, false).box('ladder', -15.25, .07, s, -14, .13, s + .014, false).box('ladder', -15.25, 2.26, s, -14, 2.32, s + .014, false); q.box('black', -14.16, 1.08, s - .01, -14.12, 1.4, s + .024, false); } for (const x of [-15.05, -14.2]) q.cyl('steel', x, 2.3, 5.12, .045, .045, .12, 10); } });
  B.box('concDark', -17.02, 2.72, 5.38, -12.75, 2.75, 10.42, false).box('conc', -17.02, .03, 5.38, -12.75, .05, 10.42, false).box('conc', -17, .05, 10.38, -12.76, 2.7, 10.41, false).box('woodDark', -16.4, 2.2, 10.35, -16, 2.55, 10.39, false).box('mint', -17, 2.66, 10.36, -12.76, 2.7, 10.4, false);
  for (let i = 0; i < 9; i++) B.box('plank', -16.6 + i * .2, .05, 8.4, -16.48 + i * .2, .17, 9.9, false); solid(-16.7, 0, 8.4, -14.8, .9, 9.9);
  for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if (r < 4 || c < 2) B.lump('sackGreen', -16.2 + c * .62 + (r % 2) * .05, .27 + r * .17, 9.15, .34, .12, .5, r + c * 3, 12, .07);
  B.lump('sky', -15, .75, 9.1, .4, .25, .5, 3); crate(B, -16.7, .05, 10, 'yellow', 4); crate(B, -13.6, .05, 8.2, 'yellow', 1); crate(B, -13.2, .05, 9, 'yellow', 2); for (let i = 0; i < 7; i++) SPAWN.push(['apple', cutAt('x', -13.75 + (i % 3) * .14), cutAt('y', .05) + .345, cutAt('z', 8.1 + (i % 2) * .15), i]); for (const [x, z] of [[-13.1, 9.9], [-13.6, 10.1], [-14.1, 10]]) B.cyl('woodRed', x, .05, z, .2, .24, .55, 16).cyl('red', x, .6, z, .25, .23, .05, 16);
  B.tube('black', [-14.6, 2.72, 7.6], [-14.6, 2.45, 7.6], .008).cyl('lamp', -14.6, 2.25, 7.6, .025, .03, .2, 8);

  // 긴 차양 (회색 철골 + 판넬)
  const rz = (z) => 2.55 + (z - 2.0) * .07;
  B.quad('ivory', [-17.6, rz(2), 2], [-17.6, rz(5.2), 5.2], [-3.7, rz(5.2), 5.2], [-3.7, rz(2), 2]).quad('grey', [-17.6, rz(2) + .09, 2], [-3.7, rz(2) + .09, 2], [-3.7, rz(5.2) + .09, 5.2], [-17.6, rz(5.2) + .09, 5.2]);
  B.quad('ivory', [-9.2, rz(5.2), 5.2], [-9.2, 2.85, 9.05], [-3.7, 2.85, 9.05], [-3.7, rz(5.2), 5.2]).quad('grey', [-9.2, rz(5.2) + .09, 5.2], [-3.7, rz(5.2) + .09, 5.2], [-3.7, 2.94, 9.05], [-9.2, 2.94, 9.05]);
  B.box('steel', -17.6, rz(2) - .06, 1.94, -3.7, rz(2) + .12, 2.04, false).box('steel', -17.6, rz(2) - .1, 2.2, -3.7, rz(2) - .02, 2.3, false); for (const x of [-3.95, -9.3, -13.6, -17.4]) { B.box('steel', x - .06, 0, 2.2, x + .06, rz(2.2), 2.32).tube('steel', [x, rz(2) - .03, 2.2], [x, rz(5.2) - .05, 5.2], .045, .045, 4); }
  for (const x of [-5.2, -8.1, -12, -15.2]) B.geo('glass', cone(.03, .22), x, 2.36, 1.98, 0, PI); // 고드름
  B.path('black', [[-9.2, 2.6, 5.15], [-10.4, 2.52, 5.14], [-12, 2.6, 5.14], [-14, 2.5, 5.14]], .012).cyl('lamp', -12.2, 2.45, 4.9, .035, .035, .12, 8);
  for (const x of [-6.6, -11.4, -15.5]) B.tube('steel', [x, rz(2) - .03, 2.2], [x, rz(5.2) - .05, 5.2], .03, .03, 4); for (let z = 2.5; z < 5.1; z += .5) B.box('sealD', -17.6, rz(z) - .012, z, -3.7, rz(z) - .004, z + .012, false); B.box('ivory', -17.62, rz(2) + .1, 1.9, -3.68, rz(2) + .2, 2.0, false).tube('steel', [-9.3, rz(2), 2.12], [-9.3, .05, 2.12], .035, .035, 8);
  // CCTV
  B.box('white', -4.05, 2.28, 2.02, -3.9, 2.36, 2.2, false).ball('white', -3.97, 2.2, 2.1, .07).ball('black', -3.97, 2.18, 2.05, .04);
}
const cone = (r, h) => new THREE.ConeGeometry(r, h, 6);
export function fan(B, x, y, z, k = 'white', a = 0) { B.cyl(k, x, y, z, .18, .16, .04, 20).cyl(k, x, y + .04, z, .02, .02, .55, 8); B.ring('white', x, y + .8, z, .2, .008, a).ring('white', x + Math.sin(a) * .1, y + .8, z + Math.cos(a) * .1, .2, .006, a); for (let i = 0; i < 20; i++) { const t = i * PI / 10, c = Math.cos(t) * .2, s = Math.sin(t) * .2; B.tube('white', [x, y + .8, z], [x + c * Math.cos(a), y + .8 + s, z - c * Math.sin(a)], .003, .003, 3); } B.ball(k, x, y + .8, z, .06); }
export function crate(B, x, y, z, k = 'yellow', n = 1) { for (let i = 0; i < n; i++) { const a = y + i * .31; B.box(k, x - .26, a, z - .18, x + .26, a + .02, z + .18, false).box(k, x - .26, a, z - .18, x + .26, a + .3, z - .165, false).box(k, x - .26, a, z + .165, x + .26, a + .3, z + .18, false).box(k, x - .26, a, z - .18, x - .245, a + .3, z + .18, false).box(k, x + .245, a, z - .18, x + .26, a + .3, z + .18, false).box(k, x - .275, a + .25, z - .195, x + .275, a + .29, z + .195, false); } solid(x - .26, y, z - .18, x + .26, y + .3 * n, z + .18); }

// ───────── 북쪽: 연장헛간, 가마솥, 별채방, 장독대 ─────────
function northSheds(B) {
  // 연장헛간
  B.box('cream', -7.35, 0, -4.35, -6.5, 2.2, -3.9).box('cream', -6.68, 0, -7.7, -6.5, 2.25, -4.35).box('cream', -11.2, 0, -4.35, -10.65, 2.15, -3.9)
    .box('block', -11.1, 0, -7.7, -10.92, 2.0, -4.35).box('block', -11.1, 0, -7.9, -6.5, 1.75, -7.7);
  const slope = (z) => 2.2 + (z + 7.9) * .12;
  for (let i = 0; i < 6; i++) { const z = -7.7 + i * .84; B.obox('plank', -8.85, slope(z) + .06, z, 5.1, .12, .09); } B.obox('plank', -8.85, slope(-3.6) + .02, -3.65, 5.2, .16, .08);
  B.quad('greyTin', [-11.5, slope(-8.1) + .13, -8.1], [-6.2, slope(-8.1) + .13, -8.1], [-6.2, slope(-3.3) + .13, -3.3], [-11.5, slope(-3.3) + .13, -3.3]).quad('blueRoof', [-11.5, slope(-3.3) + .15, -3.3], [-6.2, slope(-3.3) + .15, -3.3], [-6.2, slope(-8.1) + .15, -8.1], [-11.5, slope(-8.1) + .15, -8.1]);
  for (let x = -11.45; x < -6.2; x += .3) B.obox('blueRoof', x, slope(-5.7) + .165, -5.7, .07, .05, 4.86, 0, -Math.atan(.12));
  B.cyl('grey', -8.8, 2.55, -3.95, .12, .12, .05, 16).ball('lamp', -8.8, 2.52, -3.95, .05);
  B.box('plank', -10.9, 1.2, -7.65, -6.7, 1.26, -6.9, false);
  B.box('yellow', -9.25, .05, -6.4, -8.35, 1.15, -5.95).pic('pest', -8.8, .6, -5.94, .9, 1.1, 's');
  const R = rng(9); for (let i = 0; i < 34; i++) { const x = -10.55 + R() * .55, z = -4.1 + R() * .5; B.tube('rust', [x, .02, z + .25], [x + (R() - .5) * .35, .95 + R() * .35, z - .15], .014, .014, 5); }
  B.tube('ladder', [-9.6, .05, -4.6], [-10.75, 2.1, -4.9], .022).tube('ladder', [-9.35, .05, -4.7], [-10.6, 2.4, -4.95], .022);
  for (const [x, z, r, h] of [[-8.95, -3.75, .24, .45], [-8.6, -4.1, .2, .4], [-8.35, -3.55, .19, .42], [-8, -3.9, .22, .43]]) { B.cyl('barkDark', x, .03, z, r, r, h, 14, true).cyl('plank', x, .03 + h, z, r, r, .004, 14); solid(x - r, 0, z - r, x + r, .03 + h, z + r); }
  B.cyl('woodRed', -9.9, .05, -4.9, .25, .3, .3).ball('leafDry', -9.9, .35, -4.9, .22, .1).lump('pink', -10.3, .8, -5.2, .15, .25, .15, 4).tube('teal', [-7.6, .1, -4], [-7, 1.2, -4.9], .015).geo('teal', cone(.16, .4), -7.65, .2, -3.95, 0, .5).tube('plank', [-7.5, .1, -4.4], [-7.05, 1.4, -5], .018);
  // '기북 재건화' 통나무 표지
  B.geo('barkDark', new THREE.CylinderGeometry(.3, .3, .1, 24), -6.75, .33, -3.76, 0, PI / 2 - .12).pic('logsign', -6.75, .335, -3.7, .58, .52, 's');
  // 가마솥 차양
  B.quad('concDark', [-15.2, 1.95, -8.1], [-11.2, 1.95, -8.1], [-11.2, 2.3, -4.3], [-15.2, 2.3, -4.3]).quad('grey', [-15.2, 2.33, -4.3], [-11.2, 2.33, -4.3], [-11.2, 1.98, -8.1], [-15.2, 1.98, -8.1]).box('capWhite', -15.2, 2.24, -4.34, -11.2, 2.36, -4.27, false);
  for (let x = -15.1; x < -11.2; x += .22) B.obox('concDark', x, 2.11, -6.2, .1, .04, 3.8, 0, -.092); for (const z of [-5.2, -7]) B.tube('rust', [-15.2, 2.05 + (z + 8) * .09, z], [-11.2, 2.05 + (z + 8) * .09, z], .05);
  B.box('concDark', -15, 0, -7.98, -11.1, 1.35, -7.8).box('conc', -13.6, 0, -7.6, -11.3, .45, -6.5).box('conc', -14.4, 0, -7.7, -13.6, .3, -6.6);
  for (const [x, z, y] of [[-14.1, -6.9, .32], [-12.5, -7.0, .45]]) { B.ball('black', x, y + .02, z, .42, .2, .42, 20).cyl('ladder', x, y + .06, z, .45, .45, .04, 28).lathe('ladder', [[.43, 0], [.4, .07], [.2, .12], [0, .14]], x, y + .1, z, 1, 28).cyl('black', x, y + .24, z, .03, .04, .05); B.path('grey', [[x + .35, y + .1, z - .4], [x + .4, 1.4, z - .75], [x + .2, 1.95, z - .85]], .07, 8); solid(x - .4, 0, z - .4, x + .4, y + .15, z + .4); }
  B.lump('pink', -12.9, .2, -6.1, .28, .2, .2, 3).lump('purple', -13.4, .2, -6.1, .2, .2, .18, 6).obox('carton', -13.9, .2, -5.9, .6, .3, .4, .5).obox('white', -11.7, .2, -5.9, .45, .28, .35, .3).cyl('lamp', -14.2, 1.95, -5.2, .03, .03, .15, 8);
  // 장작·가지 더미
  for (let i = 0; i < 260; i++) { const a = R() * 6.28, r = R() ** .6 * 1.35, x = -14.0 + Math.cos(a) * r * 1.1, z = -4.75 + Math.sin(a) * r * .75, y = .1 + (1 - r / 1.45) * .85 * R(), b = R() * 6.28, L = .3 + R() * .6; B.tube(i % 5 ? 'barkDark' : 'bark', [x, y, z], [x + Math.cos(b) * L, y + (R() - .4) * .35, z + Math.sin(b) * L], .012 + R() * .012, .005, 4); }
  for (let i = 0; i < 12; i++) B.tube('plank', [-14.9 + R() * .4, .1 + i * .055, -6.6 + R() * .6], [-14.0 + R() * .6, .12 + i * .06, -5.6 + R() * .3], .07, .06, 8); solid(-14.8, 0, -5.3, -13.2, .5, -4.3);
  // 별채방
  B.box('cream', -18.5, 0, -8.6, -15.1, 2.05, -5).box('concDark', -18.75, 2.05, -8.9, -14.85, 2.38, -4.7).box('grey', -16.6, .05, -5.0, -15.75, 1.95, -4.95, false).box('darkGlass', -16.5, 1.1, -4.96, -15.85, 1.85, -4.94, false); for (let i = 0; i < 7; i++) B.box('rust', -16.5 + i * .095, .1, -4.95, -16.42 + i * .095, .98, -4.935, false);
  B.ball('chrome', -16.53, .95, -4.92, .03).box('black', -18.53, 1.35, -7, -18.49, 1.7, -6.7, false).tube('black', [-16, 2.4, -6], [-16, 3, -6], .02);
  B.tube('plank', [-17.5, .1, -4.75], [-17.4, 1.1, -4.95], .02).geo('teal', cone(.13, .4), -17.5, .2, -4.72, 0, .2).tube('woodDark', [-17.2, .1, -4.75], [-17.15, 1.2, -4.95], .02); B.cyl('blue', -16.95, .05, -4.6, .12, .12, .22).tube('blue', [-16.85, .12, -4.55], [-16.6, .3, -4.4], .02).ball('stone', -17.9, .12, -4.7, .2, .13, .15).ball('stone', -18.3, .1, -4.75, .16, .12, .14);
  // 수돗가
  for (const [a, b, c, d] of [[-20.1, -6.9, -18.8, -6.75], [-20.1, -5.75, -18.8, -5.6], [-20.1, -6.9, -19.95, -5.6], [-18.95, -6.9, -18.8, -5.6]]) B.box('conc', a, 0, b, c, .22, d);
  B.path('blue', [[-19.4, .95, -7], [-19.42, .35, -6.8], [-19.6, .08, -6.5], [-19.8, .07, -6.2], [-19.5, .07, -5.95], [-19.2, .07, -6.2]], .013, 6).tube('chrome', [-19.4, 0, -7.05], [-19.4, .95, -7.05], .018).box('black', -19.5, .04, -6.1, -19.15, .06, -5.9, false);
  B.cyl('black', -19.1, .05, -6.05, .16, .21, .26, 20, true).cyl('woodRed', -19.7, .25, -7.2, .26, .32, .17, 24).cyl('ladder', -18.55, .05, -6.4, .13, .17, .12, 20).cyl('straw', -18.5, .05, -6, .12, .17, .12, 20);
  B.obox('teal', -21.2, .2, -6.4, 1.1, .3, .62, .35).cyl('ladder', -20.5, .03, -6.1, .33, .27, .3, 24).lump('yellow', -20.4, .5, -6.2, .22, .28, .2, 7).cyl('black', -20.9, .12, -7.05, .4, .4, .05, 24);
  // 장독대
  B.box('conc', -28.6, 0, -8.9, -22.5, .3, -7.55);
  const J = [[-23, -7.95, .23, .5], [-23.5, -8.5, .33, .72], [-23.75, -7.95, .22, .45], [-24.35, -7.95, .2, .42], [-24.4, -8.55, .37, .82], [-25.25, -8.5, .37, .88], [-25.2, -7.9, .16, .3], [-25.8, -7.95, .24, .42], [-26.1, -8.55, .34, .95], [-26.4, -7.95, .2, .38], [-26.9, -8.4, .2, .42], [-27.3, -8.05, .14, .22], [-22.75, -8.45, .16, .34]];
  J.forEach(([x, z, r, h], i) => { B.lathe('onggi', [[.55, 0], [.72, .1], [.95, .35], [1, .55], [.9, .78], [.68, .93], [.74, .96], [.74, 1], [.6, 1]].map(p => [p[0] * r, p[1] * h]), x, .3, z, 1, 22); if (i % 4 === 3) B.lathe('onggiLid', [[.8 * r, 0], [.7 * r, .1], [.2 * r, .16], [0, .17]], x, .3 + h, z, 1, 20); else B.cyl('onggiLid', x, .3 + h, z, r * .82, r * .82, .035, 24).cyl('glass', x, .335 + h, z, r * .7, r * .6, .02, 20); solid(x - r * .8, .3, z - r * .8, x + r * .8, .3 + h, z + r * .8); });
  // 나무들
  tree(B, 'bark', -13.6, 0, -3.2, { h: 5, r: .25, seed: 27, spread: 1.25, crook: 1.05, depth: 6, trunk: .33 }); solid(-13.85, 0, -3.45, -13.35, 2, -2.95);
  tree(B, 'barkDark', -5.2, 0, -3.9, { h: 4.2, r: .1, seed: 8, spread: .6, crook: .35, depth: 6, trunk: .3 }); solid(-5.3, 0, -4, -5.1, 2, -3.8); tree(B, 'barkDark', -3.6, 0, -3.9, { h: 2.4, r: .04, seed: 4, spread: .9, crook: .5, depth: 5, trunk: .3 });
  [[-2.2, 1.4], [-1.6, 1.1], [-4.4, .9], [-6, .8]].forEach(([x, h], i) => shrub(B, 'leafDry', x, .08, -4, h, i + 30, 16)); [[-21.6, 1.1], [-20.4, 1.9], [-19.3, 2.1], [-18.95, 1.8]].forEach(([x, h], i) => shrub(B, 'barkDark', x, .1, -8.2, h, i + 50, 18));
  thuja(B, 'thuja', -5.9, .05, -3.6, .75, 3); thuja(B, 'thuja', -16, .05, -2.3, .85, 4); thuja(B, 'thuja', -12.1, .05, -2.3, .8, 5); B.ball('stone', -6.35, .2, -3.45, .22, .25, .18);
  // 삼각 사다리 (감나무 옆)
  ladder(B, -12.3, -3.1, 2.3, 'ladder', .5);
  // 나무 탁자와 벤치
  const t = 'tableW', X = -17.5, Z = -3.75; for (let i = 0; i < 4; i++) B.box(t, X - .34 + i * .17, .7, Z - .95, X - .19 + i * .17, .75, Z + .95, false); solid(X - .35, .6, Z - .95, X + .35, .75, Z + .95);
  for (const x of [X - .7, X + .4]) { B.box(t, x, .4, Z - .95, x + .14, .45, Z + .95, false).box(t, x + .16, .4, Z - .95, x + .3, .45, Z + .95, false); solid(x, 0, Z - .95, x + .3, .45, Z + .95); }
  for (const z of [Z - .65, Z + .65]) B.obox(t, X - .2, .36, z, .08, .78, .1, 0, 0, -.35).obox(t, X + .2, .36, z, .08, .78, .1, 0, 0, .35).box(t, X - .65, .33, z - .04, X + .65, .4, z + .04, false);
  B.cyl('pink', X, .75, Z - .2, .13, .13, .09, 24);
}
export function ladder(B, x, z, h, k, ry = 0, w = .55) {
  const c = Math.cos(ry), s = Math.sin(ry), P = (u, y, v) => [x + u * c + v * s, y, z - u * s + v * c];
  B.tube(k, P(-w / 2, 0, .35), P(-.14, h, 0), .025).tube(k, P(w / 2, 0, .35), P(.14, h, 0), .025).tube(k, P(0, 0, -.8), P(0, h, 0), .022).tube(k, P(-.14, h, 0), P(.14, h, 0), .025);
  for (let i = 1; i < 7; i++) { const t = i / 7, q = (w / 2) * (1 - t) + .14 * t; B.tube(k, P(-q, h * t, .35 * (1 - t)), P(q, h * t, .35 * (1 - t)), .017); }
}

// ───────── 본채 외벽 ─────────
export const BAY = { cx: -21.529, cz: .86, r: 2.679, a: Math.asin(2.2 / 2.679) };
// 바깥 면: 서·북·현관쪽·거실쪽·큰방쪽·남·다용도실 남
const W1 = -28.83, ST = { zs: -6.15, ze: -1.1, zl: 0 }, OW = -28.95, ON = -6.25, OD = -21.84, OL = -20, OB = -20.64, OS = 7.48, OU = 5.67, OK = -26.45, PN = -1.47, PS = 3.19;
function house(B) {
  const T = 3.0 + UP, H = HT, g = 'granite', y1 = T;
  // 기단
  B.box(g, W1, 0, ON + .12, OD, .58, PN).box(g, W1, 0, PN, OL, .58, PS).box(g, OK + .1, 0, PS, OB, .58, OS - .12).box(g, W1, 0, PS, OK + .1, .58, OU - .12);
  // 정면(동): 현관·동쪽 방은 안으로 들어가고 거실이 앞으로 나온 ㄱ자
  B.wall('brick', 'z', OD - .12, OD, ON, PN, .58, y1, [[-5.27, -3.66, 1.51, 2.86], [-2.65, -1.51, .58, 3.06]]).wall('brick', 'z', OL - .12, OL, PN, PS, .58, y1, [[-1.0, 2.7, .58, 2.98]]).wall('brick', 'z', OB - .12, OB, PS, OS, .58, y1, [[4.18, 6.68, 1.46, 2.8]]);
  B.box('brick', OD, .58, PN, OL - .12, y1, PN + .12).box('brick', OB - .12, .58, PS - .12, OL - .12, y1, PS);
  // 북쪽 벽돌, 서·남쪽 크림색 미장
  B.wall('brick', 'x', ON, ON + .12, OW, OD - .12, .58, y1, [[-27.8, -26.4, 1.5, 2.86]]).box('cream', OW, 0, ON - .01, OD, .58, ON + .12, false);
  B.wall('cream', 'z', OW, W1, ON + .12, OU, 0, y1, [[-2.03, -1.27, 1.95, 2.78], [4.22, 5, 1.62, 2.4]]).box('cream', W1, 0, OU - .15, OK, y1, OU).wall('cream', 'z', OK, OK + .11, OU, OS, 0, y1, [[6.24, 7.2, 1.62, 2.62]]).box('cream', OK + .11, 0, OS - .12, OB - .12, y1, OS).box('cream', OB - .12, 0, OS - .12, OB, .58, OS);
  B.win('z', OD - .06, -5.27, -3.66, 1.51, 2.86).win('z', OB - .06, 4.18, 6.68, 1.46, 2.8, 4).win('x', ON + .06, -27.8, -26.4, 1.5, 2.86).win('z', OK + .05, 6.24, 7.2, 1.62, 2.62, 2, 'white', 'frost').box('ceil', W1 - .02, 1.95, -2.03, W1 - .01, 2.78, -1.27, false);
  B.box('white', OW - .03, 1.62, .08, OW, 1.98, 1.24, false).box('darkGlass', OW - .035, 1.66, .13, OW - .03, 1.94, .64, false).box('darkGlass', OW - .035, 1.66, .68, OW - .03, 1.94, 1.19, false); // 싱크대 앞 가로로 긴 창
  for (const [x, a, b, y] of [[OD, -5.37, -3.56, 1.46], [OB, 4.08, 6.78, 1.41]]) for (let z = a; z < b - .06; z += .085) B.box('brick', x - .02, y - .13, z, x + .07, y + .05, z + .075, false);
  // 현관문 틀과 문 위 무늬 유리창
  { const x = OD, a = -2.57, b = -1.59; for (const z of [a - .08, b]) B.box('black', x - .14, .58, z, x + .01, 3.04, z + .08, false); B.box('black', x - .14, 2.99, a, x + .01, 3.06, b, false).box('black', x - .14, 2.65, a, x + .01, 2.71, b, false).box('frost', x - .08, 2.71, a, x - .06, 2.99, b); for (let i = -3; i < 13; i++) for (const s of [0, .28]) { const p = a + i * .1, q = p + (s ? -.28 : .28), y0 = 2.71, y2 = 2.99, u = Math.max(a, Math.min(b, p)), v = Math.max(a, Math.min(b, q)); if (Math.abs(u - v) > .02) B.tube('straw', [x - .05, y0 + (y2 - y0) * (u - p) / (q - p), u], [x - .05, y0 + (y2 - y0) * (v - p) / (q - p), v], .005, .005, 4); } }
  // 둥근 유리 온실
  const { cx, cz, r, a } = BAY; B.arc(g, cx, cz, 0, r, -a, a, 0, .58, 14).arc(g, cx, cz, r - .16, r, -a, a, .58, 1.0, 14).arc('white', cx, cz, r - .15, r + .02, -a, a, 1.0, 1.1, 14).arc('glass', cx, cz, r - .06, r - .05, -a, a, 1.1, 3.12, 14).arc('white', cx, cz, r - .13, r + .01, -a, a, 3.08, 3.22, 14).arc('white', cx, cz, r - .15, r, -a, a, 3.22, T, 14);
  for (const t of [-a + .02, -.33, .33, a - .02]) B.obox('white', cx + Math.cos(t) * (r - .06), 2.1, cz + Math.sin(t) * (r - .06), .12, 2.0, .09, -t);
  // 지붕 슬래브 + 처마(루버 천장)
  B.box('roof', OW, T, ON, OD, H, PN).box('roof', OW, T, PN, OL, H, PS).box('roof', OK, T, PS, OB, H, OS).box('roof', OW, T, PS, OK, H, OU).arc('roof', cx, cz, 0, r + .3, -a, a, T + .02, H - .004, 16);
  B.arc('soffit', cx, cz, r - .1, r + .62, -a, a, T - .03, T + .01, 16, false);
  const ex = -20.15, sx = -19.9; B.box('soffit', OD, T - .03, -6.75, ex, T, PN, false).box('soffit', OB, T - .03, PS, sx, T, 8.0, false).box('soffit', OW - .05, T - .03, -6.75, OD, T, ON, false);
  const corn = (x0, z0, x1, z1) => B.box('white', x0, T, z0, x1, T + .2, z1).box('white', x0 - .03, T + .2, z0 - .03, x1 + .03, T + .36, z1 + .03);
  corn(OD, -6.75, ex, PN); corn(OB, PS, sx, 8.0); corn(OW - .05, -6.75, OD, ON); B.arc('white', cx, cz, r - .05, r + .6, -a, a, T, T + .2, 18, false).arc('white', cx, cz, r - .05, r + .66, -a, a, T + .2, T + .36, 18, false);
  // 현관 위 기와 지붕
  const X = ex + .1, w = 1.7, y0 = T + .36, slope = x => y0 + .02 + (X - x) * .55, ang = Math.atan(.55), L = w / Math.cos(ang), za = -6.85, zb = PN - .02;
  B.quad('tileRoof', [X, slope(X), zb], [X, slope(X), za], [X - w, slope(X - w), za], [X - w, slope(X - w), zb]);
  for (let z = za + .1; z < zb; z += .23) for (let i = 0; i < 6; i++) { const u = (i + .5) / 6; B.geo('tileRoof', new THREE.CylinderGeometry(.075, .085, L / 6 + .03, 8, 1, false), X - w * u, slope(X - w * u) + .045, z, 0, 0, Math.PI / 2 - ang); }
  for (const z of [za, zb - .04]) B.tube('tileRoofO', [X + .05, slope(X + .05) + .1, z], [X - w, slope(X - w) + .13, z], .11, .11, 10); B.tube('tileRoofO', [X - w, slope(X - w) + .1, za - .05], [X - w, slope(X - w) + .1, zb], .12, .12, 10);
  // 현관 데크(옆벽에 붙은 계단), 석재 난간, 스텐 손잡이
  const D = -20.5, dz = -3.05; B.box(g, OD, 0, ON, D, .58, PN).box(g, D, 0, dz, D + .32, .4, PN).box(g, D + .32, 0, dz, D + .64, .2, PN).box('navy', OD + .15, .585, -2.75, D - .15, .6, -1.6, false);
  for (let i = 0; i < 8; i++) bal(B, D - .12, .58, dz - .15 - i * .43); bal(B, D - .55, .58, ON + .1); bal(B, D - .98, .58, ON + .1); B.box(g, D - .22, .98, ON, D - .02, 1.07, dz).box(g, OD, .98, ON, D - .22, 1.07, ON + .2); solid(D - .22, .58, ON, D - .02, 1, dz); B.ball(g, D - .12, 1.2, dz - .05, .13, .15, .13);
  B.path('chrome', [[D - .6, .6, dz + .04], [D - .6, 1.45, dz + .04], [D + .05, 1.42, dz + .04], [D + .62, .95, dz + .04], [D + .62, .02, dz + .04]], .03, 10).tube('chrome', [D + .02, .55, dz + .04], [D + .02, 1.42, dz + .04], .025); for (const x of [.2, .4]) B.ring('chrome', D + x, .85, dz + .04, .12, .008);
  B.path('white', [[OD + .05, T - .07, -6.1], [OD + .05, T - .07, PN - .05], [OD + 1.1, T - .1, PN - .05], [OD + 1.25, 2.9, PN - .05], [OD + 1.3, .62, PN - .05]], .03).box('woodRed', OD + 1.05, 1.32, PN - .07, OL - .2, 1.36, PN, false); B.ball('white', -21.0, T - .06, -4.4, .12, .06);
  for (const [x, z] of [[OD + .1, -3.2], [OD + .1, -5.5], [OB + .12, PS + .15]]) B.lump('soil', x, T - .12, z, .13, .09, .13, 4); // 제비집
  // 신발
  [['blue', -3.35], ['blue', -3.24], ['red', -3.6], ['red', -3.72], ['black', -4.0], ['black', -3.88]].forEach(([k, z], i) => B.ball(k, -21.3 + (i % 3) * .1, .64, z, .13, .05, .045));
  // 옥상 난간
  const top = 4.2 + UP, par = (x0, z0, x1, z1, o = 'cream') => { B.box('green', x0, H, z0, x1, top, z1).box('green', x0 - .02, top, z0 - .02, x1 + .02, top + .04, z1 + .02, false); };
  par(OW, ON, OD - .12, ON + .12); par(OW, ON + .12, OW + .15, ST.ze); par(OW, ST.zl, OW + .15, OU); par(OW + .15, OU - .15, OK, OU); par(OK, OU - .15, OK + .15, OS); par(OK + .15, OS - .15, OB, OS); par(OD - .12, ON, OD, PN + .12);
  // 동쪽 난간: 바깥은 벽돌, 안쪽과 갓은 초록. 현관 지붕 옆 → 둥근 온실 위 → 큰방 위로 끊김 없이 이어진다
  B.arc('brick', cx, cz, r + .3, r + .42, -a, a, T + .36, top, 18).arc('green', cx, cz, r + .22, r + .3, -a, a, H, top, 18).arc('green', cx, cz, r + .2, r + .44, -a, a, top, top + .04, 18, false).arc('roof', cx, cz, 0, r + .24, -a, a, H - .02, H + .012, 18, false);
  const e = sx - .18, q = -19.74, cap = (x0, z0, x1, z1) => B.box('green', x0 - .02, top, z0 - .02, x1 + .02, top + .04, z1 + .02, false);
  B.box('brick', OD, H, PN, q, top, PN + .12).box('brick', q - .3, T + .37, PN - .21, q, top, PN).box('green', OD - .12, H, PN + .12, q - .06, top, PN + .2); cap(OD - .12, PN, q, PN + .2); cap(q - .3, PN - .21, q, PN);
  B.box('brick', e - .1, T + .37, PS + .02, q, top, PS + .24).box('green', e - .18, H, PS - .06, q - .06, top, PS + .02); cap(e - .18, PS - .06, q, PS + .24);
  B.box('brick', e - .12, T + .37, PS + .24, e, top, OS).box('green', e - .2, H, PS + .02, e - .12, top, OS - .15); cap(e - .2, PS + .24, e, OS);
  B.box('brick', OB, T + .37, OS - .12, e - .12, top, OS).box('green', OB - .1, H, OS - .2, e - .12, top, OS - .12); cap(OB - .1, OS - .2, e, OS); B.box('roof', OB - .1, H - .02, PS - .1, e - .12, H + .02, OS - .15, false);
  // 남쪽 처마 띠 (초록)
  B.box('green', OK - .1, T, OS, OB, H + .02, OS + .35).box('cream', OK - .1, T - .06, OS, OB, T, OS + .3, false);
  // 실외기, 수도계량기 등
  B.box('white', -25.2, .12, -6.85, -24.4, .8, -6.55).box('black', -25.15, .2, -6.87, -24.7, .74, -6.85, false).cyl('woodRed', -26.4, .03, -6.6, .26, .32, .4).path('white', [[-22.6, T - .1, ON - .06], [-23.2, 2.8, ON - .06], [-23.2, .3, ON - .06]], .03);
}
function bal(B, x, y, z) { B.lathe('granite', [[.075, 0], [.075, .07], [.045, .1], [.075, .2], [.045, .3], [.075, .33], [.075, .4]], x, y, z, 1, 10); }

// 옥상 조립식 창고: 북서쪽 구석, 남쪽 문. 계단에서 올라오면 남쪽이 트여 있다
function hut(B) {
  const H = HT, x0 = -28.45, x1 = -26.35, z0 = -5.15, z1 = -2.75, h = 2.05, k = .12; // 지붕은 남쪽이 높다
  const g = [[z0, H], [z0, H + h], [z1, H + h + k], [z1, H]]; B.extrudeX('ivory', x0, x1, g); solid(x0, H, z0, x1, H + h + k, z1);
  B.extrudeX('white', x0 - .12, x1 + .14, [[z0 - .12, H + h - .01], [z0 - .12, H + h + .09], [z1 + .4, H + h + k + .11], [z1 + .4, H + h + k + .01]]).box('greenDk', x0 - .02, H, z0 - .02, x1 + .02, H + .08, z1 + .02, false);
  B.box('steel', x0 + .32, H + .1, z1, x0 + 1.24, H + 1.95, z1 + .02, false).box('white', x0 + .37, H + .14, z1, x0 + 1.19, H + 1.9, z1 + .035, false).ball('chrome', x0 + 1.1, H + 1, z1 + .07, .035);
  for (let z = z0 + .1; z < z1; z += .2) B.box('white', x1, H + .1, z, x1 + .012, H + h, z + .025, false);
  B.pic('hutwin', x1 + .03, H + 1.3, (z0 + z1) / 2 + .1, .72, .48, 'e').box('white', x1, H + .1, z1 - .95, x1 + .022, H + .4, z1 - .35, false);
}
function roofTop(B) {
  const H = 3.35;
  // 위성안테나
  B.tube('green', [-20.1, H, 1.2], [-20.1, H + 1.25, 1.2], .025, .025, 8).geo('white', new THREE.SphereGeometry(.62, 20, 8, 0, 6.29, 0, .62), -20.45, H + .75, 1.45, .7, 2.0).tube('white', [-20.1, H + 1, 1.2], [-19.75, H + .95, 1.65], .012);
  B.box('sack', -23.5, H, 4.4, -22.4, H + .004, 5, false).box('sack', -23, H, 4.9, -22.7, H + .005, 5.8, false);
}

// ───────── 서쪽: 옥상 계단, 뒤란 ─────────
const WC = [[-31.95, -31.7, .15, 1], [-31.7, -28.77, 2.23, 1], [-28.77, -27.65, .12, 1], [-26.5, -25, .3, 1]];
function westSide(B) { withCut({ x: WC }, () => stairs(B)); withCut({ x: WC, z: [[2, 3.4, -.9], [5.4, 6.35, 2.6], [9.3, 10.2, .65]] }, () => west(B)); }
function stairs(B) {
  const H = HT, n = 20, x0 = -33.0, x1 = -31.95, { zs, ze, zl } = ST, zm = zs + .34 * (ze - zs) / 1, dz = (ze - zs) / n, dy = H / n;
  const pts = [[zs, 0]]; for (let i = 0; i < n; i++) { pts.push([zs + i * dz, (i + 1) * dy], [zs + (i + 1) * dz, (i + 1) * dy]); solid(x0, i ? i * dy - .1 : 0, zs + i * dz, x1, (i + 1) * dy, ze); } pts.push([ze, 0]); B.extrudeX('green', x0, x1, pts);
  B.box('cream', x0 - .01, 0, zm, x0 + .02, 1.25, ze, false); B.box('greenDk', x0, 0, ze, x1, H, zl);
  // 난간 벽
  B.extrudeX('green', x0 - .14, x0, [[zs - .05, 0], [zs - .05, .95], [ze, H + .85], [zl, H + .85], [zl, H - .1], [ze, H - .1], [zm, 1.35], [zm, 0]]); for (let i = 0; i < n; i++) solid(x0 - .14, i * dy, zs + i * dz, x0, (i + 1) * dy + .8, zs + (i + 1) * dz); solid(x0 - .14, 2.6, ze, x0, H + .85, zl); B.box('green', x0 - .14, H, zl - .1, x1, H + .85, zl);
  B.box('cream', x0 - .12, 0, zm, x0 - .1, 1.4, zl, false).box('cream', x0, 0, zl, x1, 2.6, zl + .02, false);
  // 계단 밑 알루미늄 문
  B.box('grey', x0 - .16, .03, -.98, x0 - .12, 1.95, -.18, false).box('darkGlass', x0 - .17, .95, -.9, x0 - .15, 1.85, -.26, false);
  // 가스통 (싱크대 창 아래), 앵글 선반 (뒷문과 다용도실 창 사이), 담 옆 나무
  for (const z of [.45, .82]) { B.cyl('grey', -32.2, .03, z, .16, .16, .95, 18).ball('grey', -32.2, .98, z, .16, .08).cyl('grey', -32.2, 1.03, z, .08, .08, .1, 12); solid(-32.36, 0, z - .16, -32.04, 1.05, z + .16); }
  for (const [x, z] of [[-32.45, 3.2], [-32.02, 3.2], [-32.45, 4.1], [-32.02, 4.1]]) B.tube('black', [x, 0, z], [x, 1.9, z], .02, .02, 4); for (const y of [.2, .75, 1.15, 1.5, 1.85]) B.box(y < 1.4 && y > .3 ? 'grey' : 'black', -32.47, y, 3.18, -32, y + .03, 4.12, false); solid(-32.47, 0, 3.18, -32, 1.9, 4.12);
  tree(B, 'barkDark', -34.45, 0, 1.15, { h: 5.6, r: .22, seed: 77, spread: .95, crook: .7, depth: 5, trunk: .42 }); solid(-34.68, 0, .95, -34.22, 2.5, 1.35);
}
function west(B) {
  // 뒤란 차양
  const c = (z) => 2.72; B.box('ivory', -34.0, 2.6, 3.4, -31.95, 2.7, 10.2).box('ivory', -31.95, 2.6, 6.35, -27.65, 2.7, 10.2).box('steel', -34.02, 2.5, 3.4, -33.9, 2.62, 10.2, false).box('steel', -34, 2.5, 9.95, -27.6, 2.62, 10.07, false);
  for (const z of [4.4, 7.2, 10]) B.box('steel', -34.05, 0, z - .05, -33.93, 2.6, z + .05); B.box('steel', -28, 0, 9.95, -27.9, 2.6, 10.05); for (const z of [5.5, 8.4]) B.geo('glass', cone(.04, .35), -34.05, 2.35, z, 0, PI);
  // 뒷문과 디딤돌, 앵글 선반, 가스통
  B.box('woodDark', -31.99, .5, 4.3, -31.95, 2.35, 5.2, false).box('wood', -32.0, .55, 4.36, -31.97, 2.3, 5.14, false).box('cream', -32.5, 0, 4.1, -31.95, .4, 5.4).box('plank', -32.48, .4, 4.2, -32.05, .44, 5.25, false);
  // 칠 벗겨진 평상 + 말린 나물
  const R = rng(12); for (let i = 0; i < 9; i++) B.box(i % 3 ? 'plank' : 'skyTin', -31.7 + i * .16, .5, 7.2, -31.57 + i * .16, .54, 9.2, false); for (let i = 0; i < 3; i++) B.box('skyTin', -30.1 + i * .45, .62, 7.0, -29.67 + i * .45, .66, 9.3, false);
  solid(-31.7, 0, 7.2, -30.25, .54, 9.2); solid(-30.1, 0, 7, -28.77, .66, 9.3); for (const [x, z] of [[-31.6, 7.3], [-30.4, 7.3], [-31.6, 9.1], [-30.4, 9.1], [-30, 7.1], [-28.9, 7.1], [-30, 9.2], [-28.9, 9.2]]) B.box('skyTin', x, 0, z - .05, x + .09, .6, z + .05, false);
  for (let i = 0; i < 420; i++) { const a = R() * 6.28, r = Math.sqrt(R()), x = -29.5 + Math.cos(a) * r * .5, z = 8 + Math.sin(a) * r * .85, y = .68 + (1 - r) * .1 * R(); B.tube('herb', [x, y, z], [x + (R() - .5) * .16, y + R() * .05, z + (R() - .5) * .16], .009, .004, 3); }
  B.lump('sack', -31.2, .72, 7.6, .42, .22, .35, 3).lump('red', -30.8, .7, 7.9, .36, .2, .3, 5).lump('navy', -28.5, .8, 6.8, .5, .2, .3, 2).box('sack', -29.3, 0, 6.45, -28.3, .6, 7, false).obox('plank', -28.1, .75, 6.9, .6, .5, .05, .4, .5);
  for (let i = 0; i < 6; i++) B.obox('plank', -30.5 + i * .3, .3 + i * .03, 10.15 + (i % 2) * .08, 1.6, .5, .03, .05 * i, .35); B.tube('plank', [-31.5, .5, 10.2], [-34.4, 1.9, 9.9], .07, .07, 4);
  // 자전거 두 대 자리의 붉은 자전거, 유모차, 사다리 (남쪽 골목)
  bike(B, -19.4, 10.2, 1.4, 'red'); stroller(B, -21.6, 10.0, .9); B.lump('sack', -22.4, .25, 9.8, .75, .3, .5, 8).lump('sack', -21.4, .2, 10.2, .4, .3, .3, 4);
  ladder(B, -17.75, 9.3, 1.5, 'ladder', 1.6, .6); ladder(B, -17.6, 7.6, 2.6, 'rust', 1.57, .7);
  crate(B, -33.1, .03, 8.8, 'pink'); B.obox('plank', -33.1, .36, 8.8, .6, .03, .5, .1).cyl('blue', -34.5, .03, 8.2, .14, .19, .14, 20, true).cyl('red', -34.5, .03, 7.7, .12, .15, .2, 14, true);
}
export function bike(B, x, z, ry, k) {
  const c = Math.cos(ry), s = Math.sin(ry), P = (u, y, v = 0) => [x + u * c + v * s, y, z - u * s + v * c], T = (a, b, r = .017, m = k) => B.tube(m, P(...a), P(...b), r);
  for (const u of [-.52, .55]) { const p = P(u, .33); B.ring('rubber', p[0], p[1], p[2], .32, .022, ry).ring('chrome', p[0], p[1], p[2], .295, .01, ry); for (let i = 0; i < 12; i++) { const t = i * PI / 6; T([u, .33], [u + Math.cos(t) * .29, .33 + Math.sin(t) * .29], .0025, 'chrome'); } }
  T([-.52, .33], [-.12, .32]); T([-.12, .32], [-.2, .85]); T([-.52, .33], [-.18, .75]); T([-.17, .74], [.38, .78]); T([-.12, .32], [.4, .68]); T([.36, .92], [.55, .33]); T([.36, .92], [.32, 1.04], .014, 'chrome'); T([.32, 1.04, -.28], [.32, 1.04, .28], .013, 'chrome'); T([.32, 1.04, .28], [.18, 1.02, .3], .018, 'black'); T([.32, 1.04, -.28], [.18, 1.02, -.3], .018, 'black');
  const q = P(-.22, .9); B.ball('black', ...q, .13, .04, .09); T([-.12, .32, .1], [-.02, .22, .12], .012, 'chrome'); T([-.62, .7, -.08], [-.2, .72, -.08], .008, 'chrome'); T([-.62, .7, .08], [-.2, .72, .08], .008, 'chrome');
}
export function stroller(B, x, z, ry, k = 'pink') {
  const c = Math.cos(ry), s = Math.sin(ry), P = (u, y, v = 0) => [x + u * c + v * s, y, z - u * s + v * c]; for (const v of [-.24, .24]) { B.tube('ladder', P(.35, .12, v), P(-.35, 1, v), .018).tube('ladder', P(-.35, .14, v), P(.12, .6, v), .016); for (const [u, r] of [[.38, .09], [-.36, .13]]) { const p = P(u, r + .03, v); B.ring('rubber', ...p, r, .025, ry, 0, 14); } } B.tube('black', P(-.35, 1, -.24), P(-.35, 1, .24), .025);
  B.obox(k, ...P(-.05, .68), .1, .5, .36, ry, 0, .5).obox(k, ...P(.1, .47), .36, .08, .36, ry).lump(k === 'pink' ? 'grey' : k, ...P(-.12, .95), .2, .12, .2, 3);
}

// ───────── 마당 소품 ─────────
function props(B) {
  const R = rng(3);
  // 모판 더미, 비료, 의자, 농기계
  for (let i = 0; i < 16; i++) B.obox('concDark', -1.0 + (i % 2) * .03, .05 + i * .045, 4.9, .62, .04, 1.2, .02 * (i % 3)); solid(-1.35, 0, 4.3, -.65, .75, 5.5); for (let i = 0; i < 12; i++) B.obox('black', -2.0, .05 + i * .045, 4.6, .6, .03, .5, .03 * (i % 3)); B.cyl('white', -2.9, .03, 4.6, .13, .17, .32, 20).cyl('woodRed', -3.2, .03, 4.75, .15, .18, .25);
  for (let i = 0; i < 5; i++) B.lump(i % 2 ? 'sack' : 'sackGreen', -4.7, .14 + i * .13, 4.5, .4, .1, .3, i, 12, .06); B.obox('stone', -4.55, .5, 4.1, .4, .8, .05, .2, -.15).cyl('rubber', -4.75, .03, 8.35, .5, .55, .95, 30).cyl('rubber', -4.75, .98, 8.35, .57, .53, .07, 30).ring('rubber', -4.75, 1.05, 8.35, .3, .012, 0, PI / 2, 30).ring('rubber', -4.75, 1.05, 8.35, .12, .012, 0, PI / 2, 24); solid(-5.2, 0, 7.9, -4.3, 1.05, 8.8);
  // 드럼통 훈연기 (쌓은 검은 통 + 굴뚝)
  B.tube('black', [-7.1, .55, 6.4], [-6.2, .55, 6.4], .3, .3, 24).geo('black', new THREE.CircleGeometry(.3, 24), -6.2, .55, 6.4, PI / 2).geo('black', new THREE.CircleGeometry(.3, 24), -7.1, .55, 6.4, -PI / 2).tube('black', [-7, 1.3, 6.4], [-6.2, 1.3, 6.4], .22, .22, 24).geo('black', new THREE.CircleGeometry(.22, 24), -6.2, 1.3, 6.4, PI / 2).box('black', -7, .8, 6.35, -6.8, 1.15, 6.45, false).cyl('black', -6.4, 1.48, 6.4, .1, .1, .25, 14); solid(-7.1, 0, 6.1, -6.2, 1.5, 6.7);
  // 경운기
  cultivator(B, -7.9, 7.2);
  for (let i = 0; i < 9; i++) B.ring('white', -8.85, .55, 5.75 + i * .02, .5 - i * .012, .012, .15);
  B.box('plank', -8.9, 1.45, 8.6, -6, 1.49, 8.95, false).cyl('crop', -7.6, 1.5, 8.8, .14, .14, .3).cyl('sack', -7.1, 1.49, 8.8, .09, .09, .22).cyl('sack', -6.8, 1.49, 8.8, .09, .09, .22).lump('sack', -8.3, 1.6, 8.8, .4, .1, .15, 3).lump('black', -6.3, .5, 8.35, .7, .6, .5, 6).tube('straw', [-4.6, 1.2, 8.7], [-7.2, 1.6, 8.7], .03);
  // 파란 손수레, 노란 외발수레, 의자
  for (const x of [-8.9, -8.5]) B.tube('blue', [x, .05, 4.6], [x, 1.2, 4.75], .018); for (const y of [.35, .65, .95, 1.18]) B.tube('blue', [-8.9, y, 4.65], [-8.5, y, 4.65], .014);
  B.geo('yellow', new THREE.CylinderGeometry(.45, .28, .28, 4, 1, true), -9.8, .52, 3.4, .78, 0, 0, [1.3, 1, .95]).geo('yellow', new THREE.PlaneGeometry(.55, .4), -9.8, .39, 3.4, 0, -PI / 2).ring('rubber', -9.2, .19, 3.4, .16, .05, 0).tube('chrome', [-9.2, .2, 3.4], [-10.6, .55, 3.15], .02).tube('chrome', [-9.2, .2, 3.4], [-10.6, .55, 3.65], .02); solid(-10.3, 0, 3.1, -9.1, .6, 3.7);
  // 농산물 건조기 / 정미기
  B.box('grey', -10.45, .12, 4.15, -9.5, 1.95, 5.15).pic('dryer', -9.98, 1.04, 4.14, .92, 1.8, 'n').box('white', -10.3, 1.95, 4.3, -9.6, 2.22, 5, false).box('navy', -10.1, 2.0, 4.28, -9.75, 2.17, 4.3, false).box('plank', -10.5, .03, 4.1, -9.45, .12, 5.2, false);
  B.box('mint', -12.95, .08, 4.45, -12.2, 1.4, 5.1).pic('polisher', -12.57, .74, 4.44, .75, 1.32, 'n').box('mint', -12.2, .1, 4.6, -11.98, 1.75, 4.85, false).ring('rubber', -12.55, 1.43, 4.8, .25, .015, 0, PI / 2);
  B.obox('white', -10.7, .25, 4.55, .4, .35, .35, .3).box('teal', -11.75, .03, 4.35, -11.35, .3, 4.7, false).cyl('barkDark', -13.4, .03, 4.6, .24, .24, .72, 16).cyl('plank', -13.4, .75, 4.6, .24, .24, .004, 16); B.tube('plank', [-13.0, .05, 4.9], [-13.15, 1.4, 5.1], .015).obox('blue', -13.6, .95, 4.95, .5, .5, .06, 0, .2);
  crate(B, -13.5, .03, 4.2, 'yellow', 2); B.obox('carton', -12.95, .22, 4.1, .5, .35, .4, .4).cyl('woodRed', -13.3, .03, 3.65, .18, .22, .32, 18); walker(B, -11.2, 3.7, 0);
  // 낡은 소파 두 개
  sofa(B, -16.15, 4.6, 'straw', 1.0); sofa(B, -17.35, 4.6, 'straw', 1.1); B.lump('sack', -16.25, .62, 4.4, .3, .18, .22, 2).lump('blue', -15.95, .5, 4.25, .25, .2, .2, 5).lump('navy', -17.45, .72, 4.5, .4, .12, .28, 9).cyl('red', -17.05, .55, 4.2, .2, .2, .1).cyl('straw', -16.65, .78, 4.3, .2, .08, .1, 16); B.obox('wood', -15.95, .42, 3.5, 1.1, .05, .4, .1).obox('white', -12.4, .15, 3.75, .7, .28, .4, .15);
  // 보행기·유모차들 (집 앞), 화분
  stroller(B, -19.9, 5.2, .7, 'grey'); stroller(B, -19.85, 6.2, 1.2, 'sack'); walker(B, -17.6, 3.1, .4); B.obox('yellow', -17.9, .5, 3.9, .75, .06, .5, .3).cyl('barkDark', -17.2, .03, 3.6, .2, .2, .5, 14); solid(-20.4, 0, 4.8, -19.5, .8, 6.6);
  B.cyl('woodRed', -19.35, .1, 3.9, .18, .25, .2, 16); tree(B, 'barkDark', -19.35, .3, 3.9, { h: 1.1, r: .035, seed: 3, spread: 1, crook: .8, depth: 4, trunk: .35 }); for (const y of [.35, .55, .75, .95, 1.15]) B.tube('chrome', [-19.72, y, 3.75], [-19.72, y, 4.25], .008); B.tube('chrome', [-19.72, .03, 3.75], [-19.72, 1.3, 3.75], .012).tube('chrome', [-19.72, .03, 4.25], [-19.72, 1.3, 4.25], .012);
  B.cyl('onggi', -20.4, .03, 9.6, .2, .3, .18, 24, true).cyl('straw', -20.4, .12, 9.6, .25, .25, .01, 24); for (let i = 0; i < 8; i++) B.ball('pink', -20.5 + R() * .25, .35 + R() * .1, 8.9 + R() * .25, .06); B.cyl('white', -20.4, .03, 9, .14, .18, .28);
}
function pole(B) { // 전봇대 (대문 북쪽)
  B.cyl('conc', .95, 0, -4.3, .17, .1, 10.5, 14); solid(.78, 0, -4.47, 1.12, 5, -4.13); for (const y of [9.6, 9, 8.6]) { B.box('grey', .3, y, -4.35, 1.6, y + .07, -4.25, false); for (const x of [.4, .95, 1.5]) B.cyl('white', x, y + .07, -4.3, .04, .03, .12, 8); }
}
function walker(B, x, z, ry) { const c = Math.cos(ry), s = Math.sin(ry), P = (u, y, v) => [x + u * c + v * s, y, z - u * s + v * c]; for (const v of [-.25, .25]) { B.tube('ladder', P(-.25, .1, v), P(-.15, .95, v), .015).tube('ladder', P(.3, .1, v), P(-.15, .8, v), .015).tube('black', P(-.18, .95, v), P(-.3, .98, v), .02); for (const u of [-.25, .3]) B.ring('rubber', ...P(u, .1, v), .08, .022, ry, 0, 12); } B.obox('sack', ...P(.02, .52, 0), .34, .05, .42, ry); }
export function sofa(B, x, z, k, w) { B.box(k, x - w / 2, .12, z - .42, x + w / 2, .45, z + .4, false).box(k, x - w / 2, .4, z + .2, x + w / 2, .95, z + .45, false).box('wood', x - w / 2 - .06, .1, z - .45, x - w / 2 + .03, .6, z + .35, false).box('wood', x + w / 2 - .03, .1, z - .45, x + w / 2 + .06, .6, z + .35, false); solid(x - w / 2, 0, z - .42, x + w / 2, .5, z + .45); }
function cultivator(B, x, z) {
  for (const v of [-.35, .35]) { B.ring('rubber', x, .3, z + v, .24, .085, 0, 0, 20); for (let i = 0; i < 12; i++) { const a = i * PI / 6; B.obox('rubber', x + Math.cos(a) * .32, .3 + Math.sin(a) * .32, z + v, .05, .05, .2, 0, 0, a); } B.cyl('orange', x, .28, z + v - .03, .08, .08, .06); }
  B.obox('orange', x + .4, .72, z, .55, .4, .42).tube('straw', [x + .1, .8, z - .3], [x + .75, .75, z - .3], .16, .13, 14).cyl('black', x + .45, .92, z + .1, .06, .06, .2).obox('navy', x, .5, z, .7, .16, .4).geo('navy', new THREE.CylinderGeometry(.42, .42, .75, 14, 1, true, 0, PI), x - .65, .35, z, 0, PI / 2, PI / 2);
  for (const v of [-.22, .22]) B.path('orange', [[x + .1, .75, z + v * .5], [x - .7, .95, z + v], [x - 1.15, 1.0, z + v * 1.4]], .03).tube('black', [x - 1.15, 1, z + v * 1.4], [x - 1.35, .98, z + v * 1.5], .035); B.tube('black', [x - .3, .9, z], [x - .35, 1.3, z], .015).ball('black', x - .35, 1.33, z, .04); solid(x - 1.1, 0, z - .45, x + .7, .9, z + .45);
}
