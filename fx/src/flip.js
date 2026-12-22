// Shifty：カードが回ってチャネルが開く。動きの位置を指で持てるので、途中でつかむ・下に引いて来た道を戻ることができる
import { tween } from 'shifty/dist/index.js';
import { $, app, clamp, pullDown } from './lib.js';
const L = (a, b, t) => a + (b - a) * t;
export function flip(card0, cid) {
  let card = card0, from = card.getBoundingClientRect(); const main = card.classList.contains('sc'), bg = card.style.background;
  const pg = app.openChannel(cid), body = $('.pbody', pg), head = () => $('.ch-head', body); if (!head()) return pg;
  pg.classList.add('fx-flip'); const to = head().getBoundingClientRect(); let box = null, p = 0, tw = null, base = 0, closing = false;
  const rest = () => [...body.children].filter(x => !x.classList.contains('ch-head'));
  const bar = () => { const h = head(); if (h && !$('.fx-pull', h)) h.insertAdjacentHTML('beforeend', '<i class="fx-pull" aria-hidden="true"></i>'); }; bar(); new MutationObserver(bar).observe(body, { childList: true });
  // 戻る先のカード：開いている間に描き直されていても、いまの位置を取り直す
  const refind = () => { if (!card.isConnected) card = main ? $('.sc.cur') : $(`[data-spine="${CSS.escape(cid)}"]`); const r = card && card.getBoundingClientRect(); if (!r || !r.width) return false; from = r; return true; };
  const paint = v => { p = v; if (!box) return; const s = Math.sin(clamp(v, 0, 1) * Math.PI), w0 = from.width, h0 = from.height;
    Object.assign(box.style, { left: L(from.left, to.left, v) + 'px', top: L(from.top, to.top, v) - 46 * s + 'px', width: L(w0, to.width, v) + 'px', height: L(h0, to.height, v) + 'px', transform: `perspective(1100px) rotateY(${180 * v}deg) scale(${1 + .05 * s})` });
    body.style.background = `rgba(255,255,255,${clamp(v * 1.6 - .5, 0, 1)})`; rest().forEach((x, i) => { const k = clamp((v - .45 - i * .04) / .45, 0, 1); x.style.opacity = k; x.style.transform = `translateY(${(1 - k) * 46}px)`; }); };
  const lift = () => { if (box) return; box = document.createElement('div'); box.className = 'flip3d fx-flip3d'; const f = card.cloneNode(true), b = head().cloneNode(true); f.style.cssText = `background:${bg}`; f.classList.add('face', 'front'); b.classList.add('face', 'back'); b.style.visibility = 'visible'; ['data-spine', 'data-sc', 'data-ch'].forEach(a => f.removeAttribute(a));
    box.append(f, b); document.body.append(box); head().style.visibility = 'hidden'; card.style.opacity = 0; };
  const drop = () => { if (box) box.remove(); box = null; if (card) card.style.opacity = ''; };
  const land = () => { const h = head(); if (h) h.style.visibility = ''; drop(); body.style.background = ''; rest().forEach(x => { x.style.opacity = x.style.transform = ''; }); pg.classList.add('landed'); };
  const halt = () => { if (tw) { tw.stop(); tw = null; } };
  const run = (dst, ms) => { halt(); lift(); const done = () => { tw = null; if (dst) land(); else { drop(); pg.remove(); } }; if (Math.abs(dst - p) < .01) { paint(dst); return done(); }
    const t = tween({ from: { p }, to: { p: dst }, duration: Math.max(180, ms * Math.abs(dst - p)), easing: dst ? 'easeOutQuart' : 'easeInOutCubic', render: s => paint(s.p) }); const id = tw = t.tweenable || t; Promise.resolve(t).then(() => { if (tw === id) done(); }).catch(() => {}); };
  pg._leave = () => { closing = true; if (app.S.tab !== 'home' || !refind()) { halt(); drop(); return pg.remove(); } body.scrollTop = 0; run(0, 620); };
  pg._kill = () => { closing = true; halt(); drop(); };
  lift(); paint(0); run(1, 780);
  pullDown(pg, {
    can: e => !closing && app.S.tab === 'home' && !e.target.closest('button,a,input') && (tw || !!e.target.closest('.ch-head')),
    begin: () => { halt(); base = p; if (!box) refind(); lift(); paint(p); },
    move: dy => paint(clamp(base - dy / 420, 0, 1)),
    end: (v, cancel) => { if (!cancel && (v > 450 || (v > -200 && p < .55))) app.closeTop(); else run(1, 700); },
  });
  return pg;
}
