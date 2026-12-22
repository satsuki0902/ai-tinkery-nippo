// TweenJS：下のタブを切り替えると、並び順と同じ向きに画面がすべる
import 'tweenjs/lib/tweenjs.js';
import { $, $$, app } from './lib.js';
const { Tween, Ease, Ticker } = window.createjs; Ticker.timingMode = Ticker.RAF;
const ORDER = ['home', 'gallery', 'feed', 'me', 'dm']; let finish = null;
export function tab(from, to) {
  if (finish) finish(); if (from === to || !ORDER.includes(from) || !ORDER.includes(to)) return;
  const A = $('#tab-' + from), B = $('#tab-' + to), main = $('main'), dir = ORDER.indexOf(to) > ORDER.indexOf(from) ? 1 : -1, w = main.clientWidth, st = { x: 0 }, side = [];
  A.hidden = false; A.classList.add('fx-out'); B.classList.add('fx-in');
  const paint = () => { A.style.transform = `translateX(${-dir * st.x * w * .32}px)`; A.style.opacity = 1 - st.x; B.style.transform = `translateX(${dir * (1 - st.x) * w}px)`; };
  const add = (el, o, run) => { side.push([o, el]); run(o); };
  finish = () => { finish = null; Tween.removeTweens(st); side.forEach(([o, el]) => { Tween.removeTweens(o); el.style.transform = el.style.opacity = el.style.scale = ''; });
    A.classList.remove('fx-out'); B.classList.remove('fx-in'); A.hidden = app.S.tab !== from; [A, B].forEach(x => { x.style.transform = x.style.opacity = ''; }); };
  const mine = finish; paint();
  Tween.get(st).to({ x: 1 }, 420, Ease.quintOut).addEventListener('change', paint);
  $$(to === 'me' ? '.stats>div' : '.g-card', B).slice(0, 8).forEach((x, i) => { x.style.opacity = 0; add(x, { y: 34, a: 0 }, o => Tween.get(o).wait(90 + i * 45).to({ y: 0, a: 1 }, 460, Ease.backOut).addEventListener('change', () => { x.style.transform = `translateY(${o.y}px)`; x.style.opacity = Math.min(1, o.a); })); });
  const ic = $('.tabbar .on .ti'); if (ic) add(ic, { s: .7 }, o => Tween.get(o).to({ s: 1 }, 700, Ease.elasticOut).addEventListener('change', () => { ic.style.scale = o.s; }));
  setTimeout(() => { if (finish === mine) finish(); }, 900);
}
