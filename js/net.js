// 같이하기: Supabase 실시간 방송으로 자리와 물건 상태를 주고받는다. 저장하는 것은 없다.
// 방 이름은 암호로 만든 값이라, 같은 암호를 쓴 사람끼리만 만난다. 받은 값은 모두 검사하고 쓴다
import { THREE } from './kit.js';
import { play } from './sound.js';
import * as TH from './things.js';
import { receive } from './party.js';
const URL_ = 'wss://ifxvjisqholvuhowacgj.supabase.co/realtime/v1/websocket', KEY = 'sb_publishable_w369PGfnJoXsEyiYm1HL-Q_FgMwOMNO'; // 웹페이지에 넣는 공개용 키
const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), num = (...v) => v.every(Number.isFinite), COL = [0x2f6fb3, 0xc4552d, 0x2f8a5b, 0x8a4fa3, 0xc99a1e, 0xb23a5e, 0x3a8f98, 0x6a6f3a];
export const nickname = () => nick || (() => { try { return localStorage.getItem('gibukNick'); } catch { } })() || '나';
export const say = m => toast(m);
const MAX = 12; export const me = Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(16).padStart(2, '0')).join('');
export const peers = new Map();
let X, ws = null, topic = '', nick = '', on = false, ready = false, ref = 0, joined = 0, tries = 0, last = 0, lastS = '', beat = 0, gen = 0, synced = false, retryT = 0;

export const online = () => on;
export const user = mode => { for (const q of peers.values()) if (q.mode === mode) return q; return null; }; // 지금 차(2)나 자전거(1)를 쓰는 다른 사람
const send = d => { if (ready && ws?.readyState === 1) ws.send(JSON.stringify({ topic, event: 'broadcast', ref: String(++ref), join_ref: '1', payload: { type: 'broadcast', event: 'm', payload: { f: me, ...d } } })); };
const r3 = v => Math.round(v * 1000) / 1000;
export const vehicles = () => { const C = X.car, b = X.bike(); send({ t: 'v', c: [C.x, C.y, C.z, C.yaw].map(r3), b: [b.x, b.z, b.yaw].map(r3) }); };

function status(m, bad) { $('netmsg').textContent = m; $('netmsg').classList.toggle('bad', !!bad); $('net').textContent = !on ? '같이하기' : ready ? `같이 ${peers.size + 1}명` : '연결 중'; $('netgo').textContent = on ? '나가기' : '들어가기'; $('nick').disabled = $('pass').disabled = on; const l = $('netlist'); l.textContent = ''; if (ready) for (const [n, c] of [[nick + ' (나)', 0xcdc7bb], ...[...peers.values()].map(q => [q.name, q.color])]) { const e = document.createElement('li'), d = document.createElement('i'); d.style.background = '#' + c.toString(16).padStart(6, '0'); e.append(d, n); l.append(e); } }
let toastT; function toast(m) { const e = $('toast'); e.textContent = m; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { e.hidden = true; }, 3500); }
const okMsg = () => peers.size ? '함께 있어요.' : '들어왔어요. 같은 암호로 들어오는 사람을 기다리는 중이에요.';

async function room(pass) { const d = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('gibuk333|' + pass.trim()))); return 'realtime:gibuk-' + Array.from(d.slice(0, 16), b => b.toString(16).padStart(2, '0')).join(''); }
export async function join(name, pass) { if (on) return; nick = clean(name); on = true; tries = 0; synced = false; if (TH.hold.it) TH.put(); topic = await room(pass); if (on) connect(); }
export function leave() { send({ t: 'x' }); on = ready = false; gen++; clearTimeout(retryT); try { ws?.close(); } catch { } ws = null; for (const id of [...peers.keys()]) gone(id, true); status('나왔어요.'); }
const clean = s => String(s ?? '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069<>]/g, '').trim().slice(0, 10) || '손님';

function connect() {
  const my = ++gen; ready = false; status('연결하는 중이에요.'); try { ws = new WebSocket(`${URL_}?apikey=${KEY}&vsn=1.0.0`); } catch { return retry(my); }
  const w = ws, guard = setTimeout(() => { if (my === gen && !ready) w.close(); }, 12000);
  w.onopen = () => w.send(JSON.stringify({ topic, event: 'phx_join', ref: '1', join_ref: '1', payload: { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, private: false } } }));
  w.onmessage = e => { if (my !== gen) return; let m; try { m = JSON.parse(e.data); } catch { return; } if (m.topic !== topic) return; if (m.event === 'phx_reply' && m.ref === '1') { if (m.payload?.status !== 'ok') return w.close(); clearTimeout(guard); ready = true; tries = 0; joined = Date.now(); hello(1); status(okMsg()); } else if (m.event === 'broadcast' && m.payload?.event === 'm') { try { got(m.payload.payload); } catch (q) { console.warn('받은 소식을 읽지 못함', q); } } else if (m.event === 'phx_error' || m.event === 'phx_close') w.close(); };
  w.onclose = () => { clearTimeout(guard); retry(my); }; w.onerror = () => {};
}
function retry(my) { if (my !== gen || !on) return; ready = false; tries++; if (tries > 6) { on = false; for (const id of [...peers.keys()]) gone(id, true); return status('연결하지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.', true); } status(`연결이 끊겨 다시 잇는 중이에요 (${tries}번째).`, true); retryT = setTimeout(() => { if (my === gen && on) connect(); }, Math.min(12000, 700 * 2 ** tries)); }
const hello = n => { send({ t: 'h', n: nick, j: joined, w: n }); lastS = ''; if (TH.hold.it) send({ t: 'take', a: TH.hold.it.id }); };

// ── 다른 사람의 모습 ──
function sprite(name) { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 256; c.height = 64; g.font = '700 30px "Apple SD Gothic Neo","Noto Sans KR",sans-serif'; const w = Math.min(250, g.measureText(name).width + 30); g.fillStyle = '#14201ecc'; g.beginPath(); g.roundRect(128 - w / 2, 8, w, 46, 10); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, 128, 32, 236); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, fog: false, toneMapped: false })); s.scale.set(1.1, .275, 1); return s; }
function appear(id, name, j, col) {
  const g = new THREE.Group(), b = X.av.clone(); b.visible = true; const h = [...id].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7), color = COL[Math.abs(h) % COL.length], coat = X.coat.clone(); coat.color.set(color); b.traverse(e => { if (e.material === X.coat) e.material = coat; }); const s = sprite(name); g.add(b, s); g.visible = false; X.scene.add(g);
  const q = { id, name, j, color, g, b, s, coat, limb: b.children.slice(0, 4), x: 0, y: 0, z: 0, yaw: 0, T: null, sp: 0, walk: 0, mode: 0, seen: performance.now() }; peers.set(id, q); return q;
}
function gone(id, quiet) { const q = peers.get(id); if (!q) return; peers.delete(id); X.scene.remove(q.g); q.s.material.map.dispose(); q.s.material.dispose(); q.coat.dispose(); for (const it of TH.items) if (it.by === id) TH.drop(it, { x: q.x, y: q.y + .9, z: q.z }, { x: 0, y: 0, z: 0 }, false); if (!quiet) { toast(q.name + ' 나갔어요'); status(okMsg()); } }

// ── 받기 ──
const near = a => Array.isArray(a) && num(...a) && a.every(v => Math.abs(v) < 1e4);
function got(d) {
  if (!d || typeof d.f !== 'string' || !/^[0-9a-f]{12}$/.test(d.f) || d.f === me) return; let q = peers.get(d.f);
  if (d.t === 'x') return gone(d.f);
  if (d.t === 'h') { const nw = !q; if (nw) { if (peers.size >= MAX - 1) return; q = appear(d.f, clean(d.n), num(d.j) ? d.j : 0); toast(q.name + ' 들어왔어요'); } q.seen = performance.now(); if (d.w) { hello(0); if (![...peers.values()].some(p => p !== q && p.j < joined)) send({ t: 's', to: d.f, d: full() }); } /* 인사가 먼저 닿아야 방 상태를 받아 준다 */ if (nw) status(okMsg()); return; }
  if (!q) { if (performance.now() - (got.ask || 0) > 3000) { got.ask = performance.now(); hello(0); send({ t: 'who' }); } return; } q.seen = performance.now();
  if (d.t === 'who') hello(0);
  else if (d.t === 'p' && near(d.p) && d.p.length === 8) { const [x, y, z, yaw, mode, v, st, cy] = d.p, first = !q.T; q.T = { x, y, z, yaw, v, st, cy }; q.mode = mode === 1 || mode === 2 ? mode : 0; if (first || Math.hypot(x - q.x, z - q.z) > 18) Object.assign(q, { x, y, z, yaw }); q.g.visible = true; if (q.mode === 2 && X.P.car && d.f < me) X.eject(); if (q.mode === 1 && X.P.bike && d.f < me) X.eject(); }
  else if (d.t === 'v') { if (near(d.c) && d.c.length === 4 && !X.P.car) X.setCar(...d.c); if (near(d.b) && d.b.length === 3 && !X.P.bike) X.setBike(...d.b); }
  else if (d.t === 'set') setState(d.a, d.b, false);
  else if (d.t === 'hit') { const t = TH.byId[d.a]; if (t?.hit) t.hit(); }
  else if (d.t === 'door') { const o = X.doors[d.a]; if (o && num(d.b) && d.b >= 0 && d.b <= 1) { o.t = d.b; play(d.b ? 'door' : 'close', { x: o.cx, y: o.y + 1, z: o.cz }); } }
  else if (d.t === 'note' && Number.isInteger(d.a) && d.a >= 48 && d.a <= 90) play('note', TH.PIANO, d.a);
  else if (d.t === 'yut') receive(d.a);
  else if (d.t === 'horn') play('horn', { x: q.x, y: q.y + 1, z: q.z });
  else if (d.t === 'take') { const it = item(d.a); if (it) { if (it.by === 'me') { if (d.f > me) return; TH.hold.it = null; it.by = null; } for (const o of TH.items) if (o.by === d.f && o !== it) o.by = null; it.by = null; TH.take(it, d.f, false); } }
  else if (d.t === 'drop' && near(d.b) && d.b.length === 6) { const it = item(d.a), [x, y, z, a, b, c] = d.b; if (it && it.by !== 'me') TH.drop(it, { x, y, z }, { x: clamp(a, -40, 40), y: clamp(b, -40, 40), z: clamp(c, -40, 40) }, false); }
  else if (d.t === 'rest' && near(d.b) && d.b.length === 3) { const it = item(d.a); if (it && !it.by) TH.place(it, ...d.b); }
  else if (d.t === 's' && d.to === me && !synced && d.d) { synced = true; const S = d.d; for (const t of TH.things) if (!t.item && !t.hit && (!t.open || t.sync)) setState(t.id, S.s?.[t.id] ?? (t.id.startsWith('light:') ? -1 : 0), true); for (const k in TH.extra) TH.extra[k].set(S[k]); if (Array.isArray(S.i)) for (const e of S.i.slice(0, 60)) { const it = item(e?.[0]); if (it && !it.by && near(e.slice(1)) && e.length === 4) TH.place(it, e[1], e[2], e[3]); } if (Array.isArray(S.d)) X.doors.forEach((o, i) => { if (num(S.d[i]) && S.d[i] >= 0 && S.d[i] <= 1) o.t = S.d[i]; }); if (Array.isArray(S.h)) for (const e of S.h) { const it = item(e?.[0]); if (it && peers.has(e[1])) TH.take(it, e[1], false); } if (near(S.c) && S.c.length === 4 && !X.P.car) X.setCar(...S.c); if (near(S.b) && S.b.length === 3 && !X.P.bike) X.setBike(...S.b); }
}
const item = id => TH.items.find(i => i.id === id);
function setState(id, v, quiet) { const t = TH.byId[id]; if (!t || t.hit || t.open && !t.sync || !Number.isInteger(v) || v < (id.startsWith('light:') ? -1 : 0) || v >= (t.n || 2)) return; if (t.s !== v) TH.apply(id, v, quiet); }
const full = () => ({ ...TH.snapshot(), ...Object.fromEntries(Object.entries(TH.extra).map(([k, e]) => [k, e.get()])), d: X.doors.map(o => r3(o.t)), h: TH.items.filter(i => i.by).map(i => [i.id, i.by === 'me' ? me : i.by]), c: [X.car.x, X.car.y, X.car.z, X.car.yaw].map(r3), b: (b => [b.x, b.z, b.yaw].map(r3))(X.bike()) });

// ── 보내기: 무료 한도(1초 100건)를 넘지 않게 사람이 많을수록 뜸하게 ──
function pump() {
  if (!on) return; const now = performance.now(); if (now - beat > 25000) { beat = now; if (ws?.readyState === 1) ws.send(JSON.stringify({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(++ref) })); }
  for (const [id, q] of peers) if (now - q.seen > 14000) gone(id); if (!ready || !peers.size) return;
  const n = peers.size + 1, gap = 1000 / Math.max(1.2, Math.min(6, 60 / (n * n))); if (now - last < gap) return; const P = X.P, C = X.car, p = [P.x, P.y, P.z, P.yaw, P.car ? 2 : P.bike ? 1 : 0, P.car ? C.v : P.sp || 0, P.car ? C.st : 0, C.yaw].map(r3), s = p.slice(0, P.car ? 8 : 5).join(); if (s === lastS && now - last < 4000) return; last = now; lastS = s; send({ t: 'p', p });
}
export function stepNet(dt) { // 화면마다: 남의 자리를 부드럽게 따라간다
  const k = 1 - Math.exp(-dt * 7), arc = (a, b) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
  for (const q of peers.values()) {
    const T = q.T; if (!T) continue; const ox = q.x, oz = q.z; q.x += (T.x - q.x) * k; q.y += (T.y - q.y) * k; q.z += (T.z - q.z) * k; q.yaw = arc(q.yaw, q.mode === 2 ? T.cy : T.yaw); const sp = dt ? Math.hypot(q.x - ox, q.z - oz) / dt : 0; q.sp += (sp - q.sp) * Math.min(1, dt * 6); q.walk += q.sp * dt * 3; const m = q.mode;
    q.b.visible = m !== 2; q.b.position.set(q.x, q.y + (m === 1 ? .12 : 0), q.z); q.b.rotation.y = q.yaw; const s = Math.min(1, q.sp / 3) * .65, held = TH.items.find(i => i.by === q.id); q.limb.forEach((l, i) => { const a = i >> 1, arm = i & 1; l.rotation.x = arm ? held ? 1.05 : m === 1 ? 1.15 : -Math.sin(q.walk + a * Math.PI) * s * .8 : m === 1 ? .75 + Math.sin(q.walk * .8 + a * Math.PI) * .35 : Math.sin(q.walk + a * Math.PI) * s; });
    const d = Math.hypot(q.x - X.cam.position.x, q.y - X.cam.position.y, q.z - X.cam.position.z), e = clamp(d / 7, .7, 5); q.s.position.set(q.x, q.y + (m === 2 ? 1.75 : m === 1 ? 2.05 : 1.9) + e * .1, q.z); q.s.scale.set(1.1 * e, .275 * e, 1); q.s.visible = d < 260;
    if (held) TH.hand(held, q.x, q.y, q.z, q.yaw); if (m === 2) X.setCar(q.x, q.y, q.z, q.yaw, T.st, T.v); if (m === 1) X.setBike(q.x, q.z, q.yaw + Math.PI / 2, q.y);
  }
}
export function initNet(ctx) {
  X = ctx; TH.setHook((t, a, b) => { if (t === 'hit' || t === 'horn') send({ t, a }); else send({ t, a, b }); }); setInterval(pump, 80); addEventListener('pagehide', () => { if (on) send({ t: 'x' }); }); document.addEventListener('visibilitychange', () => { if (!document.hidden && on && !ready) { tries = 0; clearTimeout(retryT); connect(); } });
  try { $('nick').value = localStorage.getItem('gibukNick') || ''; } catch { }
  $('netform').addEventListener('submit', e => { e.preventDefault(); if (on) return leave(); const n = $('nick').value.trim(), p = $('pass').value.trim(); if (!n) { status('별명을 적어 주세요.', true); return $('nick').focus(); } if (p.length < 4) { status('방 암호는 네 글자 이상이어야 해요.', true); return $('pass').focus(); } try { localStorage.setItem('gibukNick', n); } catch { } $('nick').blur(); $('pass').blur(); join(n, p); }); status('');
}
