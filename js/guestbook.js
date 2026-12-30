// 방명록: 대문 옆 공책. 글은 Supabase 의 guestbook 표에 남는다 (만드는 법은 data/guestbook.sql)
import { solid } from './kit.js';
import { add, grp, onChange } from './things.js';
import { play } from './sound.js';
const API = 'https://ifxvjisqholvuhowacgj.supabase.co/rest/v1/', KEY = 'sb_publishable_w369PGfnJoXsEyiYm1HL-Q_FgMwOMNO', MINE = 'gibukBook', PAGE = 30; // 웹페이지에 넣는 공개용 키
const $ = id => document.getElementById(id), el = (t, txt, c) => { const e = document.createElement(t); if (txt) e.textContent = txt; if (c) e.className = c; return e; };
const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, n);
let X, open = false, rows = [], more = false, busy = false, sure = 0, turn = 0, mine = {}; // mine: { 글 번호: 지우기 열쇠 }
export const isOpen = () => open;
const req = async (path, body, head) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 12000); try { const r = await fetch(API + path, { method: body ? 'POST' : 'GET', signal: c.signal, headers: { apikey: KEY, ...(body && { 'content-type': 'application/json' }), ...head }, body: body && JSON.stringify(body) }), j = await r.json().catch(() => null); if (!r.ok) throw Object.assign(new Error(j?.message || r.status), { missing: r.status === 404 }); return j; } finally { clearTimeout(t); } };
const say = (m, bad) => { $('bookmsg').textContent = m; $('bookmsg').classList.toggle('bad', !!bad); };
const ok = L => Array.isArray(L) ? L.filter(q => q && Number.isInteger(q.id)).map(q => ({ id: q.id, name: clean(q.name, 10).replace(/\n/g, ' ') || '손님', msg: clean(q.msg, 200), at: new Date(q.at) })) : [];
const SEL = 'select=id,name,msg,at';
async function load(older) {
  const my = ++turn; if (!rows.length) say('방명록을 펴는 중이에요.'); $('bookmore').disabled = true;
  try { const L = ok(await req(`guestbook?${SEL}&order=id.desc&limit=${PAGE + 1}${older && rows.length ? '&id=lt.' + rows.at(-1).id : ''}`)); if (my !== turn) return; more = L.length > PAGE; L.length = Math.min(L.length, PAGE); rows = older ? rows.concat(L) : L; $('bookgo').disabled = false; say(rows.length ? '' : '아직 글이 없어요. 첫 글을 남겨 보세요.'); }
  catch (e) { if (my !== turn) return; $('bookgo').disabled = !!e.missing; say(e.missing ? '방명록을 아직 준비하고 있어요.' : '방명록을 불러오지 못했어요. 인터넷을 확인해 주세요.', true); }
  draw();
}
function draw() {
  const u = $('booklist'); u.textContent = ''; $('bookmore').hidden = !more; $('bookmore').disabled = false;
  for (const q of rows) {
    const e = el('li'), h = el('div', '', 'h'), d = q.at; h.append(el('b', q.name), el('time', Number.isFinite(+d) ? d.toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' }) : '')); e.append(h, el('p', q.msg));
    if (mine[q.id]) { const b = el('button', sure === q.id ? '정말 지우기' : '지우기', 'del'); b.type = 'button'; b.setAttribute('aria-label', `${q.name} 글 ${b.textContent}`); b.onclick = () => { if (sure === q.id) return del(q.id); sure = q.id; draw(); setTimeout(() => { if (sure === q.id) { sure = 0; draw(); } }, 4000); }; h.append(b); } u.append(e);
  }
}
const keep = () => { try { localStorage.setItem(MINE, JSON.stringify(mine)); } catch { } };
async function del(id) { sure = 0; try { const r = await req('rpc/guestbook_del', { i: id, key: mine[id] }); if (r !== true) throw 0; rows = rows.filter(q => q.id !== id); delete mine[id]; keep(); say('지웠어요.'); onChange('book'); } catch { say('지우지 못했어요. 잠시 뒤 다시 해 주세요.', true); } draw(); }
async function write() {
  if (busy) return; const name = clean($('bookname').value, 10), msg = clean($('booktext').value, 200); if (!name) { say('이름을 적어 주세요.', true); return $('bookname').focus(); } if (!msg) { say('남길 말을 적어 주세요.', true); return $('booktext').focus(); }
  busy = true; $('bookgo').disabled = true; const k = crypto.randomUUID();
  try { const [q] = ok(await req('guestbook?' + SEL, { name, msg, k }, { prefer: 'return=representation' })); if (q) { mine[q.id] = k; keep(); turn++; rows = [q, ...rows.filter(o => o.id !== q.id)]; } $('booktext').value = ''; count(); say('글을 남겼어요. 고마워요!'); draw(); $('booklist').scrollTop = 0; play('pop', null); onChange('book'); }
  catch (e) { say(e.missing ? '방명록을 아직 준비하고 있어요.' : e.message === 'too fast' ? '글이 한꺼번에 많이 올라왔어요. 1분 뒤 다시 해 주세요.' : e.message === 'full' ? '방명록이 가득 찼어요.' : '글을 남기지 못했어요. 쓴 글은 그대로 있으니 다시 눌러 주세요.', true); }
  busy = false; $('bookgo').disabled = false;
}
const count = () => { $('bookcount').textContent = `${$('booktext').value.length}/200`; };
export function panel(on = !open) { if (on === open) return; open = on; if (on) X.modal(true); $('book').hidden = !on; if (!on) { document.activeElement?.blur(); return X.modal(false); } if (!$('bookname').value) { const n = X.name(); $('bookname').value = n === '나' ? '' : n; } load(); }
export const changed = () => { if (open) load(); }; // 다른 사람이 글을 남겼을 때
export function initBook(ctx) {
  X = ctx; try { const m = JSON.parse(localStorage.getItem(MINE) || '{}'); for (const i in m) if (/^\d+$/.test(i) && typeof m[i] === 'string') mine[i] = m[i]; } catch { }
  const x = .1, z = -2.05; grp(B => { // 대문 기둥 앞 나무 받침과 펼친 공책 (길 쪽 +x 에서 본다)
    B.box('wood', x - .17, 0, z - .2, x + .17, .04, z + .2).box('wood', x - .045, .04, z - .045, x + .045, .96, z + .045).pad('wood', x, 1.0, z, .4, .035, .54, 0, 0, .42, .01);
    for (const s of [-1, 1]) B.pad('white', x + .005, 1.036, z + s * .112, .28, .022, .216, 0, s * .05, .42, .008); B.box('red', x + .1, .72, z - .004, x + .104, .75, z + .004, false); }); solid(x - .2, 0, z - .27, x + .2, 1.1, z + .27);
  add({ id: 'book', x, y: 1.04, z, r: .26, reach: 3, free: 1, verb: () => '방명록 쓰기', open: () => panel(true) });
  $('bookx').addEventListener('click', () => panel(false)); $('bookmore').addEventListener('click', () => load(true)); $('booktext').addEventListener('input', count); $('bookform').addEventListener('submit', e => { e.preventDefault(); write(); }); count();
}
