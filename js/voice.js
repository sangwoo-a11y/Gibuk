// 음성 대화: 소리는 서버를 거치지 않고 사람끼리 바로 오간다 (WebRTC). 연결 신호만 모임 방송으로 주고받는다.
// 음성을 켠 사람끼리만 이어지고, 녹음하거나 남기지 않는다
const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }], TRY = 3;
let C, sid = '', stream = null, mute = false, busy = false, told = 0, run = 0; const L = new Map(); // 상대 id → 연결
const okS = s => typeof s === 'string' && /^[0-9a-f]{8}$/.test(s), hex = () => crypto.getRandomValues(new Uint32Array(1))[0].toString(16).padStart(8, '0');
export const state = () => !sid ? 'off' : !stream ? 'hear' : mute ? 'mute' : 'on';
export const links = () => [...L].map(([id, l]) => [id, l.pc?.connectionState || 'dead']);
export const tell = w => { if (!sid) return; told = performance.now(); C.send({ t: 'vo', a: sid, m: state() === 'on' ? 0 : 1, w: w ? 1 : 0 }); };
export function drop(id) { const l = L.get(id); if (!l) return; L.delete(id); clearTimeout(l.timer); if (l.pc) { l.pc.onconnectionstatechange = l.pc.ontrack = null; l.pc.close(); } if (l.el) { l.el.pause(); l.el.srcObject = null; } const q = C.peers.get(id); if (q?.talking) { q.talking = false; C.mark(q); } }
function make(q, n) {
  drop(q.id); const pc = new RTCPeerConnection({ iceServers: ICE }), l = { pc, n, el: null, timer: 0 }; L.set(q.id, l);
  pc.ontrack = e => { const a = l.el ||= new Audio(); a.autoplay = true; a.srcObject = new MediaStream([e.track]); a.play().catch(() => {}); };
  pc.onconnectionstatechange = () => { if (L.get(q.id) !== l) return; if (pc.connectionState === 'connected') { clearTimeout(l.timer); l.n = 0; } else if (pc.connectionState === 'failed') C.me < q.id ? again(q, l) : drop(q.id); };
  return l;
}
const again = (q, l) => { if (L.get(q.id) !== l) return; if (l.n + 1 < TRY) return offer(q, l.n + 1); drop(q.id); L.set(q.id, {}); C.toast(`${q.name}: 음성이 이어지지 않아요. 다른 인터넷으로 해 보세요`); };
const gathered = pc => new Promise(r => { if (pc.iceGatheringState === 'complete') return r(); const t = setTimeout(r, 2500); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); r(); } }); });
const track = () => stream?.getAudioTracks()[0] || null;
async function offer(q, n = 0) { // 번호가 작은 쪽이 먼저 건다
  const l = make(q, n), pc = l.pc, to = q.vo; l.timer = setTimeout(() => again(q, l), 14000);
  try { const v = pc.addTransceiver('audio', { direction: 'sendrecv' }); await v.sender.replaceTrack(track()); await pc.setLocalDescription(await pc.createOffer()); await gathered(pc); if (L.get(q.id) === l) C.send({ t: 'rtc', to: q.id, s: sid, o: to, k: 'offer', n, d: pc.localDescription.sdp }); } catch (e) { console.warn('음성 연결을 걸지 못함', e); }
}
export async function signal(q, d) {
  if (d.to !== C.me || !sid || d.o !== sid || !okS(d.s) || typeof d.d !== 'string' || d.d.length > 20000 || !Number.isInteger(d.n) || d.n < 0 || d.n > TRY) return;
  try {
    if (d.k === 'offer' && q.id < C.me) { q.vo = d.s; const l = make(q, d.n), pc = l.pc; await pc.setRemoteDescription({ type: 'offer', sdp: d.d }); const v = pc.getTransceivers()[0]; if (!v) return; v.direction = 'sendrecv'; await v.sender.replaceTrack(track()); await pc.setLocalDescription(await pc.createAnswer()); await gathered(pc); if (L.get(q.id) === l) C.send({ t: 'rtc', to: q.id, s: sid, o: d.s, k: 'answer', n: d.n, d: pc.localDescription.sdp }); }
    else if (d.k === 'answer') { const l = L.get(q.id); if (l?.pc && l.n === d.n && d.s === q.vo && l.pc.signalingState === 'have-local-offer') await l.pc.setRemoteDescription({ type: 'answer', sdp: d.d }); }
  } catch (e) { console.warn('음성 연결 신호를 읽지 못함', e); }
}
export function heard(q, d) { // 상대가 음성을 켜거나 껐다
  const s = okS(d.a) ? d.a : ''; if (s !== (q.vo || '')) { drop(q.id); const first = s && !q.vo; q.vo = s; if (first && !sid) C.toast(`${q.name} 음성을 켰어요. 음성을 누르면 들려요`); } q.vm = !!d.m; C.change();
  if (!sid) return; if (d.w) tell(); if (q.vo && C.me < q.id && !L.has(q.id)) offer(q);
}
const mic = async () => { try { const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); s.getAudioTracks()[0].onended = () => { if (stream === s) { stream = null; C.change(); tell(); } }; return s; } catch { return null; } };
const hush = s => s?.getTracks().forEach(t => t.stop());
export async function toggle() { // 꺼짐 → 켬 ↔ 마이크만 끔
  if (busy) return; if (!globalThis.RTCPeerConnection) return C.toast('이 브라우저에서는 음성을 쓸 수 없어요');
  if (sid && stream) { mute = !mute; track().enabled = !mute; C.change(); return tell(); }
  busy = true; const my = ++run, had = !!sid, s = await mic(); busy = false; if (my !== run || !C.ready()) return hush(s); stream = s; mute = false;
  if (!s) C.toast(had ? '마이크를 쓸 수 없어요. 브라우저에서 마이크를 허용해 주세요' : '마이크를 쓸 수 없어 듣기만 해요'); else if (had) for (const l of L.values()) l.pc?.getTransceivers()[0]?.sender.replaceTrack(track()).catch(() => {});
  if (!had) sid = hex(); C.change(); tell(!had);
}
export function stop() { run++; if (!sid) return; sid = ''; C.send({ t: 'vo', a: '', m: 1 }); for (const id of [...L.keys()]) drop(id); hush(stream); stream = null; mute = false; C.change(); }
export function initVoice(ctx) {
  C = ctx; setInterval(() => { if (!sid) return; if (performance.now() - told > 8000) tell(); for (const [id, l] of L) { const q = C.peers.get(id); if (!q || !l.pc) continue; const v = l.pc.getReceivers()[0]?.getSynchronizationSources?.()[0]?.audioLevel || 0, on = v > .015 && !q.vm; q.loud = on ? 3 : Math.max(0, (q.loud || 0) - 1); if (!!q.loud !== !!q.talking) { q.talking = !!q.loud; C.mark(q); } } }, 200);
}
