// Welcolumn の動き（app2.js から window.WFX で呼ばれる）。このファイルが読めなくても、アプリはこれまでどおり動く
import { app, reduce, wait } from './lib.js';
import { sheet, pressInit } from './sheet.js';
import { tab } from './tabs.js';
import { flip } from './flip.js';
import { roll, numbers, shelf } from './numbers.js';
import { intro, idle } from './intro.js';
const dir = new URL('.', document.currentScript.src).href, ver = new URL(document.currentScript.src).search, got = {};
// 使うときに初めて読む部品（反応と待ち時間＝fx-extra、写真の編集＝fx-cover）
const load = f => got[f] || (got[f] = new Promise((ok, ng) => { const s = document.createElement('script'); s.src = dir + f + '.js' + ver; s.onload = () => ok(window.WFX_PARTS[f]); s.onerror = () => { delete got[f]; ng(new Error(f)); }; document.head.append(s); }));
const soft = p => p.catch(() => null);
window.WFX_PARTS = {};
const base = {
  init: o => { Object.assign(app, o); if (!reduce) pressInit(); setTimeout(() => soft(load('fx-extra')), 3500); },
  think: el => { let st = 'on', ctl = null; soft(load('fx-extra')).then(m => { if (m && st !== 'off') { ctl = m.think(el, reduce); if (st === 'done') ctl.done(); } }); return { done: () => { st = 'done'; if (ctl) ctl.done(); }, off: () => { st = 'off'; if (ctl) ctl.off(); } }; },
  cover: (...a) => soft(load('fx-cover').then(m => m.cover(...a))),
};
window.WFX = reduce ? base : { ...base, sheet, tab, flip, roll, numbers, shelf, intro, idle,
  react: (b, k) => soft(load('fx-extra')).then(m => m && b.isConnected && m.react(b, k)),
  posted: () => soft(load('fx-extra')).then(m => m && m.posted()),
};
