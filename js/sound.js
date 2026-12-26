// 소리: 파일 없이 그 자리에서 만들어 낸다. 첫 손짓 뒤에만 켜진다 (브라우저 규칙)
let A = null, out, noiseB; const ear = { x: 0, y: 0, z: 0 };
export function wake() { try { if (!A) { A = new (window.AudioContext || window.webkitAudioContext)(); const c = A.createDynamicsCompressor(); out = A.createGain(); out.gain.value = .7; out.connect(c).connect(A.destination); noiseB = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); const d = noiseB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (A.state === 'suspended') A.resume(); } catch { } }
export function listen(p) { ear.x = p.x; ear.y = p.y; ear.z = p.z; }
const far = p => p ? 1 / (1 + ((p.x - ear.x) ** 2 + (p.y - ear.y) ** 2 + (p.z - ear.z) ** 2) / 6) : 1;
function tone(f, t, len, vol, type = 'sine', f2 = f) { const o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0004, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .02); }
function hiss(t, len, vol, f, q = 1, f2 = f, type = 'bandpass') { const s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(); s.buffer = noiseB; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f2, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0004, t + len); s.connect(b).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + len + .02); }
export function play(name, p, a = 0) {
  if (!A || A.state !== 'running') return; const v = far(p), t = A.currentTime + .005; if (v < .004) return;
  if (name === 'note') { const f = 440 * 2 ** ((a - 69) / 12); [[1, .3, 1.9], [2, .13, 1.2], [3, .06, .8], [4.01, .03, .5]].forEach(([k, g, l]) => tone(f * k, t, l, g * v, k === 1 ? 'triangle' : 'sine')); hiss(t, .03, .05 * v, 1800); }
  else if (name === 'strum') [40, 47, 52, 56, 59, 64].forEach((n, i) => { const f = 440 * 2 ** ((n + a - 69) / 12); tone(f, t + i * .03, 1.6, .12 * v, 'triangle'); tone(f * 2, t + i * .03, .7, .05 * v, 'sawtooth'); });
  else if (name === 'chime') for (let i = 0; i < a; i++) for (const [k, g] of [[1, .22], [2.76, .09], [5.4, .04]]) tone(392 * k, t + i * 1.1, 1.8, g * v);
  else if (name === 'ring') for (const q of [0, .9]) for (let i = 0; i < 12; i++) tone(i % 2 ? 1150 : 930, t + q + i * .045, .06, .12 * v, 'square');
  else if (name === 'ding') for (const q of [0, .5, 1]) tone(2050, t + q, .35, .14 * v);
  else if (name === 'horn') { for (const f of [392, 494]) tone(f, t, .5, .2 * v, 'sawtooth', f * .995); }
  else if (name === 'flush') { hiss(t, 3.6, .5 * v, 900, .7, 260); hiss(t + 2.2, 3, .1 * v, 2600, 1); }
  else if (name === 'door') { hiss(t, .22, .16 * v, 420, 1.4, 180); tone(95, t + .02, .12, .16 * v); }
  else if (name === 'close') { tone(80, t, .16, .32 * v, 'sine', 50); hiss(t, .07, .22 * v, 700, 1); }
  else if (name === 'click') { hiss(t, .025, .35 * v, 2600, 2); }
  else if (name === 'hit') { tone(150, t, .09, Math.min(.35, a * .07) * v, 'sine', 70); hiss(t, .05, Math.min(.2, a * .04) * v, 900); }
  else if (name === 'light') { hiss(t, .1, .13 * v, 3200, 1); hiss(t + .15, .9, .1 * v, 300, .7, 700); }
  else if (name === 'sear') hiss(t, .9, .3 * v, 5200, .6, 3600);
  else if (name === 'eat') for (let i = 0; i < 4; i++) hiss(t + i * .2, .08, .22 * v, 900 + i * 90, 1.6, 500);
  else if (name === 'toss') hiss(t, .3, .1 * v, 700, .8, 1500);
  else if (name === 'clack') for (let i = 0; i < 5; i++) { const q = t + i * .045 + Math.random() * .02; tone(760 + Math.random() * 500, q, .06, .16 * v, 'triangle'); hiss(q, .03, .16 * v, 1900, 2); }
  else if (name === 'step') { tone(420, t, .07, .2 * v, 'triangle', 300); }
  else if (name === 'win') [60, 64, 67, 72].forEach((n, i) => tone(440 * 2 ** ((n - 69) / 12), t + i * .14, .6, .2 * v, 'triangle'));
  else if (name === 'knock') { if (a === 'soft') hiss(t, .1, .3 * v, 320, .7, 160); else if (a === 'glass') { tone(1900, t, .25, .12 * v); tone(3100, t, .14, .06 * v); } else if (a === 'metal') { tone(520, t, .3, .13 * v, 'triangle'); tone(1370, t, .2, .07 * v); hiss(t, .03, .16 * v, 2400); } else if (a === 'wood') for (const q of [0, .13]) { tone(230, t + q, .07, .28 * v, 'triangle', 150); hiss(t + q, .025, .16 * v, 1200); } else { tone(120, t, .06, .25 * v, 'sine', 80); hiss(t, .04, .16 * v, 800); } }
  else if (name === 'pop') tone(620, t, .09, .22 * v, 'sine', 880);
  else if (name === 'take') hiss(t, .09, .1 * v, 1500, .8, 800);
}
// 계속 나는 소리. set(크기) 로 켜고 끈다
const HUM = { water: ['bandpass', 1900, .6, .5], fan: ['lowpass', 420, .7, .5], air: ['lowpass', 900, .5, .22], wash: ['lowpass', 210, 3, 1.3], gas: ['bandpass', 520, .8, .28], micro: ['bandpass', 120, 6, 2.4], fire: ['lowpass', 340, .4, .085], sizzle: ['highpass', 4200, .4, .03] };
export function hum(kind, p) { let g, s; return on => { const v = on ? far(p) : 0; if (v < .01) { if (s) { s.stop(); s.disconnect(); g.disconnect(); s = g = null; } return; } if (!A || A.state !== 'running') return; const [type, f, q, k] = HUM[kind]; if (!s) { s = A.createBufferSource(); s.buffer = noiseB; s.loop = true; const b = A.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; g = A.createGain(); g.gain.value = 0; s.connect(b).connect(g).connect(out); s.start(0, Math.random()); } g.gain.setTargetAtTime(v * k * (kind === 'wash' ? .75 + .35 * Math.sin(performance.now() / 260) : kind === 'fire' ? .7 + .5 * Math.random() ** 3 : 1), A.currentTime, kind === 'fire' ? .25 : .12); }; }
