// 윷놀이 규칙. 화면과 상관없이 상태만 다룬다.
// 말 [길, 칸]: 길 0 바깥, 1 모에서 안으로, 2 뒷모에서 안으로, 3 가운데에서 바로 나가는 길. [0,0]=아직 안 올림, 길 -1=났음
export const ROUTE = [[-1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20], [5, 21, 22, 23, 24, 25, 15, 16, 17, 18, 19, 20], [10, 26, 27, 23, 28, 29, 20], [23, 28, 29, 20]];
export const NAME = { '-1': '빽도', 1: '도', 2: '개', 3: '걸', 4: '윷', 5: '모' };
export const node = p => p[0] < 0 ? 99 : ROUTE[p[0]][p[1]];
export const home = p => p[0] === 0 && p[1] === 0;
// 칸 자리 (0~1, 오른쪽 아래가 출발)
export const AT = (() => { const A = {}, L = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], c = [[.9, .9], [.9, .1], [.1, .1], [.1, .9]], m = [.5, .5]; for (let i = 1; i <= 20; i++) A[i] = L(c[(i - 1) / 5 | 0], c[((i - 1) / 5 | 0) + 1 & 3], ((i - 1) % 5 + 1) / 5); A[23] = m; A[21] = L(c[1], m, .36); A[22] = L(c[1], m, .7); A[24] = L(m, c[3], .3); A[25] = L(m, c[3], .64); A[26] = L(c[2], m, .36); A[27] = L(c[2], m, .7); A[28] = L(m, c[0], .3); A[29] = L(m, c[0], .64); return A; })();
export function go(p, n) { // 한 말이 n 칸 간 자리. 갈 수 없으면 null
  let [r, i] = p; if (r < 0) return null; if (home(p) && n < 0) return null;
  if (n < 0) { if (i > 0) return r === 0 && i === 1 ? [0, 20] : turn([r, i - 1], true); return r === 1 ? [0, 4] : r === 2 ? [0, 9] : [1, 2]; }
  i += n; return i >= ROUTE[r].length ? [-1, 0] : turn([r, i]);
}
const turn = ([r, i]) => r === 0 && i === 5 ? [1, 0] : r === 0 && i === 10 ? [2, 0] : r === 1 && i === 3 ? [3, 0] : [r, i];
export function toss(rnd = Math.random) { const s = [0, 1, 2, 3].map(() => rnd() < .56 ? 1 : 0), n = s[0] + s[1] + s[2] + s[3]; return { s, r: n === 0 ? 5 : n === 1 && s[0] ? -1 : n }; } // 1 = 배(평평한 쪽)가 위
// 한 편(seats 의 한 칸)에는 여러 명이 앉는다. id·name 은 이번에 던질 사람, w 는 편 사람들
export const seat = (id, name, c = 0) => ({ id, name, c, w: [{ id, name }] }); // c = 편 색
export const spare = S => [0, 1, 2, 3].find(c => !S.seats.some(q => q.c === c)) ?? 0; // 아직 안 쓴 색
export function join(S, q) { S.seats.push(q); if (S.ph === 'play') S.pc.push(Array.from({ length: S.size }, () => [0, 0])); else if (S.ph === 'end') { S.ph = 'wait'; S.pc = []; } } // 새 편. 놀이 중이면 새 말로 끼어든다
export function remove(S, t) { S.seats.splice(t, 1); if (S.ph === 'end' || S.seats.length < 2) { S.ph = 'wait'; S.pc = []; S.q = []; S.left = 0; S.turn = 0; return; } if (S.ph !== 'play') return; S.pc.splice(t, 1); if (t < S.turn) S.turn--; else if (t === S.turn) { S.turn %= S.seats.length; S.left = 1; S.q = []; } } // 편 빼기
export const head = q => { q.id = q.w[0].id; q.name = q.w[0].name; return q; };
export const fresh = () => ({ n: 0, by: '', ph: 'wait', seats: [], size: 4, turn: 0, left: 0, q: [], pc: [], s: [1, 0, 1, 0], win: -1, msg: '' });
export function start(S) { S.ph = 'play'; S.turn = 0; S.left = 1; S.q = []; S.win = -1; S.pc = S.seats.map(() => Array.from({ length: S.size }, () => [0, 0])); S.msg = ''; }
export function moves(S, t = S.turn) { const O = []; S.q.forEach((n, qi) => { if (S.q.indexOf(n) !== qi) return; const seen = new Set(); S.pc[t].forEach((p, i) => { const k = node(p) + (home(p) ? 'h' : ''); if (p[0] < 0 || seen.has(k)) return; seen.add(k); const to = go(p, n); if (to) O.push({ qi, n, i, to }); }); }); return O; }
export function throwIt(S, t) { S.s = t.s; S.q.push(t.r); S.left--; if (t.r > 3) S.left++; S.msg = NAME[t.r] + (t.r > 3 ? '! 한 번 더' : ''); settle(S); return S; }
export function move(S, m) { // m 은 moves() 가 준 것 가운데 하나
  const P = S.pc[S.turn], from = P[m.i], grp = home(from) ? [m.i] : P.map((p, i) => i).filter(i => P[i][0] >= 0 && node(P[i]) === node(from)); S.q.splice(m.qi, 1); let out = m.to; for (const i of grp) P[i] = out.slice(); let hit = 0;
  if (out[0] >= 0) S.pc.forEach((L, t) => { if (t !== S.turn) L.forEach((p, i) => { if (!home(p) && node(p) === node(out)) { L[i] = [0, 0]; hit++; } }); }); if (hit) S.left++;
  S.msg = hit ? '잡았다! 한 번 더' : out[0] < 0 ? (grp.length > 1 ? grp.length + '개가 한꺼번에 났어요' : '말이 났어요') : ''; S.hit = hit; if (P.every(p => p[0] < 0)) { S.ph = 'end'; S.win = S.turn; S.left = 0; S.q = []; return S; } settle(S); return S;
}
function settle(S) { if (S.left > 0) return; if (S.q.length && moves(S).length) return; if (S.q.length) S.msg = '빽도라서 움직일 말이 없어요'; S.q = []; const q = S.seats[S.turn]; q.w.push(q.w.shift()); head(q); S.turn = (S.turn + 1) % S.seats.length; S.left = 1; }
export function best(S) { // 컴퓨터: 잡기 > 나기 > 업기 > 지름길 > 멀리
  const v = m => { if (m.to[0] < 0) return 60; const k = node(m.to); let s = m.n * .5 + (home(S.pc[S.turn][m.i]) ? 1 : 2); S.pc.forEach((L, t) => L.forEach((p, i) => { if (home(p) || p[0] < 0 || node(p) !== k) return; s += t === S.turn ? (i === m.i ? 0 : 14) : 45; })); if ([5, 10, 23].includes(k)) s += 9; return s; }; return moves(S).sort((a, b) => v(b) - v(a))[0]; }
// 다른 사람에게서 받은 상태 검사
export function valid(S) { const I = (v, a, b) => Number.isInteger(v) && v >= a && v <= b; if (!S || !I(S.n, 0, 1e6) || !['wait', 'play', 'end'].includes(S.ph) || !Array.isArray(S.seats) || S.seats.length > 4 || ![2, 4].includes(S.size) || !Array.isArray(S.q) || S.q.length > 20 || !S.q.every(v => I(v, -1, 5) && v) || !Array.isArray(S.s) || S.s.length !== 4 || !S.s.every(v => I(v, 0, 1)) || !Array.isArray(S.pc)) return null;
  const okId = q => q && typeof q.id === 'string' && /^(cpu\d|[0-9a-f]{12})$/.test(q.id) && typeof q.name === 'string', nm = v => v.replace(/[<>\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').slice(0, 10) || '손님'; if (!S.seats.every(q => q && Array.isArray(q.w) && q.w.length > 0 && q.w.length <= 6 && q.w.every(okId))) return null; const all = S.seats.flatMap(q => q.w.map(v => v.id)); if (new Set(all).size !== all.length) return null; if (S.ph !== 'wait' && (S.seats.length < 2 || S.pc.length !== S.seats.length || !I(S.turn, 0, S.seats.length - 1) || !I(S.left, 0, 20) || !I(S.win, -1, 3) || !S.pc.every(L => Array.isArray(L) && L.length === S.size && L.every(p => Array.isArray(p) && I(p[0], -1, 3) && I(p[1], 0, 20) && (p[0] < 0 || p[1] < ROUTE[p[0]].length))))) return null;
  const C = S.seats.map((q, i) => I(q.c, 0, 3) ? q.c : i); if (new Set(C).size !== C.length) C.forEach((c, i) => { C[i] = i; });
  return { n: S.n, ph: S.ph, by: /^[0-9a-f]{12}$/.test(S.by) ? S.by : '', seats: S.seats.map((q, i) => head({ c: C[i], w: q.w.map(v => ({ id: v.id, name: nm(v.name) })) })), size: S.size, turn: S.turn | 0, left: S.left | 0, q: S.q.slice(), pc: S.pc.map(L => L.map(p => p.slice())), s: S.s.slice(), win: S.win | 0, msg: String(S.msg || '').slice(0, 30), hit: S.hit | 0 }; }
