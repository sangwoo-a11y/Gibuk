// 음성 대화: 소리는 사람끼리 바로 오간다 (WebRTC). 연결 신호는 모임 방송으로 주고받는다.
// 인터넷이 직접 연결을 막으면 모임 방송으로 소리를 이어 준다 (relay.js). 음성을 켠 사람끼리만 이어지고, 녹음하거나 남기지 않는다
import * as RL from './relay.js';
import { wake } from './sound.js';
const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }], TRY = 3;
let C, sid = '', stream = null, mute = false, busy = false, told = 0, run = 0; const L = new Map(); // 상대 id → 연결
const okS = s => typeof s === 'string' && /^[0-9a-f]{8}$/.test(s), hex = () => crypto.getRandomValues(new Uint32Array(1))[0].toString(16).padStart(8, '0');
export const state = () => !sid ? 'off' : !stream ? 'hear' : mute ? 'mute' : 'on';
export const links = () => [...L].map(([id, l]) => [id, l.pc?.connectionState || 'dead']);
const direct = id => L.get(id)?.pc?.connectionState === 'connected';
let need = ''; const lacking = () => [...C.peers.values()].filter(q => q.vo && !direct(q.id) && performance.now() - q.voT > 3500).map(q => q.id).sort(); // 직접 닿지 않아 이어 달라고 할 사람
export const tell = w => { if (!sid) return; told = performance.now(); const r = lacking(); need = r.join(); C.send({ t: 'vo', a: sid, m: state() === 'on' ? 0 : 1, w: w ? 1 : 0, r }); };
function feed() { // 내 소리를 이어 받아야 할 사람이 있으면 보낸다
  const on = sid && stream && !mute && [...C.peers.values()].some(q => q.vo && q.wants); if (on) RL.capture(stream, m => C.send({ t: 'au', s: sid, ...m })); else RL.stop();
}
export const relaying = () => RL.sending() || [...(C?.peers.values() || [])].some(q => performance.now() - (q.auT || -1e9) < 2000);
export function audio(q, d) { if (!sid || !q.vo || d.s !== q.vo || direct(q.id) || !RL.valid(d)) return; q.auT = performance.now(); if (RL.speak(q, d)) { q.loud = 3; if (!q.talking) { q.talking = true; C.mark(q); } } }
const stuck = new Set(); const kick = () => { if (sid) wake(); for (const a of stuck) a.play().then(() => stuck.delete(a), () => {}); }; // 브라우저가 소리를 막았으면 다음 손짓에 다시 튼다
export function drop(id) { const l = L.get(id); if (!l) return; L.delete(id); clearTimeout(l.timer); if (l.pc) { l.pc.onconnectionstatechange = l.pc.ontrack = null; l.pc.close(); } if (l.el) { stuck.delete(l.el); l.el.pause(); l.el.srcObject = null; } const q = C.peers.get(id); if (q?.talking) { q.talking = false; C.mark(q); } }
function make(q, n) {
  drop(q.id); const pc = new RTCPeerConnection({ iceServers: ICE }), l = { pc, n, el: null, timer: 0 }; L.set(q.id, l);
  pc.ontrack = e => { const a = l.el ||= new Audio(); a.autoplay = true; a.srcObject = new MediaStream([e.track]); a.play().catch(() => { if (L.get(q.id) !== l) return; stuck.add(a); C.toast('화면을 한 번 누르면 소리가 나요'); }); };
  pc.onconnectionstatechange = () => { if (L.get(q.id) !== l) return; if (pc.connectionState === 'connected') { clearTimeout(l.timer); l.n = 0; } else if (pc.connectionState === 'failed') C.me < q.id ? again(q, l) : drop(q.id); };
  return l;
}
const again = (q, l) => { if (L.get(q.id) !== l) return; if (l.n + 1 < TRY) return offer(q, l.n + 1); drop(q.id); L.set(q.id, {}); }; // 직접은 포기하고 이어 주기로만 듣는다
const gathered = pc => new Promise(r => { if (pc.iceGatheringState === 'complete') return r(); const t = setTimeout(r, 2500); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); r(); } }); });
const track = () => stream?.getAudioTracks()[0] || null;
async function offer(q, n = 0) { // 번호가 작은 쪽이 먼저 건다
  const l = make(q, n), pc = l.pc, to = q.vo; l.timer = setTimeout(() => again(q, l), 14000);
  try { const v = pc.addTransceiver('audio', { direction: 'sendrecv' }); await v.sender.replaceTrack(track()); await pc.setLocalDescription(await pc.createOffer()); await gathered(pc); if (L.get(q.id) === l) C.send({ t: 'rtc', to: q.id, s: sid, o: to, k: 'offer', n, d: pc.localDescription.sdp }); } catch (e) { console.warn('음성 연결을 걸지 못함', e); }
}
export async function signal(q, d) {
  if (!globalThis.RTCPeerConnection || d.to !== C.me || !sid || d.o !== sid || !okS(d.s) || typeof d.d !== 'string' || d.d.length > 20000 || !Number.isInteger(d.n) || d.n < 0 || d.n > TRY) return;
  try {
    if (d.k === 'offer' && q.id < C.me) { q.vo = d.s; const l = make(q, d.n), pc = l.pc; await pc.setRemoteDescription({ type: 'offer', sdp: d.d }); const v = pc.getTransceivers()[0]; if (!v) return; v.direction = 'sendrecv'; await v.sender.replaceTrack(track()); await pc.setLocalDescription(await pc.createAnswer()); await gathered(pc); if (L.get(q.id) === l) C.send({ t: 'rtc', to: q.id, s: sid, o: d.s, k: 'answer', n: d.n, d: pc.localDescription.sdp }); }
    else if (d.k === 'answer') { const l = L.get(q.id); if (l?.pc && l.n === d.n && d.s === q.vo && l.pc.signalingState === 'have-local-offer') await l.pc.setRemoteDescription({ type: 'answer', sdp: d.d }); }
  } catch (e) { console.warn('음성 연결 신호를 읽지 못함', e); }
}
export function heard(q, d) { // 상대가 음성을 켜거나 껐다
  const s = okS(d.a) ? d.a : ''; if (s !== (q.vo || '')) { drop(q.id); const first = s && !q.vo; q.vo = s; q.voT = performance.now(); if (first && !sid) C.toast(`${q.name} 음성을 켰어요. 음성을 누르면 들려요`); } q.vm = !!d.m; q.wants = !!s && Array.isArray(d.r) && d.r.length < 13 && d.r.includes(C.me); C.change();
  if (!sid) return; feed(); if (d.w) tell(); if (q.vo && C.me < q.id && !L.has(q.id) && globalThis.RTCPeerConnection) offer(q);
}
const INAPP = /KAKAOTALK|NAVER\(|Line\/|Instagram|FBA[NV]|; wv\)/i.test(navigator.userAgent); let why = '';
const mic = async () => { try { const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); s.getAudioTracks()[0].onended = () => { if (stream === s) { stream = null; C.change(); feed(); tell(); } }; why = ''; return s; } catch (e) { why = INAPP ? '카카오톡 같은 앱 안에서는 마이크가 안 될 수 있어요. 크롬이나 사파리로 열어 주세요' : e?.name === 'NotFoundError' ? '마이크를 찾지 못했어요' : e?.name === 'NotReadableError' ? '다른 앱이 마이크를 쓰고 있어요' : '마이크가 막혀 있어요. 주소창 옆 설정에서 마이크를 허용해 주세요'; return null; } };
const hush = s => s?.getTracks().forEach(t => t.stop());
export async function toggle() { // 꺼짐 → 켬 ↔ 마이크만 끔
  if (busy) return; wake();
  if (sid && stream) { mute = !mute; track().enabled = !mute; C.change(); feed(); return tell(); }
  busy = true; const my = ++run, had = !!sid, s = await mic(); busy = false; if (my !== run || !C.ready()) return hush(s); stream = s; mute = false;
  if (!s) C.toast(why + (had ? '' : ' (지금은 듣기만 돼요)')); else if (had) for (const l of L.values()) l.pc?.getTransceivers()[0]?.sender.replaceTrack(track()).catch(() => {});
  if (!had) { sid = hex(); for (const q of C.peers.values()) q.voT = performance.now(); } C.change(); feed(); tell(!had);
}
export function stop() { run++; if (!sid) return; sid = ''; C.send({ t: 'vo', a: '', m: 1 }); for (const id of [...L.keys()]) drop(id); RL.stop(); hush(stream); stream = null; mute = false; C.change(); }
export function initVoice(ctx) {
  C = ctx; for (const t of ['pointerdown', 'touchend', 'keydown']) addEventListener(t, kick, true); setInterval(() => { if (!sid) return; if (performance.now() - told > 8000 || performance.now() - told > 800 && need !== lacking().join()) tell(); feed(); for (const q of C.peers.values()) { const l = L.get(q.id); const v = l?.pc?.getReceivers()[0]?.getSynchronizationSources?.()[0]?.audioLevel || 0, on = v > .015 && !q.vm; q.loud = on ? 3 : Math.max(0, (q.loud || 0) - 1); if (!!q.loud !== !!q.talking) { q.talking = !!q.loud; C.mark(q); } } }, 200);
}
