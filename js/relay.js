// 직접 연결이 막힌 사람에게 모임 방송으로 소리를 보낸다. 16kHz, 4비트 ADPCM, 0.3초 묶음. 말할 때만 보내고 어디에도 남지 않는다
import { ctx, wake } from './sound.js';
const LEN = 4800, B64 = LEN / 2 / 3 * 4, IX = [-1, -1, -1, -1, 2, 4, 6, 8], ST = Array.from({ length: 89 }, (_, i) => Math.min(32767, Math.round(7 * 1.1 ** i))), clip = (v, a, b) => v < a ? a : v > b ? b : v;
const next = (c, S) => { const s = ST[S.i]; let d = s >> 3; if (c & 4) d += s; if (c & 2) d += s >> 1; if (c & 1) d += s >> 2; S.p = clip(S.p + (c & 8 ? -d : d), -32768, 32767); S.i = clip(S.i + IX[c & 7], 0, 88); };
export function encode(f, S) { const p = S.p, i = S.i, o = new Uint8Array(f.length / 2); for (let k = 0; k < f.length; k++) { let d = clip(Math.round(f[k] * 32767), -32768, 32767) - S.p, s = ST[S.i], c = 0; if (d < 0) { c = 8; d = -d; } if (d >= s) { c |= 4; d -= s; } if (d >= s >> 1) { c |= 2; d -= s >> 1; } if (d >= s >> 2) c |= 1; next(c, S); o[k >> 1] |= k & 1 ? c << 4 : c; } let t = ''; for (const b of o) t += String.fromCharCode(b); return { p, i, d: btoa(t) }; }
export function decode(m) { const t = atob(m.d), S = { p: m.p, i: m.i }, f = new Float32Array(t.length * 2); for (let k = 0; k < f.length; k++) { const b = t.charCodeAt(k >> 1); next(k & 1 ? b >> 4 : b & 15, S); f[k] = S.p / 32768; } return f; }
export const level = f => { let s = 0; for (const v of f) s += v * v; return Math.sqrt(s / f.length); };

// 보내기
let cap = null, gen = 0;
export async function capture(stream, send) { // send({p,i,d}). 이미 같은 마이크를 듣고 있으면 그대로 둔다
  if (cap?.stream === stream) return; stop(); const my = ++gen; cap = { stream }; wake();
  try {
    const A = ctx(); if (!A.__mic16) A.__mic16 = A.audioWorklet.addModule(new URL('./mic-worklet.js', import.meta.url)).catch(e => { A.__mic16 = null; throw e; }); await A.__mic16; if (my !== gen) return;
    const src = A.createMediaStreamSource(stream), n = new AudioWorkletNode(A, 'mic16'), z = A.createGain(), S = { p: 0, i: 0 }; z.gain.value = 0; src.connect(n).connect(z).connect(A.destination); Object.assign(cap, { src, n, z }); let hot = 0, prev = null;
    n.port.onmessage = e => { if (my !== gen) return; const f = e.data; if (level(f) > .006) { if (!hot && prev) send(encode(prev, S)); hot = 4; } if (hot) { hot--; send(encode(f, S)); prev = null; } else prev = f; }; // 말머리가 잘리지 않게 바로 앞 묶음도 보낸다
  } catch (e) { if (my === gen) cap = null; console.warn('이어 보내기를 켜지 못함', e); }
}
export function stop() { gen++; if (!cap) return; cap.n && (cap.n.port.onmessage = null); cap.src?.disconnect(); cap.n?.disconnect(); cap.z?.disconnect(); cap = null; }
export const sending = () => !!cap;

// 받기
export const valid = m => typeof m.d === 'string' && m.d.length === B64 && /^[A-Za-z0-9+/]+$/.test(m.d) && Number.isInteger(m.p) && Math.abs(m.p) <= 32768 && Number.isInteger(m.i) && m.i >= 0 && m.i < 89;
export function speak(q, m) { // 사람마다 이어 붙여 튼다
  const A = ctx(); if (!A || A.state !== 'running') return false; const f = decode(m), b = A.createBuffer(1, f.length, 16000), s = A.createBufferSource(), now = A.currentTime; for (const k of [0, 1]) { const e = k ? f.length - 1 : 0, d = k ? -1 : 1; for (let j = 0; j < 24; j++) f[e + d * j] *= j / 24; }
  if (!(q.at > now + .02)) q.at = now + .22; if (q.at > now + 1.5) return true; /* 밀리면 건너뛴다 */ b.copyToChannel(f, 0); s.buffer = b; s.connect(A.destination); s.start(q.at); q.at += b.duration; q.got = (q.got || 0) + 1; return level(f) > .01;
}
