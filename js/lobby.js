// 모임 목록. 서버에 저장하지 않는 대신, 각자 본 모임을 기기에 적어 두고 목록을 여는 사람끼리 서로 알려 준다.
// 사람이 있는 모임은 그 모임에서 가장 먼저 온 사람이 인원을 답한다
const KEY = 'gibukRooms', DAY = 864e5, known = new Map(), live = new Map(), okR = r => typeof r === 'string' && /^[0-9a-f]{8}$/.test(r);
export const title = s => String(s ?? '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069<>]/g, '').trim().slice(0, 14);
let C, ws = null, wish = false, up = false, gen = 0, ref = 0, beat = 0, asked = 0, told = 0, tries = 0, retry = 0, heard = 0, need = false; const topic = 'realtime:gibuk-' + (globalThis.__gibukLobby || 'lobby');
const keep = () => { const old = Date.now() - 60 * DAY, L = [...known.values()].filter(e => !e.x || e.x > old).sort((a, b) => (b.x || b.t) - (a.x || a.t)).slice(0, 40); known.clear(); for (const e of L) known.set(e.r, e); try { localStorage.setItem(KEY, JSON.stringify(L)); } catch { } };
function merge(L, first) { let ch = false; if (Array.isArray(L)) for (const e of L.slice(0, 40)) { const n = title(e?.n); if (!e || !okR(e.r) || !n || !Number.isFinite(e.t) || e.x && !Number.isFinite(e.x)) continue; const o = known.get(e.r), x = Math.min(e.x || 0, Date.now()); if (!o) { known.set(e.r, { r: e.r, n, t: Math.min(e.t, Date.now()), x }); ch = true; } else if (x > (o.x || 0) && !live.has(e.r)) { o.x = x; ch = true; } } if (ch && !first) { keep(); C.change(); } }
const send = d => { if (up && ws?.readyState === 1) ws.send(JSON.stringify({ topic, event: 'broadcast', ref: String(++ref), join_ref: '1', payload: { type: 'broadcast', event: 'm', payload: { f: C.me, ...d } } })); };
const ask = k => { asked = performance.now(); send({ t: 'ask', k: k ? 1 : 0 }); };
export function tell(force) { const R = C.room(); if (!R || !force && performance.now() - told < 1200) { if (R) need = true; return; } need = false; told = performance.now(); note(R.r, R.n); send({ t: 'live', r: R.r, n: R.n, c: R.c }); } // 내 모임의 인원
function note(r, n) { const o = known.get(r); if (!o) { known.set(r, { r, n, t: Date.now(), x: 0 }); keep(); } else if (o.x) { o.x = 0; keep(); } }
function got(d) {
  if (!d || d.f === C.me) return;
  if (d.t === 'ask') { tell(); if (d.k) { const h = heard; setTimeout(() => { if (heard === h && known.size) send({ t: 'know', k: [...known.values()] }); }, 150 + Math.random() * 1100); } }
  else if (d.t === 'know') { if (d.k?.length > 1) heard++; merge(d.k); const R = C.room(); if (R && known.get(R.r)?.x) tell(true); }
  else if (d.t === 'live' && okR(d.r) && title(d.n) && Number.isInteger(d.c) && d.c >= 0 && d.c <= 12) { if (d.c) { const o = live.get(d.r); live.set(d.r, { c: d.c, at: performance.now() }); note(d.r, title(d.n)); if (o?.c !== d.c) C.change(); } else if (live.delete(d.r)) C.change(); }
}
function open() {
  const my = ++gen; clearTimeout(retry); try { ws = new WebSocket(C.url); } catch { return; } const w = ws;
  w.onopen = () => w.send(JSON.stringify({ topic, event: 'phx_join', ref: '1', join_ref: '1', payload: { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, private: false } } }));
  w.onmessage = e => { if (my !== gen) return; let m; try { m = JSON.parse(e.data); } catch { return; } if (m.topic !== topic) return; if (m.event === 'phx_reply' && m.ref === '1') { if (m.payload?.status !== 'ok') return w.close(); up = true; tries = 0; ask(1); send({ t: 'know', k: [...known.values()] }); tell(true); C.change(); } else if (m.event === 'broadcast') got(m.payload?.payload); else if (m.event === 'phx_error' || m.event === 'phx_close') w.close(); };
  w.onclose = () => { if (my !== gen) return; up = false; ws = null; tries++; C.change(); if (wish) retry = setTimeout(() => { if (wish && my === gen) open(); }, Math.min(15000, 800 * 2 ** tries)); }; w.onerror = () => {};
}
export function want(v) { // 목록을 보고 있거나, 내가 모임을 대표할 때만 이어 둔다
  if (v !== wish) { wish = v; if (v) { live.clear(); tries = 0; open(); } else { gen++; up = false; clearTimeout(retry); try { ws?.close(); } catch { } ws = null; } } if (!up) return; const now = performance.now();
  if (now - beat > 25000) { beat = now; ws?.readyState === 1 && ws.send(JSON.stringify({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(++ref) })); } if (C.room()) { if (need && now - told > 1200 || now - told > 20000) tell(true); return; }
  if (now - asked > 5000) ask(0); for (const [r, l] of live) if (now - l.at > 13000) { live.delete(r); C.change(); }
}
export const state = () => up ? 'up' : tries > 1 ? 'bad' : 'wait';
export const bye = (r, n) => { live.delete(r); send({ t: 'live', r, n, c: 0 }); }; // 마지막 사람이 나갈 때
export const list = () => [...known.values()].filter(e => !e.x).map(e => ({ r: e.r, n: e.n, t: e.t, c: live.get(e.r)?.c || 0 })).sort((a, b) => b.c - a.c || b.t - a.t).slice(0, 20);
export function add(n) { const e = { r: Array.from(crypto.getRandomValues(new Uint8Array(4)), b => b.toString(16).padStart(2, '0')).join(''), n: title(n), t: Date.now(), x: 0 }; known.set(e.r, e); keep(); send({ t: 'know', k: [e] }); return e; }
export function del(r) { const e = known.get(r); if (!e || live.has(r)) return false; e.x = Date.now(); keep(); send({ t: 'know', k: [e] }); C.change(); return true; }
export function initLobby(ctx) { C = ctx; try { merge(JSON.parse(localStorage.getItem(KEY)), true); } catch { } }
