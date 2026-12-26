// 작은 지도를 누르면 열리는 큰 지도. 북쪽이 위. 끌어서 옮기고, 두 손가락·휠·단추로 확대한다
const NX = -.7771, NZ = -.6293, EX = .6293, EZ = -.7771, R = 2400, CELL = 8, $ = id => document.getElementById(id);
const en = (x, z) => [x * EX + z * EZ, x * NX + z * NZ]; // 집틀 → 동쪽·북쪽 거리(m)
export let mapOpen = false;
export function initBigMap({ P, peers, roads, water, lots, wood, home, labels }) {
  const box = $('big'), cv = $('bigc'), c = cv.getContext('2d'), lines = L => L.map(([k, n, p]) => { const o = []; for (let i = 0; i < p.length; i += 2) o.push(en(p[i], p[i + 1])); return [k, n, o]; });
  let rd, wt, lt, hm, lb, forest, W = 0, H = 0, D = 1, k = 1, cx = 0, cy = 0, queued = false; const touch = new Map();
  function prepare() { // 처음 열 때 한 번만
    rd = lines(roads); wt = lines(water); lt = lots.map(q => q.map(p => en(...p))); hm = home.map(p => en(...p)); lb = labels.map(([n, x, z]) => [n, ...en(x, z)]);
    const n = 2 * R / CELL, f = forest = document.createElement('canvas'); f.width = f.height = n; const g = f.getContext('2d'), d = g.createImageData(n, n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const e = (i + .5) * CELL - R, m = R - (j + .5) * CELL; if (wood(e * EX + m * NX, e * EZ + m * NZ)) d.data.set([176, 192, 150, 255], (j * n + i) * 4); } g.putImageData(d, 0, 0);
  }
  const X = e => (e - cx) * k + W / 2, Y = n => (cy - n) * k + H / 2;
  const path = (p, close) => { c.beginPath(); p.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](X(q[0]), Y(q[1]))); if (close) c.closePath(); };
  function draw() {
    queued = false; if (!mapOpen) return; c.setTransform(D, 0, 0, D, 0, 0); c.fillStyle = '#ece6d6'; c.fillRect(0, 0, W, H); c.lineJoin = c.lineCap = 'round';
    c.drawImage(forest, X(-R), Y(R), 2 * R * k, 2 * R * k);
    c.fillStyle = c.strokeStyle = '#7fb0c4'; for (const [pond, , p] of wt) { path(p, pond); if (pond) c.fill(); else { c.lineWidth = Math.max(1.5, 6 * k); c.stroke(); } }
    const w = [8, 6, 4, 3]; for (const pass of [0, 1]) for (let q = 3; q >= 0; q--) for (const [t, , p] of rd) if (t === q) { path(p); c.lineWidth = Math.max([3, 2, 1.4, 1][q], w[q] * k) + (pass ? 0 : 1.4); c.strokeStyle = pass ? q ? '#fff' : '#e9a94b' : '#b9ae97'; c.stroke(); }
    c.fillStyle = '#a89c86'; c.beginPath(); for (const p of lt) { const x = X(p[0][0]), y = Y(p[0][1]); if (x < -80 || y < -80 || x > W + 80 || y > H + 80) continue; p.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](X(q[0]), Y(q[1]))); c.closePath(); } c.fill();
    c.fillStyle = '#a5522f'; path(hm, true); c.fill();
    c.textAlign = 'center'; c.textBaseline = 'middle'; const used = [];
    const tag = (t, x, y, bg, fg, force) => { c.font = '700 13px "Apple SD Gothic Neo","Noto Sans KR",sans-serif'; const a = c.measureText(t).width / 2 + 7, b = [x - a, y - 32, x + a, y - 10]; if (!force && used.some(u => b[0] < u[2] && b[2] > u[0] && b[1] < u[3] && b[3] > u[1])) return; used.push(b); c.fillStyle = bg; c.beginPath(); c.moveTo(x, y - 2); c.lineTo(x - 5, y - 11); c.lineTo(x + 5, y - 11); c.fill(); c.fillRect(b[0], b[1], 2 * a, 22); c.fillStyle = fg; c.fillText(t, x, b[1] + 11.5); };
    for (const [t, e, n] of lb) tag(t, X(e), Y(n), '#fffdf6', '#20292b', t === '우리 집');
    for (const q of peers.values()) if (q.T) { const [e, n] = en(q.x, q.z), x = X(e), y = Y(n); c.fillStyle = '#' + q.color.toString(16).padStart(6, '0'); c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill(); c.stroke(); c.font = '700 13px sans-serif'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeText(q.name, x, y - 12); c.fillStyle = '#20292b'; c.fillText(q.name, x, y - 12); }
    const [e, n] = en(P.x, P.z), fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); c.save(); c.translate(X(e), Y(n)); c.rotate(Math.atan2(fx * EX + fz * EZ, fx * NX + fz * NZ)); c.fillStyle = '#1d4f8f'; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -12); c.lineTo(8, 9); c.lineTo(0, 4); c.lineTo(-8, 9); c.closePath(); c.fill(); c.stroke(); c.restore();
  }
  const paint = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
  const fit = () => { W = innerWidth; H = innerHeight; D = Math.min(2, devicePixelRatio || 1); cv.width = W * D; cv.height = H * D; draw(); };
  const lim = v => Math.max(-R, Math.min(R, v)), zoom = (f, x = W / 2, y = H / 2) => { const o = k; k = Math.max(.12, Math.min(6, k * f)); cx = lim(cx + (x - W / 2) * (1 / o - 1 / k)); cy = lim(cy - (y - H / 2) * (1 / o - 1 / k)); paint(); };
  const here = () => { [cx, cy] = en(P.x, P.z); paint(); };
  const open = () => { if (mapOpen) return; if (!rd) prepare(); mapOpen = true; box.hidden = false; document.exitPointerLock?.(); touch.clear(); k = 1; [cx, cy] = en(P.x, P.z); fit(); $('bigx').focus({ preventScroll: true }); };
  const close = () => { mapOpen = false; box.hidden = true; document.activeElement?.blur(); };
  cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch { } touch.set(e.pointerId, [e.clientX, e.clientY]); });
  cv.addEventListener('pointermove', e => { const a = touch.get(e.pointerId); if (!a) return; const x = e.clientX, y = e.clientY, o = [...touch].find(([i]) => i !== e.pointerId)?.[1];
    if (o) { const d0 = Math.hypot(a[0] - o[0], a[1] - o[1]), d1 = Math.hypot(x - o[0], y - o[1]); cx = lim(cx - (x - a[0]) / 2 / k); cy = lim(cy + (y - a[1]) / 2 / k); if (d0 > 10 && d1 > 10) zoom(d1 / d0, (x + o[0]) / 2, (y + o[1]) / 2); } else { cx = lim(cx - (x - a[0]) / k); cy = lim(cy + (y - a[1]) / k); }
    touch.set(e.pointerId, [x, y]); paint(); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(n, e => touch.delete(e.pointerId));
  cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * .0015), e.clientX, e.clientY); }, { passive: false });
  $('bigx').onclick = close; $('bigin').onclick = () => zoom(1.6); $('bigout').onclick = () => zoom(1 / 1.6); $('bigme').onclick = here; addEventListener('resize', () => mapOpen && fit());
  return { open, close, toggle: () => mapOpen ? close() : open(), get state() { return { k, cx, cy }; } };
}
