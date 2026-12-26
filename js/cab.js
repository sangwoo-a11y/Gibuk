// 자동차 1인칭: 운전석에서 보이는 실내. 차 좌표계 그대로 (앞 -x, 위 y, 왼쪽 +z), 운전자는 왼쪽 앞자리
import { THREE, Builder } from './kit.js';
// 자리: 운전석, 조수석, 뒤 왼쪽, 뒤 오른쪽, 뒤 가운데. eye 는 1인칭 눈(뒷자리는 앞 의자 사이로 보이게 안쪽), at 은 앉은 몸(발밑 기준점)과 크기
export const SEATS = [[.36, 0], [-.36, 0], [.42, 1], [-.42, 1], [0, 1]].map(([z, r]) => ({ eye: r ? [.84, 1.23, z * .45] : [.14, 1.225, z], at: [r ? .95 : .3, r ? -.1 : -.15, z], s: r ? .76 : .83 }));
const PI = Math.PI;
export function buildCab(car) {
  const g = new THREE.Group(); car.add(g); const B = new Builder('cab'), D = 'cabDark', M = 'cabMid', L = 'cabLiner', beam = (k, a, b, w, t, s) => { // a→b 로 뻗은 납작한 기둥. 넓은 면이 옆(s)을 본다
    const p = new THREE.Vector3(...a), y = new THREE.Vector3(...b).sub(p), l = y.length(); y.divideScalar(l); const x = new THREE.Vector3().crossVectors(y, new THREE.Vector3(0, .3, s)).normalize(), z = new THREE.Vector3().crossVectors(x, y); B.geo(k, B.pad(0, 0, 0, 0, w, l + w * .6, t, 0, 0, 0, t * .45).applyMatrix4(new THREE.Matrix4().makeBasis(x, y, z).setPosition(p.addScaledVector(y, l / 2)))); }, both = f => { f(1); f(-1); };
  // 창밖으로 보이는 보닛·트렁크·앞유리 아래
  const S = (pts, half, k, bev = .05) => { const e = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth: half * 2, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 4 }); e.translate(0, 0, -half); B.geo(k, e); };
  S([[-2.22, .55], [-2.16, .72], [-1.92, .81], [-1.5, .875], [-1.12, .915], [-1.12, .55]], .78, 'carpaint', .05); S([[1.55, .55], [1.55, .95], [2.05, .93], [2.2, .78], [2.2, .55]], .8, 'carpaint');
  both(s => B.tube('cabLine', [-2.05, .822, s * .42], [-1.13, .969, s * .56], .006)); B.pad(D, -1.06, .945, 0, .16, .04, 1.5, 0, 0, .1, .015);
  for (const z of [.28, -.42]) B.tube('black', [-1.1, .975, z], [-1.045, 1.0, z - .02], .012).tube('black', [-1.045, 1.0, z - .02], [-1.03, 1.0, z + .42], .008);
  // 계기판 윗면, 앞면, 무릎 쪽
  B.pad(D, -.84, .9, 0, .46, .12, 1.5, 0, 0, -.03, .05).pad(M, -.66, .8, 0, .16, .15, 1.48, 0, 0, .14, .045).pad(D, -.72, .62, 0, .2, .28, 1.46, 0, 0, .35, .05).pad('chrome', -.572, .8, -.36, .008, .008, .62, 0, 0, 0, .003);
  // 가운데 화면, 송풍구, 공조 버튼
  B.pad('black', -.6, .925, -.02, .035, .16, .28, 0, 0, .12, .015).box('cabScreen', -.586, .862, -.142, -.578, .988, .102, false);
  for (const z of [-.02, .64, -.64]) { B.pad('black', -.578, z ? .815 : .8, z, .03, .055, z ? .13 : .25, 0, 0, .14, .012); for (let i = 0; i < 3; i++) B.box('grey', -.566, (z ? .797 : .782) + i * .016, z - (z ? .055 : .115), -.56, (z ? .8 : .785) + i * .016, z + (z ? .055 : .115), false); }
  B.pad('black', -.6, .715, -.02, .04, .07, .26, 0, 0, .3, .012); for (const z of [-.11, .07]) B.geo('chrome', new THREE.CylinderGeometry(.022, .024, .025, 24), -.575, .715, z, 0, 0, PI / 2 + .3); for (let i = 0; i < 3; i++) B.box('grey', -.58, .705, -.062 + i * .03, -.574, .725, -.042 + i * .03, false);
  // 가운데 콘솔, 기어, 컵홀더, 팔걸이
  B.pad(D, -.22, .5, 0, .86, .2, .2, 0, 0, 0, .035).pad(M, .32, .6, 0, .36, .1, .18, 0, 0, 0, .04).box('black', -.42, .598, -.05, -.24, .604, .05, false).tube('chrome', [-.34, .6, 0], [-.32, .7, 0], .009).pad(D, -.318, .73, 0, .05, .075, .045, 0, 0, -.12, .02); for (const z of [-.045, .045]) B.ring('chrome', -.08, .602, z, .036, .004, 0, PI / 2);
  // 문: 안쪽 판, 창턱, 팔걸이, 손잡이, 창문 스위치
  both(s => { const z = s * .765; B.box(D, -1.1, .28, s * .74, 1.6, .5, s * .8, false); B.pad(M, .22, .7, z, 2.3, .52, .08, 0, 0, 0, .03).pad(D, .22, .955, z, 2.34, .045, .11, 0, 0, 0, .02); for (const x of [-.12, .92]) B.pad(D, x, .72, s * .7, .5, .06, .1, 0, 0, 0, .025).pad('chrome', x - .26, .83, s * .715, .1, .022, .02, 0, 0, 0, .009).box('black', x - .2, .748, s * .685, x - .06, .754, s * .72, false); B.box('black', .33, .45, s * .722, .336, .94, s * .728, false);
    // 앞·가운데·뒤 기둥과 지붕 옆
    beam(L, [-1.02, .94, s * .755], [-.3, 1.39, s * .645], .062, .045, s); beam(L, [-.3, 1.39, s * .645], [.2, 1.432, s * .63], .06, .05, s); beam(L, [.2, 1.432, s * .63], [.8, 1.405, s * .63], .06, .05, s); beam(L, [.8, 1.4, s * .63], [1.56, .97, s * .735], .15, .05, s); beam(L, [.44, 1.42, s * .632], [.5, .95, s * .745], .085, .045, s);
    B.path(D, [[.1, 1.4, s * .6], [.13, 1.365, s * .59], [.3, 1.365, s * .59], [.33, 1.4, s * .6]], .009, 8).path('black', [[.44, 1.3, s * .62], [.47, 1.05, s * .69], [.48, .6, s * .69]], .012);
    // 바깥 거울
    B.pad('carpaint', -.74, 1.03, s * .95, .11, .13, .2, s * .12, 0, 0, .045).pad(D, -.74, .99, s * .84, .06, .04, .12, 0, 0, 0, .015).geo('cabMirror', new THREE.PlaneGeometry(.17, .1), -.679, 1.03, s * .95, PI / 2 + s * .12, -.1); });
  // 천장, 앞 테두리, 햇빛 가리개, 실내등, 룸미러
  B.quad(L, [-.3, 1.4, .64], [-.3, 1.4, -.64], [.2, 1.445, -.63], [.2, 1.445, .63]).quad(L, [.2, 1.445, .63], [.2, 1.445, -.63], [.85, 1.41, -.63], [.85, 1.41, .63]).tube(L, [-.3, 1.39, .64], [-.3, 1.39, -.64], .028, .028, 10).tube(L, [.83, 1.4, .63], [.83, 1.4, -.63], .03, .03, 10);
  both(s => B.pad(L, -.2, 1.385, s * .34, .15, .018, .42, 0, 0, .1, .008)); B.pad(L, -.1, 1.405, 0, .12, .03, .16, 0, 0, .1, .012).box('frost', -.13, 1.386, -.05, -.07, 1.389, .05, false).tube(D, [-.27, 1.385, 0], [-.255, 1.335, 0], .009).pad(D, -.245, 1.31, 0, .03, .062, .24, .28, 0, 0, .014).geo('cabMirror', new THREE.PlaneGeometry(.215, .046), -.2285, 1.31, .0045, PI / 2 + .28, -.06);
  // 바닥과 의자
  B.box('rubber', -1.1, .28, -.8, 1.6, .32, .8, false).box('rubber', -1.08, .3, -.8, -1.0, .93, .8, false).pad('black', -.86, .42, .3, .02, .07, .05, 0, 0, .5, .008).pad('black', -.86, .42, .46, .02, .06, .08, 0, 0, .5, .008);
  both(s => { const z = s * .37; B.pad(M, .24, .47, z, .52, .16, .5, 0, 0, .06, .06).pad(M, .5, .76, z, .13, .6, .48, 0, 0, -.2, .055).pad(M, .6, 1.13, z, .1, .18, .26, 0, 0, -.14, .045); for (const q of [-.06, .06]) B.tube('chrome', [.575, 1.02, z + q], [.59, 1.1, z + q], .007); });
  B.pad(M, 1.08, .5, 0, .5, .18, 1.36, 0, 0, .05, .06).pad(M, 1.36, .78, 0, .14, .5, 1.36, 0, 0, -.3, .055).pad(D, 1.55, .95, 0, .3, .04, 1.4, 0, 0, 0, .015); both(s => B.pad(M, 1.46, 1.05, s * .4, .09, .13, .25, 0, 0, -.2, .04));
  B.build(g, { cast: false, receive: false });
  // 운전자 쪽을 보는 판: 가로 = 운전자의 오른쪽
  const face = (x, y, z, t) => { const q = new THREE.Group(); q.position.set(x, y, z); q.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(-Math.sin(t), Math.cos(t), 0), new THREE.Vector3(Math.cos(t), Math.sin(t), 0))); g.add(q); return q; }, opt = { cast: false, receive: false };
  // 계기
  const C = face(-.63, .955, .36, .2); B.pad(D, 0, .068, .02, .39, .028, .15, 0, 0, 0, .012).pad('black', 0, 0, -.02, .36, .13, .03, 0, 0, 0, .014); both(s => B.pad(D, s * .185, .02, .01, .02, .11, .12, 0, 0, 0, .009));
  both(s => { B.ring('chrome', s * .085, -.004, -.003, .051, .0022, 0, 0, 40); for (let i = 0; i <= 10; i++) { const a = PI * (1.22 - i * .144); B.obox('cabTick', s * .085 + Math.cos(a) * .043, -.004 + Math.sin(a) * .043, -.003, i % 2 ? .005 : .009, .0016, .001, 0, 0, a); } }); B.box('cabTick', -.014, -.03, -.004, .014, -.027, -.003, false); B.build(C, opt);
  const needles = [-1, 1].map(s => { const q = new THREE.Group(); q.position.set(s * .085, -.004, .001); C.add(q); B.box('red', -.004, -.0013, 0, .04, .0013, .001, false).geo('black', new THREE.CylinderGeometry(.007, .007, .004, 16), 0, 0, .001, 0, PI / 2); B.build(q, opt); return q; });
  // 운전대
  const W = face(-.37, .915, .36, .42), spin = new THREE.Group(); W.add(spin); B.geo(D, new THREE.TorusGeometry(.18, .0155, 14, 48)).pad(D, 0, -.008, -.012, .15, .11, .05, 0, 0, 0, .022); both(s => B.pad(D, s * .115, 0, -.01, .12, .036, .02, 0, 0, 0, .009).pad('chrome', s * .1, 0, .001, .05, .018, .004, 0, 0, 0, .0018)); B.pad(D, 0, -.115, -.01, .045, .12, .02, 0, 0, 0, .009).ring('chrome', 0, -.004, .014, .016, .002); B.build(spin, opt);
  B.geo(D, new THREE.CylinderGeometry(.032, .045, .2, 18), 0, 0, -.13, 0, PI / 2); both(s => B.tube(D, [s * .03, .012, -.075], [s * .15, .03, -.065], .008, .007, 8)); B.build(W, opt);
  // 운전대를 잡은 두 손과 팔
  const arm = [-1, 1].map(s => { const h = new THREE.Group(); h.position.set(s * .163, .076, .004); h.rotation.z = -s * .45; spin.add(h); B.pad('cabSkin', s * .012, -.004, .02, .05, .085, .034, 0, 0, 0, .016); for (let i = 0; i < 4; i++) B.pad('cabSkin', s * .004, .03 - i * .021, -.014, .046, .019, .026, 0, 0, 0, .009); B.pad('cabSkin', -s * .02, .026, .017, .02, .04, .02, 0, 0, s * .7, .0098); B.build(h, opt); const a = new THREE.Group(); g.add(a); B.geo('cabCoat', new THREE.CylinderGeometry(.03, .044, 1, 14, 1, false), 0, .5, 0); B.build(a, opt); return { h, a, e: new THREE.Vector3(.05, .72, .36 - s * .25) }; });
  const v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0); g.visible = false;
  // 바깥 차체는 그림자만 남기고 감춘다
  const hide = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), body = []; car.traverse(m => { if (!m.isMesh) return; let p = m; while (p && p !== g) p = p.parent; if (!p) body.push([m, m.material]); }); let on = false;
  return (show, near, hands, st, speed, dt) => { // show: 1인칭, near: 가까이서 창으로 안이 보임, hands: 내가 운전
    if (show !== on) { on = show; for (const [m, k] of body) m.material = show ? hide : k; } g.visible = show || near; for (const { h, a } of arm) h.visible = a.visible = show && hands; if (!g.visible) return;
    spin.rotation.z += (st * 2 - spin.rotation.z) * Math.min(1, dt * 14); const k = Math.min(1, Math.abs(speed) * 3.6 / 100); [k, .14 + k * .5].forEach((q, i) => needles[i].rotation.z = PI * (1.22 - 1.44 * q)); needles.forEach(n => n.updateMatrix());
    if (!show || !hands) return; W.updateMatrix(); spin.updateMatrix(); for (const { h, a, e } of arm) { v.set(0, -.035, .03).applyEuler(h.rotation).add(h.position).applyMatrix4(spin.matrix).applyMatrix4(W.matrix).sub(e); a.position.copy(e); a.scale.set(1, v.length(), 1); a.quaternion.setFromUnitVectors(up, v.normalize()); }
  };
}
