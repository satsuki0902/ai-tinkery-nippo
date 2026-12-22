// Ola：いまの値から目標の値へ、なめらかに追いかける。プロフィールと反応の数、本棚の持ち上がりに使う
import Ola from 'ola';
import { $$ } from './lib.js';
const fmt = n => n.toLocaleString('ja-JP');
export function roll(el, to, from = 0, ms = 900) { if (!Number.isFinite(to)) return; const o = Ola(from, ms); o.value = to; const id = el._roll = {}; const t0 = performance.now(); el.textContent = fmt(from);
  const f = () => { if (el._roll !== id) return; if (performance.now() - t0 >= ms) { el.textContent = fmt(to); return; } el.textContent = fmt(Math.round(o.value)); requestAnimationFrame(f); }; requestAnimationFrame(f); }
export const numbers = root => $$('.hp-n b,.stats b', root).forEach((b, i) => { const n = +b.textContent.replace(/,/g, ''); if (!Number.isInteger(n)) return; b.textContent = '0'; setTimeout(() => roll(b, n), i * 90); });
// 本棚：指が一気に動いても、本の高さは Ola が追いかける
export function shelf(sh, S) {
  const sp = $$('.spine:not(.add)', sh); if (!sp.length) return; sh.classList.add('fx-shelf');
  const now = sp.map(() => Ola(0, 260)), goal = sp.map(() => 0); let on = false, raf = 0, last = 0, x0 = 0, moved = 0;
  const loop = () => { sp.forEach((b, i) => { const f = now[i].value; b.style.transform = f < .002 && !goal[i] ? '' : `translateY(${(-20 * f).toFixed(2)}px) scale(${(1 + .07 * f).toFixed(4)})`; b.classList.toggle('near', f > .75); }); raf = sh.isConnected && performance.now() - last < 340 ? requestAnimationFrame(loop) : 0; };
  const to = x => { let ch = false; sp.forEach((b, i) => { let v = 0; if (x != null) { const r = b.getBoundingClientRect(), d = (x - (r.left + r.width / 2)) / b.offsetWidth; v = Math.exp(-d * d / 1.5); if (v < .01) v = 0; } if (Math.abs(v - goal[i]) > .004 || (!v && goal[i])) { goal[i] = v; now[i].value = v; ch = true; } }); if (ch) { last = performance.now(); if (!raf) raf = requestAnimationFrame(loop); } };
  sh.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; on = true; moved = 0; x0 = e.clientX; to(e.clientX); });
  sh.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' && !on) return; if (on) moved = Math.max(moved, Math.abs(e.clientX - x0)); to(e.clientX); });
  sh.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') to(null); });
  const end = () => { if (!on) return; on = false; sh._scrub = moved > 8 ? performance.now() : 0; to(null); };
  sh.addEventListener('pointerup', end); sh.addEventListener('pointercancel', end);
  S.shelfLift = to;
}
