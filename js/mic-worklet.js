// 마이크 소리를 16kHz 로 줄여 0.3초씩 묶어 내보낸다 (voice.js 의 이어 주기에서 쓴다)
registerProcessor('mic16', class extends AudioWorkletProcessor {
  constructor() { super(); this.b = new Float32Array(4800); this.n = 0; this.t = 0; this.s = 0; this.c = 0; }
  process(I) {
    const d = I[0]?.[0]; if (!d) return true; const k = 16000 / sampleRate;
    for (let i = 0; i < d.length; i++) { this.s += d[i]; this.c++; this.t += k; while (this.t >= 1) { this.t -= 1; if (this.c) this.v = this.s / this.c; this.s = this.c = 0; this.b[this.n++] = this.v; if (this.n === 4800) { this.port.postMessage(this.b.slice()); this.n = 0; } } }
    return true;
  }
});
