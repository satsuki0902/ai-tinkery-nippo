// Motion：下から出る画面（シート）を、ばねで出す・指で引いて閉じる。後ろの画面は奥へ下がる。ボタンは押すと少しへこむ
import { animate, motionValue } from 'motion';
import { $, $$, app, clamp, pullDown } from './lib.js';
const live = new Map(); let backs = []; // 開いているシートごとの「開き具合」（0〜1）
function setBacks() { const pg = $$('#layers>.page:not(.leaving)').pop(), want = pg ? [pg, $('.tabbar')] : [$('.top'), $('main'), $('.tabbar')];
  backs.filter(b => !want.includes(b)).forEach(clear); backs = want; backs.forEach(b => { b.classList.add('fx-bk'); b.style.transformOrigin = `${b.offsetParent ? b.offsetParent.clientWidth / 2 - b.offsetLeft : 0}px ${-b.offsetTop}px`; }); $('#app').classList.add('fx-back'); }
const clear = b => { b.classList.remove('fx-bk'); b.style.transform = b.style.transformOrigin = b.style.borderRadius = ''; };
function paint() {
  if (!live.size) { backs.forEach(clear); backs = []; $('#app').classList.remove('fx-back'); return; }
  const p = Math.max(...live.values()); backs.forEach((b, i) => { b.style.transform = p ? `scale(${(1 - .06 * p).toFixed(4)}) translateY(${(10 * p).toFixed(2)}px)` : ''; if (!i) b.style.borderRadius = `${(22 * p).toFixed(1)}px ${(22 * p).toFixed(1)}px 0 0`; });
}
export function sheet(el) {
  const dim = el._dim; el.classList.add('fx-sheet'); if (dim) dim.classList.add('fx-dim'); if (!live.size) setBacks();
  let h = el.offsetHeight, an = null, base = 0, gone = false; const y = motionValue(h);
  const draw = () => { const v = y.get(), k = clamp(1 - v / h, 0, 1); el.style.transform = Math.abs(v) < .05 ? '' : `translateY(${Math.max(-14, v).toFixed(2)}px)`; if (dim) dim.style.opacity = k; live.set(el, k); paint(); };
  const off = y.on('change', draw); draw();
  const to = (v, o) => { if (an) an.stop(); an = animate(y, v, { type: 'spring', ...o }); return an; };
  to(0, { stiffness: 380, damping: 34 });
  const end = () => { if (gone) return; gone = true; if (an) an.stop(); off(); live.delete(el); paint(); };
  el._kill = end; // すぐ消すとき
  el._leave = () => { const v = el._v || 0; h = el.offsetHeight; const out = () => { end(); if (dim) dim.remove(); el.remove(); }; to(h + 20, { stiffness: 320, damping: 36, velocity: v, restDelta: 2, restSpeed: 40 }).then(out); setTimeout(out, 900); }; // 途中で画面が裏に回っても、必ず片づける
  const form = !!$('.form', el);
  pullDown(el, {
    can: e => !el.classList.contains('leaving') && !e.target.closest('.slide,.chloop,.kv,video,iframe,input,textarea,select') && (!form || e.clientY - el.getBoundingClientRect().top < 64), // 書きかけを消さないよう、入力の画面は上の端だけ
    begin: () => { h = el.offsetHeight; if (an) an.stop(); base = y.get(); },
    move: dy => { const v = base + dy; y.set(v < 0 ? v * .25 : v); },
    end: (v, cancel) => { if (!cancel && (v > 520 || (v > -200 && y.get() > h * .38))) { el._v = v; app.closeTop(); } else to(0, { stiffness: 420, damping: 30, velocity: v }); },
  });
}
// 押し心地
const PRESS = '.btn,.g-card,.rc,.fc,.rx button,.tabbar button:not(.tb-write)';
export function pressInit() {
  document.addEventListener('pointerdown', e => { const b = e.target.closest(PRESS); if (!b || e.button || b.closest('.leaving') || e.target.closest('[data-edit]')) return;
    if (b._pr) b._pr.stop(); b._pr = animate(b, { scale: .965 }, { type: 'spring', stiffness: 700, damping: 30 });
    const up = () => { removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (b._pr) b._pr.stop(); const an = b._pr = animate(b, { scale: 1 }, { type: 'spring', stiffness: 420, damping: 16 }); an.then(() => { if (b._pr === an) { b._pr = null; b.style.transform = ''; } }); };
    addEventListener('pointerup', up); addEventListener('pointercancel', up); }, { passive: true });
}
