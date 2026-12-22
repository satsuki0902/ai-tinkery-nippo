// 共通の道具
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const wait = ms => new Promise(r => setTimeout(r, ms));
export const app = {}; // app2.js から渡される：S, closeTop, openChannel, chOf
// 引いて離した直後の「クリック」が、下のボタンやカードに当たらないようにする
let until = 0;
addEventListener('click', e => { if (performance.now() < until) { e.stopPropagation(); e.preventDefault(); } }, true);
export const swallow = () => { until = performance.now() + 350; };
// 触れた場所から el までの間に、下へスクロール済みの部品があるか（あるなら、引いて閉じるより中のスクロールを優先）
export const scrolledInside = (t, el) => { for (let n = t; n; n = n.parentElement) { if (n.scrollTop > 0) return true; if (n === el) return false; } return false; };
// 下へ引く操作。start(e) が真を返したときだけ始まり、7px 下に動いた時点でスクロールから切り替わる
export function pullDown(el, { can, begin, move, end }) {
  let d = null;
  const onMove = e => { if (!d || e.pointerId !== d.id) return; const dy = e.clientY - d.y0, dx = e.clientX - d.x0;
    if (!d.on) { if (dy > 7 && dy > Math.abs(dx) && !scrolledInside(d.t, el)) { d.on = true; d.y0 = e.clientY; const s = getSelection(); if (s) s.removeAllRanges(); begin(); } else { if (dy < -7 || Math.abs(dx) > 12) stop(); return; } }
    const dt = e.timeStamp - d.lt; if (dt > 0) d.v = .4 * d.v + .6 * (e.clientY - d.ly) / dt * 1000; d.ly = e.clientY; d.lt = e.timeStamp; move(e.clientY - d.y0); };
  const onUp = e => { if (!d || e.pointerId !== d.id) return; const q = d; stop(); if (!q.on) return; swallow(); end(e.timeStamp - q.lt > 90 ? 0 : q.v, e.type === 'pointercancel'); };
  const stop = () => { d = null; removeEventListener('pointermove', onMove); removeEventListener('pointerup', onUp); removeEventListener('pointercancel', onUp); };
  el.addEventListener('pointerdown', e => { if (d || e.button || !can(e)) return; d = { id: e.pointerId, t: e.target, x0: e.clientX, y0: e.clientY, ly: e.clientY, lt: e.timeStamp, v: 0, on: false };
    addEventListener('pointermove', onMove); addEventListener('pointerup', onUp); addEventListener('pointercancel', onUp); });
  // 引いている間は、ブラウザのスクロールと写真のドラッグを止める
  el.addEventListener('touchmove', e => { if (d && e.cancelable && (d.on || (e.touches[0].clientY > d.y0 && !scrolledInside(d.t, el) && Math.abs(e.touches[0].clientX - d.x0) < e.touches[0].clientY - d.y0))) e.preventDefault(); }, { passive: false });
  el.addEventListener('dragstart', e => { if (d) e.preventDefault(); });
}
