// Anime.js：アプリを開いたとき、メインチャンネル・サブチャンネル・Welcolumn の筆記体だけが、順番に現れる
import { createTimeline, stagger, splitText, svg, utils } from 'animejs';
import { $, $$, wait } from './lib.js';
let busy = Promise.resolve();
export const idle = () => Promise.race([busy, wait(4000)]);
const PARTS = '#tab-home .spot,#tab-home .pdots button,#tab-home .spine';
export function intro() {
  const home = $('#tab-home'), mark = $('.wordmark'); if (!$('.spot', home) && !$('.spine', home)) return;
  if (!$('.fx-line')) mark.insertAdjacentHTML('beforeend', '<span class="fx-line" aria-hidden="true"><svg viewBox="0 0 176 12" width="176" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7 C 40 1, 78 11, 112 6 S 160 3, 172 6"/></svg></span>');
  const cap = $('.sc.cur .cap b', home); let split = null, tl = null, over = false; home.classList.add('fx-wait'); mark.classList.add('fx-wait');
  busy = new Promise(res => {
    const end = () => { if (over) return; over = true; clearTimeout(fuse); if (tl) tl.cancel(); if (split) split.revert(); home.classList.remove('fx-wait', 'fx-intro'); mark.classList.remove('fx-wait'); const ln = $('.fx-line path'); ['stroke-dasharray', 'stroke-dashoffset', 'stroke-linecap', 'pathLength'].forEach(a => ln.removeAttribute(a)); ln.removeAttribute('style');
      $$(PARTS).forEach(e => { e.style.transform = e.style.opacity = ''; }); home.removeEventListener('pointerdown', end, true); res(); };
    const fuse = setTimeout(end, 5000); // 何かで止まっても、必ず元の表示に戻す
    (async () => { while ($('#splash:not(.out)')) await wait(40); if (over) return;
      home.addEventListener('pointerdown', end, true); // 触ったら、すぐ操作できるようにする
      home.classList.add('fx-intro'); if (cap) split = splitText(cap, { chars: true });
      tl = createTimeline({ defaults: { ease: 'out(4)', duration: 620 }, onComplete: end });
      tl.add(svg.createDrawable('.fx-line path'), { draw: ['0 0', '0 1'], duration: 900, ease: 'inOutQuad' }, 120);
      if ($('.spot', home)) tl.add('#tab-home .spot', { translateY: [60, 0], opacity: [0, 1], duration: 760, ease: 'outBack(1.1)' }, 200).add('#tab-home .pdots button', { scale: [0, 1], opacity: [0, 1], delay: stagger(40, { from: 'center' }) }, 640);
      if (split) tl.add(split.chars, { translateY: [26, 0], opacity: [0, 1], rotate: [8, 0], delay: stagger(55), duration: 520 }, 520);
      if ($('.spine', home)) tl.add('#tab-home .spine', { translateY: [120, 0], rotate: [() => utils.random(-7, 7), 0], opacity: [0, 1], delay: stagger(45), ease: 'outBack(1.4)' }, 480);
      home.classList.remove('fx-wait'); mark.classList.remove('fx-wait');
    })().catch(end);
  });
}
