// 같이하기: Supabase 실시간 방송으로 자리와 물건 상태를 주고받는다. 저장하는 것은 없다 (방명록만 따로 남는다).
// 모임 목록(lobby.js)에서 고른 모임에 들어간다. 받은 값은 모두 검사하고 쓴다
import { THREE } from './kit.js';
import { play } from './sound.js';
import * as TH from './things.js';
import { receive } from './party.js';
import * as LK from './look.js';
import * as LB from './lobby.js';
import * as V from './voice.js';
import { changed } from './guestbook.js';
const URL_ = 'wss://ifxvjisqholvuhowacgj.supabase.co/realtime/v1/websocket', KEY = 'sb_publishable_w369PGfnJoXsEyiYm1HL-Q_FgMwOMNO'; // 웹페이지에 넣는 공개용 키
const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), num = (...v) => v.every(Number.isFinite), COL = [0x2f6fb3, 0xc4552d, 0x2f8a5b, 0x8a4fa3, 0xc99a1e, 0xb23a5e, 0x3a8f98, 0x6a6f3a];
export const nickname = () => nick || (() => { try { return localStorage.getItem('gibukNick'); } catch { } })() || '나';
export const say = m => toast(m);
const MAX = 12; export const me = Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(16).padStart(2, '0')).join('');
export const peers = new Map();
let R = null, sig = ''; // 들어가 있는 모임 { r, n }
let X, ws = null, topic = '', nick = '', on = false, ready = false, ref = 0, joined = 0, tries = 0, last = 0, lastS = '', beat = 0, gen = 0, synced = false, retryT = 0;

export const online = () => on; export const voice = V;
export const user = mode => { for (const q of peers.values()) if (q.mode === mode) return q; return null; }; // 지금 차(2)나 자전거(1)를 쓰는 다른 사람
export const riders = () => [...peers.values()].filter(q => q.seat != null); // 차에 탄 다른 사람
const driving = () => X.P.car && !X.P.seat;
const send = d => { if (ready && ws?.readyState === 1) ws.send(JSON.stringify({ topic, event: 'broadcast', ref: String(++ref), join_ref: '1', payload: { type: 'broadcast', event: 'm', payload: { f: me, ...d } } })); };
const r3 = v => Math.round(v * 1000) / 1000;
export const vehicles = () => { const C = X.car, b = X.bike(); send({ t: 'v', c: [C.x, C.y, C.z, C.yaw].map(r3), b: [b.x, b.z, b.yaw].map(r3) }); };

function status(m, bad) {
  $('say').hidden = !ready; voiceUi(); if (!ready) chat(false); $('netmsg').textContent = m; $('netmsg').classList.toggle('bad', !!bad); $('net').textContent = !on ? '같이하기' : ready ? `같이 ${peers.size + 1}명` : '연결 중'; $('nethead').textContent = on ? R.n : '같이하기'; $('netoff').hidden = on; $('neton').hidden = $('netout').hidden = !on;
  const l = $('netlist'); l.textContent = ''; if (ready) for (const [n, c, v] of [[nick + ' (나)', 0xe9e3d5, V.state()], ...[...peers.values()].map(q => [q.name, q.color, q.vo ? q.vm ? 'mute' : 'on' : 'off'])]) { const e = document.createElement('li'), d = document.createElement('i'); d.style.background = '#' + c.toString(16).padStart(6, '0'); e.append(d, n); if (v !== 'off') { const m = document.createElement('small'); m.textContent = v === 'on' ? '마이크 켬' : '듣는 중'; e.append(m); } l.append(e); } if (host()) LB.tell(); rooms();
}
function voiceUi() { const v = V.state(), b = $('voice'); b.hidden = !ready; b.dataset.v = v; const n = [...peers.values()].filter(q => q.vo).length; b.classList.toggle('call', v === 'off' && n > 0); b.textContent = { off: n ? `음성 ${n}명` : '음성', on: '마이크 켬', mute: '마이크 끔', hear: '듣기만' }[v]; b.setAttribute('aria-label', { off: '음성 대화 켜기', on: '마이크 끄기', mute: '마이크 켜기', hear: '마이크 켜기' }[v]); $('voff').hidden = v === 'off'; }
const host = () => ready && ![...peers.values()].some(p => p.j < joined || p.j === joined && p.id < me);
let sure = ''; function rooms() { // 모임 목록 그리기
  const u = $('rooms'), L = LB.list(), st = LB.state(), k = JSON.stringify([L, st, sure]); if (on || k === sig) return; sig = k; const had = u.contains(document.activeElement) && document.activeElement.dataset.k; u.textContent = ''; $('roommsg').textContent = st === 'bad' ? '모임을 찾지 못했어요. 인터넷을 확인해 주세요.' : L.length ? '' : st === 'wait' ? '모임을 찾는 중이에요.' : '아직 모임이 없어요. 아래에서 만들어 보세요.';
  for (const e of L) { const li = document.createElement('li'), t = document.createElement('span'), c = document.createElement('small'), b = (txt, cls, f, dis) => { const q = document.createElement('button'); q.type = 'button'; q.className = 'chip ' + cls; q.textContent = txt; q.disabled = !!dis; q.dataset.k = cls + e.r; q.setAttribute('aria-label', `${e.n} ${txt}`); q.onclick = f; li.append(q); if (had === cls + e.r) q.focus(); }; t.textContent = e.n; c.textContent = e.c ? `${e.c}명 있어요` : '비어 있어요'; t.append(c); li.append(t); if (!e.c) b(sure === e.r ? '정말 삭제' : '삭제', sure === e.r ? 'del yes' : 'del', () => { if (sure !== e.r) { sure = e.r; rooms(); setTimeout(() => { if (sure === e.r) { sure = ''; rooms(); } }, 4000); } else { sure = ''; LB.del(e.r); rooms(); } }); b(e.c >= MAX ? '가득 참' : '들어가기', 'in', () => enter(e), e.c >= MAX); u.append(li); }
}
function enter(e) { const n = $('nick').value.trim(); if (!n) { status('별명을 먼저 적어 주세요.', true); return $('nick').focus(); } try { localStorage.setItem('gibukNick', n); } catch { } document.activeElement?.blur(); join(n, e || LB.add($('roomn').value.trim() || clean(n) + '네 모임')); $('roomn').value = ''; }
let toastT; function toast(m) { const e = $('toast'); e.textContent = m; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { e.hidden = true; }, 3500); }
const okMsg = () => peers.size ? '함께 있어요.' : '들어왔어요. 다른 사람은 목록에서 이 모임을 누르면 돼요.';

export function join(name, room) { if (on) return; nick = clean(name); R = { r: room.r, n: room.n }; on = true; tries = 0; synced = false; topic = 'realtime:gibuk-r-' + R.r; connect(); }
export function leave() { V.stop(); if (host() && !peers.size) LB.bye(R.r, R.n); send({ t: 'x' }); on = ready = false; gen++; clearTimeout(retryT); try { ws?.close(); } catch { } ws = null; for (const id of [...peers.keys()]) gone(id, true); sig = ''; status('나왔어요.'); }
const clean = s => String(s ?? '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069<>]/g, '').trim().slice(0, 10) || '손님';

function connect() {
  const my = ++gen; ready = false; status('연결하는 중이에요.'); try { ws = new WebSocket(`${URL_}?apikey=${KEY}&vsn=1.0.0`); } catch { return retry(my); }
  const w = ws, guard = setTimeout(() => { if (my === gen && !ready) w.close(); }, 12000);
  w.onopen = () => w.send(JSON.stringify({ topic, event: 'phx_join', ref: '1', join_ref: '1', payload: { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, private: false } } }));
  w.onmessage = e => { if (my !== gen) return; let m; try { m = JSON.parse(e.data); } catch { return; } if (m.topic !== topic) return; if (m.event === 'phx_reply' && m.ref === '1') { if (m.payload?.status !== 'ok') return w.close(); clearTimeout(guard); ready = true; tries = 0; joined = Date.now(); hello(1); V.tell(1); status(okMsg()); } else if (m.event === 'broadcast' && m.payload?.event === 'm') { try { got(m.payload.payload); } catch (q) { console.warn('받은 소식을 읽지 못함', q); } } else if (m.event === 'phx_error' || m.event === 'phx_close') w.close(); };
  w.onclose = () => { clearTimeout(guard); retry(my); }; w.onerror = () => {};
}
function retry(my) { if (my !== gen || !on) return; ready = false; tries++; if (tries > 6) { V.stop(); on = false; sig = ''; for (const id of [...peers.keys()]) gone(id, true); return status('연결하지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.', true); } status(`연결이 끊겨 다시 잇는 중이에요 (${tries}번째).`, true); retryT = setTimeout(() => { if (my === gen && on) connect(); }, Math.min(12000, 700 * 2 ** tries)); }
const hello = n => { send({ t: 'h', n: nick, j: joined, w: n, k: LK.look }); lastS = ''; };

// ── 다른 사람의 모습 ──
function sprite(name) { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 256; c.height = 64; g.font = '700 30px "Apple SD Gothic Neo","Noto Sans KR",sans-serif'; const w = Math.min(250, g.measureText(name).width + 30); g.fillStyle = '#14201ecc'; g.beginPath(); g.roundRect(128 - w / 2, 8, w, 46, 10); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, 128, 32, 236); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, fog: false, toneMapped: false })); s.scale.set(1.1, .275, 1); return s; }
function appear(id, name, j, L) {
  const g = new THREE.Group(), b = LK.dress(LK.body(), LK.valid(L) || LK.valid([0, 0, 2, 0, 0, 1, 0])); const h = [...id].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7), color = COL[Math.abs(h) % COL.length], s = sprite(name); g.add(b, s); g.visible = false; X.scene.add(g);
  const q = { id, name, j, color, g, b, s, limb: b.children.slice(0, 4), x: 0, y: 0, z: 0, yaw: 0, T: null, sp: 0, walk: 0, mode: 0, seat: null, seen: performance.now() }; peers.set(id, q); return q;
}
function gone(id, quiet) { const q = peers.get(id); if (!q) return; peers.delete(id); V.drop(id); X.scene.remove(q.g); q.s.material.map.dispose(); q.s.material.dispose(); LK.undress(q.b); hush(q); if (!quiet) { toast(q.name + ' 나갔어요'); status(okMsg()); } }

// ── 대화: 지금 방에 있는 사람에게만 가고 어디에도 남지 않는다 ──
const words = s => typeof s === 'string' ? s.replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').trim().slice(0, 80) : '';
let fadeT; function line(name, m, c) { const l = $('chatlog'), e = document.createElement('li'), b = document.createElement('b'); b.textContent = name; b.style.setProperty('--c', '#' + c.toString(16).padStart(6, '0')); e.append(b, ' ', m); l.append(e); while (l.children.length > 40) l.firstChild.remove(); l.scrollTop = 1e6; l.classList.remove('fade'); clearTimeout(fadeT); if ($('chatform').hidden) fadeT = setTimeout(() => l.classList.add('fade'), 12000); }
export function chat(on) { if (on && !ready) return false; const f = $('chatform'), l = $('chatlog'); if (f.hidden === !on) return true; f.hidden = !on; $('say').setAttribute('aria-expanded', on); $('chat').classList.toggle('open', on); clearTimeout(fadeT); l.classList.remove('fade'); if (on) { $('chatin').focus(); l.scrollTop = 1e6; } else { $('chatin').blur(); fadeT = setTimeout(() => l.classList.add('fade'), 6000); } return true; }
function hush(q) { if (!q.bub) return; q.g.remove(q.bub); q.bub.material.map.dispose(); q.bub.material.dispose(); q.bub = null; }
function bubble(q, m) { // 말하는 사람 머리 위 말풍선
  hush(q); const c = document.createElement('canvas'), g = c.getContext('2d'), font = '600 30px "Apple SD Gothic Neo","Noto Sans KR",sans-serif'; g.font = font; const L = ['']; for (const ch of m) { if (g.measureText(L.at(-1) + ch).width > 400) { if (L.length === 4) { L[3] = L[3].slice(0, -1) + '…'; break; } L.push(''); } L[L.length - 1] += ch; }
  const w = Math.max(...L.map(t => g.measureText(t).width)) + 44, h = L.length * 38 + 28; c.width = 512; c.height = 256; g.font = font; const y = 236 - h; g.fillStyle = '#fffdf6'; g.beginPath(); g.roundRect(256 - w / 2, y, w, h, 16); g.fill(); g.beginPath(); g.moveTo(242, y + h - 1); g.lineTo(256, 254); g.lineTo(270, y + h - 1); g.fill(); g.fillStyle = '#20292b'; g.textAlign = 'center'; g.textBaseline = 'middle'; L.forEach((t, i) => g.fillText(t.trim(), 256, y + 34 + i * 38));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; q.bub = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, fog: false, toneMapped: false })); q.bub.center.set(.5, 0); q.bub.renderOrder = 2; q.g.add(q.bub); q.bubT = performance.now() + 4000 + m.length * 90;
}

// ── 받기 ──
const near = a => Array.isArray(a) && num(...a) && a.every(v => Math.abs(v) < 1e4);
function got(d) {
  if (!d || typeof d.f !== 'string' || !/^[0-9a-f]{12}$/.test(d.f) || d.f === me) return; let q = peers.get(d.f);
  if (d.t === 'x') return gone(d.f);
  if (d.t === 'h') { const nw = !q; if (nw) { if (peers.size >= MAX - 1) return; q = appear(d.f, clean(d.n), num(d.j) ? d.j : 0, d.k); toast(q.name + ' 들어왔어요'); } q.seen = performance.now(); if (d.w) { hello(0); V.tell(); if (![...peers.values()].some(p => p !== q && p.j < joined)) send({ t: 's', to: d.f, d: full() }); } /* 인사가 먼저 닿아야 방 상태를 받아 준다 */ if (nw) status(okMsg()); return; }
  if (!q) { if (performance.now() - (got.ask || 0) > 3000) { got.ask = performance.now(); hello(0); send({ t: 'who' }); } return; } q.seen = performance.now();
  if (d.t === 'who') hello(0);
  else if (d.t === 'p' && near(d.p) && d.p.length === 8) { const [x, y, z, yaw, mode, v, st, cy] = d.p, first = !q.T; q.T = { x, y, z, yaw, v, st, cy }; q.T.st = clamp(st, -.7, .7); q.T.v = clamp(v, -30, 30); q.mode = [1, 2, 3, 4, 5, 6, 7, 8].includes(mode) ? mode : 0; q.seat = q.mode === 2 ? 0 : q.mode > 4 ? q.mode - 4 : null; if (first || Math.hypot(x - q.x, z - q.z) > 18) Object.assign(q, { x, y, z, yaw }); q.g.visible = true; if (q.seat != null && X.P.car && q.seat === X.P.seat && d.f < me) X.bump(); if (q.mode === 1 && X.P.bike && d.f < me) X.eject(); }
  else if (d.t === 'v') { if (near(d.c) && d.c.length === 4 && !driving()) X.setCar(...d.c); if (near(d.b) && d.b.length === 3 && !X.P.bike) X.setBike(...d.b); }
  else if (d.t === 'set') setState(d.a, d.b, false);
  else if (d.t === 'hit') { const t = TH.byId[d.a]; if (t?.hit) t.hit(); }
  else if (d.t === 'door') { const o = X.doors[d.a]; if (o && num(d.b) && d.b >= 0 && d.b <= 1) { o.t = d.b; play(d.b ? 'door' : 'close', { x: o.cx, y: o.y + 1, z: o.cz }); } }
  else if (d.t === 'note' && Number.isInteger(d.a) && d.a >= 48 && d.a <= 90) play('note', TH.PIANO, d.a);
  else if (d.t === 'say') { const m = words(d.a), now = performance.now(); q.talk = (q.talk || []).filter(t => now - t < 6000); if (!m || q.talk.length > 5) return; q.talk.push(now); line(q.name, m, q.color); bubble(q, m); play('pop', { x: q.x, y: q.y + 1.6, z: q.z }); }
  else if (d.t === 'yut') receive(d.a);
  else if (d.t === 'vo') V.heard(q, d);
  else if (d.t === 'au') V.audio(q, d);
  else if (d.t === 'rtc') V.signal(q, d);
  else if (d.t === 'book') changed();
  else if (d.t === 'time') X.setHour(d.a, true);
  else if (d.t === 'horn') play('horn', { x: q.x, y: q.y + 1, z: q.z });
  else if (d.t === 's' && d.to === me && !synced && d.d) { synced = true; const S = d.d; X.setHour(S.hr); for (const t of TH.things) if (!t.hit && (!t.open || t.sync)) setState(t.id, S.s?.[t.id] ?? (t.id.startsWith('light:') ? -1 : 0), true); for (const k in TH.extra) TH.extra[k].set(S[k]); if (Array.isArray(S.d)) X.doors.forEach((o, i) => { if (num(S.d[i]) && S.d[i] >= 0 && S.d[i] <= 1) o.t = S.d[i]; }); if (near(S.c) && S.c.length === 4 && !driving()) X.setCar(...S.c); if (near(S.b) && S.b.length === 3 && !X.P.bike) X.setBike(...S.b); }
}

function setState(id, v, quiet) { const t = TH.byId[id]; if (!t || t.hit || t.open && !t.sync || !Number.isInteger(v) || v < (id.startsWith('light:') ? -1 : 0) || v >= (t.n || 2)) return; if (t.s !== v) TH.apply(id, v, quiet); }
const full = () => ({ hr: X.clock(), ...TH.snapshot(), ...Object.fromEntries(Object.entries(TH.extra).map(([k, e]) => [k, e.get()])), d: X.doors.map(o => r3(o.t)), c: [X.car.x, X.car.y, X.car.z, X.car.yaw].map(r3), b: (b => [b.x, b.z, b.yaw].map(r3))(X.bike()) });

// ── 보내기: 무료 한도(1초 100건)를 넘지 않게 사람이 많을수록 뜸하게 ──
function pump() {
  LB.want(on ? host() : !$('netbox').hidden); if (!on) return; const now = performance.now(); if (now - beat > 25000) { beat = now; if (ws?.readyState === 1) ws.send(JSON.stringify({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(++ref) })); }
  for (const [id, q] of peers) if (now - q.seen > 14000) gone(id); if (!ready || !peers.size) return;
  const n = peers.size + 1, gap = 1000 / Math.max(1.2, Math.min(6, (V.relaying() ? 36 : 60) / (n * n) * (driving() ? 2 : 1))); if (now - last < gap) return; const P = X.P, C = X.car, p = [P.x, P.y, P.z, P.sit ? P.sit.yaw : P.yaw, P.car ? P.seat ? 4 + P.seat : 2 : P.bike ? 1 : P.sit ? P.sit.floor ? 4 : 3 : 0, driving() ? C.v : P.sp || 0, driving() ? C.st : 0, C.yaw].map(r3), s = P.car && P.seat ? 'seat' + P.seat : p.slice(0, P.car ? 8 : 5).join(); if (s === lastS && now - last < 4000) return; last = now; lastS = s; send({ t: 'p', p });
}
export function stepNet(dt) { // 화면마다: 남의 자리를 부드럽게 따라간다
  const k = 1 - Math.exp(-dt * 7), arc = (a, b) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
  let order = 0; const inCar = X.P.car && !X.P.third; for (const q of peers.values()) {
    const T = q.T; if (!T) continue; if (q.mode === 2 && T.v && (T.t = (T.t || 0) + dt) < 1) { T.cy += T.v * Math.tan(T.st) / 2.66 * dt; T.x -= Math.sin(T.cy) * T.v * dt; T.z -= Math.cos(T.cy) * T.v * dt; } /* 다음 소식까지 차가 가던 대로 */ if (q.seat) { const C = X.car; Object.assign(q, { x: C.x, y: C.y, z: C.z }); Object.assign(T, { x: C.x, y: C.y, z: C.z }); } const ox = q.x, oz = q.z; q.x += (T.x - q.x) * k; q.y += (T.y - q.y) * k; q.z += (T.z - q.z) * k; q.yaw = arc(q.yaw, q.mode === 2 ? T.cy : T.yaw); const sp = dt ? Math.hypot(q.x - ox, q.z - oz) / dt : 0; q.sp += (sp - q.sp) * Math.min(1, dt * 6); q.walk += q.sp * dt * 3; const m = q.mode;
    if (q.seat == null) { X.unseat(q.b); q.b.position.set(q.x, q.y + (m === 1 ? .12 : m > 2 ? -.7 : 0), q.z); q.b.rotation.y = q.yaw; } const s = Math.min(1, q.sp / 3) * .65; if (!LK.pose(q.b, q.seat != null ? 5 : m > 2 ? m : 0, q.seat === 0 ? [0, 0] : m === 3 && Math.hypot(T.x - TH.STOOL.x, T.z - TH.STOOL.z) < .2 ? [0, 0] : null)) q.limb.forEach((l, i) => { const a = i >> 1, arm = i & 1; l.rotation.x = arm ? m === 1 ? 1.15 : -Math.sin(q.walk + a * Math.PI) * s * .8 : m === 1 ? .75 + Math.sin(q.walk * .8 + a * Math.PI) * .35 : Math.sin(q.walk + a * Math.PI) * s; });
    const d = Math.hypot(q.x - X.cam.position.x, q.y - X.cam.position.y, q.z - X.cam.position.z), e = clamp(d / 7, .7, 5); q.b.visible = q.seat != null || Math.hypot(q.x - X.cam.position.x, q.z - X.cam.position.z) > .42; /* 같은 자리에 겹쳐 서면 얼굴 속이 보이지 않게 */ q.s.position.set(q.x, q.y + (q.seat != null ? 1.75 + .3 * e * order++ : m === 1 ? 2.05 : m > 2 ? 1.2 : 1.9) + e * .1, q.z); q.s.scale.set(1.1 * e, .275 * e, 1); q.s.visible = d < 260 && !(inCar && q.seat != null);
    if (q.bub) { if (performance.now() > q.bubT) hush(q); else { const w = 1.7 * Math.min(e, 2.4); q.bub.position.copy(q.s.position); q.bub.position.y += .15 * e; q.bub.scale.set(w, w / 2, 1); q.bub.visible = d < 60 && !(inCar && q.seat != null); } }
    if (m === 2) X.setCar(q.x, q.y, q.z, q.yaw, T.st, T.v); if (m === 1) X.setBike(q.x, q.z, q.yaw + Math.PI / 2, q.y);
  }
}
export function initNet(ctx) {
  X = ctx; TH.setHook((t, a, b) => { if (t === 'hit' || t === 'horn') send({ t, a }); else send({ t, a, b }); }); setInterval(pump, 80); addEventListener('pagehide', () => { if (!on) return; if (host() && !peers.size) LB.bye(R.r, R.n); send({ t: 'x' }); }); LB.initLobby({ me, url: `${URL_}?apikey=${KEY}&vsn=1.0.0`, change: rooms, room: () => on && host() ? { ...R, c: peers.size + 1 } : null }); document.addEventListener('visibilitychange', () => { if (!document.hidden && on && !ready) { tries = 0; clearTimeout(retryT); connect(); } });
  V.initVoice({ me, peers, send, toast, ready: () => ready, change: () => { if (on) status(ready ? okMsg() : $('netmsg').textContent, !ready); else voiceUi(); }, mark: q => q.s.material.color.setHex(q.talking ? 0xffd23c : 0xffffff) }); $('voice').addEventListener('click', () => V.toggle()); $('voff').addEventListener('click', V.stop); addEventListener('pagehide', V.stop);
  $('chatform').addEventListener('submit', e => { e.preventDefault(); const m = words($('chatin').value); $('chatin').value = ''; if (m && ready) { send({ t: 'say', a: m }); line(nick, m, 0xe9e3d5); } if (!m || !matchMedia('(pointer: coarse)').matches) chat(false); });
  try { $('nick').value = localStorage.getItem('gibukNick') || ''; } catch { }
$('netform').addEventListener('submit', e => { e.preventDefault(); if (document.activeElement === $('nick')) return $('nick').blur(); enter(); }); $('netout').addEventListener('click', leave); status('');
}
