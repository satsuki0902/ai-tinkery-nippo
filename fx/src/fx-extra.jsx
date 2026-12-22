// Lottie：反応を押した瞬間と、投稿できた瞬間の動き。affectUI：話した言葉を整えている間の表示
import lottie from 'lottie-web/build/player/lottie_light.js';
import { createRoot } from 'react-dom/client';
import { useState, useEffect } from 'react';
import { ThinkingLoader } from './vendor/thinking-loader.tsx';
import { $ } from './lib.js';
// Lottie の JSON を手で組む（素材サイトのファイルは使わない）
const K = (...ks) => ({ a: 1, k: ks.map(([t, s], i) => ({ t, s: [].concat(s), ...(i < ks.length - 1 ? { o: { x: [.2], y: [0] }, i: { x: [.2], y: [1] } } : {}) })) });
const F = k => ({ a: 0, k });
const layer = (ind, shapes, ks, op = 60) => ({ ddd: 0, ind, ty: 4, nm: 'l' + ind, sr: 1, ks: { o: F(100), r: F(0), p: F([100, 100, 0]), a: F([0, 0, 0]), s: F([100, 100, 100]), ...ks }, ao: 0, shapes: [{ ty: 'gr', it: [...shapes, { ty: 'tr', p: F([0, 0]), a: F([0, 0]), s: F([100, 100]), r: F(0), o: F(100) }] }], ip: 0, op, st: 0, bm: 0 });
const doc = (layers, op = 60) => ({ v: '5.13.0', fr: 60, ip: 0, op, w: 200, h: 200, nm: 'welcolumn', ddd: 0, assets: [], layers });
const heart = { ty: 'sh', ks: F({ c: true, v: [[0, 30], [-32, -4], [-16, -28], [0, -14], [16, -28], [32, -4]], i: [[0, 0], [0, 14], [-10, 0], [-4, -8], [-10, 0], [0, -10]], o: [[-10, -8], [0, -14], [8, 0], [4, -8], [10, 0], [0, 14]] }) };
const fill = c => ({ ty: 'fl', c: F(c), o: F(100), r: 1 }), RED = [1, .19, .25, 1], INK = [.05, .06, .08, 1];
const dots = (c, n, ind) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2 - .3, R = 62 + (i % 2) * 18, r = i % 2 ? 5 : 8;
  return layer(ind + i, [{ ty: 'el', p: F([0, 0]), s: F([r, r]) }, fill(c)], { p: K([10, [100 + Math.cos(a) * 26, 100 + Math.sin(a) * 26, 0]], [38, [100 + Math.cos(a) * R, 100 + Math.sin(a) * R, 0]]), o: K([8, 0], [12, 100], [30, 100], [44, 0]) }); });
const ring = (c, ind) => layer(ind, [{ ty: 'el', p: F([0, 0]), s: K([4, [20, 20]], [28, [130, 130]]) }, { ty: 'st', c: F(c), o: F(100), w: K([4, 16], [28, 0]), lc: 2, lj: 2 }], { o: K([3, 0], [5, 100], [27, 100], [28, 0]) });
const burst = c => doc([...dots(c, 10, 1), ring(c, 20)]);
const like = doc([layer(30, [heart, fill(RED)], { s: K([0, [0, 0, 100]], [14, [132, 132, 100]], [24, [88, 88, 100]], [34, [104, 104, 100]], [42, [100, 100, 100]]), o: K([0, 100], [50, 100], [60, 0]) }), ...dots(RED, 10, 1), ring(RED, 20)]);
const done = doc([layer(1, [{ ty: 'sh', ks: F({ c: false, v: [[-20, 2], [-6, 16], [22, -14]], i: [[0, 0], [0, 0], [0, 0]], o: [[0, 0], [0, 0], [0, 0]] }) }, { ty: 'tm', s: F(0), e: K([10, 0], [32, 100]), o: F(0), m: 1 }, { ty: 'st', c: F([1, 1, 1, 1]), o: F(100), w: F(9), lc: 2, lj: 2 }], {}, 80),
  layer(2, [{ ty: 'el', p: F([0, 0]), s: F([92, 92]) }, fill(INK)], { s: K([0, [0, 0, 100]], [14, [112, 112, 100]], [24, [100, 100, 100]]) }, 80), ...dots(INK, 12, 3).map(l => ({ ...l, op: 80 })), { ...ring(INK, 30), op: 80 }], 80);
const play = (box, data) => { const a = lottie.loadAnimation({ container: box, renderer: 'svg', loop: false, autoplay: true, animationData: JSON.parse(JSON.stringify(data)) }); a.addEventListener('complete', () => { a.destroy(); box.remove(); }); };
function react(b, k) { const old = $('.fx-lot', b); if (old) old.remove(); const r = $('.e', b), d = document.createElement('i'); d.className = 'fx-lot'; d.style.cssText = `left:${r.offsetLeft + r.offsetWidth / 2}px;top:${r.offsetTop + r.offsetHeight / 2}px`; b.append(d); play(d, k === 'like' ? like : burst(INK)); }
function posted() { const d = document.createElement('div'); d.className = 'fx-done'; $('#app').append(d); play(d, done); }
const PHASES = ['音を聞き取っています', '文字に起こしています', '言いよどみを外しています', '整え方に合わせています'];
function Box({ ctl }) { const [done, set] = useState(ctl.isDone); useEffect(() => { ctl.set = set; if (ctl.isDone) set(true); }, []);
  return <ThinkingLoader phases={PHASES} interval={1250} done={done} doneLabel={n => `${n}秒で整えました`} />; }
function think(after) { const slot = document.createElement('div'); slot.className = 'fx-think'; after.before(slot); const root = createRoot(slot), ctl = { isDone: false, set: null }; root.render(<Box ctl={ctl} />);
  return { done: () => { ctl.isDone = true; if (ctl.set) ctl.set(true); }, off: () => { root.unmount(); slot.remove(); } }; }
window.WFX_PARTS['fx-extra'] = { react, posted, think };
