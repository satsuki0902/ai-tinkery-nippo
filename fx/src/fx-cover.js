// Konva：チャネルの写真を指で動かす・広げる・傾ける。真ん中に近づくと線が出て、吸い付く
import Konva from 'konva/lib/Core.js';
import { Image as KImage } from 'konva/lib/shapes/Image.js'; import { Line } from 'konva/lib/shapes/Line.js'; import { Text } from 'konva/lib/shapes/Text.js'; import { Rect } from 'konva/lib/shapes/Rect.js';
import { $ } from './lib.js';
Konva.hitOnDragEnabled = true; const W = 256, H = 320, FONT = '"Hiragino Sans","Noto Sans JP",sans-serif';
const loadImg = src => new Promise((ok, ng) => { const i = new Image(); if (/^https?:/.test(src)) i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = ng; i.src = src; });
async function cover(f, c) {
  const pe = $('.ph-ed', f), src = c.photo0 || c.photo, im = await loadImg(src); if (!pe.isConnected) return null;
  const box = document.createElement('div'); box.className = 'kv'; box.innerHTML = '<div class="kv-s" role="img" aria-label="写真の位置と大きさ"></div><div class="kv-t"><span>大きさ</span><input type="range" min="100" max="320" value="100" aria-label="写真の大きさ"><button type="button">元に戻す</button></div>'; pe.before(box); pe.classList.add('kvon');
  const st = new Konva.Stage({ container: $('.kv-s', box), width: W, height: H }), Lp = new Konva.Layer(), T = new Konva.Layer({ listening: false }); st.add(Lp, T); const rng = $('input', box); let touched = false;
  const base = Math.max(W / im.width, H / im.height), ph = new KImage({ image: im, width: im.width, height: im.height, offsetX: im.width / 2, offsetY: im.height / 2, draggable: true }); Lp.add(ph);
  // 傾けても、写真の外側が見えないところまでで止める
  const clamp = () => { const a = Math.abs(ph.rotation() * Math.PI / 180), s = ph.scaleX(), w = im.width * s, h = im.height * s, cs = Math.cos(a), sn = Math.sin(a), mx = Math.max(0, (w - W * cs - H * sn) / 2), my = Math.max(0, (h - H * cs - W * sn) / 2);
    const r = ph.rotation() * Math.PI / 180, dx = ph.x() - W / 2, dy = ph.y() - H / 2; let u = dx * Math.cos(r) + dy * Math.sin(r), v = -dx * Math.sin(r) + dy * Math.cos(r); u = Math.min(mx, Math.max(-mx, u)); v = Math.min(my, Math.max(-my, v)); ph.x(W / 2 + u * Math.cos(r) - v * Math.sin(r)); ph.y(H / 2 + u * Math.sin(r) + v * Math.cos(r)); };
  const least = () => { const a = Math.abs(ph.rotation() * Math.PI / 180); return Math.max((W * Math.cos(a) + H * Math.sin(a)) / im.width, (H * Math.cos(a) + W * Math.sin(a)) / im.height); };
  const zoom = s => { const k = Math.min(base * 3.2, Math.max(least(), s)); ph.scale({ x: k, y: k }); rng.value = k / base * 100; clamp(); };
  const reset = q => { q = q || { x: 0, y: 0, s: 1, r: 0 }; ph.rotation(q.r); ph.position({ x: W / 2 + q.x * W, y: H / 2 + q.y * H }); zoom(base * q.s); }; reset(c.photo0 && c.crop);
  // 題は見え方の確認用（写真には焼き込まない）
  const sh = new Rect({ y: H * .45, width: W, height: H * .55, fillLinearGradientStartPoint: { x: 0, y: 0 }, fillLinearGradientEndPoint: { x: 0, y: H * .55 }, fillLinearGradientColorStops: [0, 'rgba(12,16,20,0)', 1, 'rgba(12,16,20,.72)'] }), tx = new Text({ text: f.nm.value, x: 16, width: W - 32, fontSize: 21, fontStyle: '700', fontFamily: FONT, fill: '#fff', lineHeight: 1.25 }), sb = new Text({ text: f.sb.value, x: 16, width: W - 32, fontSize: 11.5, fontFamily: FONT, fill: 'rgba(255,255,255,.82)' });
  const gv = new Line({ points: [W / 2, 0, W / 2, H], stroke: '#fff', strokeWidth: 1.5, dash: [5, 5], visible: false }), gh = new Line({ points: [0, H / 2, W, H / 2], stroke: '#fff', strokeWidth: 1.5, dash: [5, 5], visible: false }); T.add(sh, tx, sb, gv, gh);
  const place = () => { tx.text(f.nm.value); sb.text(f.sb.value); sb.y(H - 16 - (sb.text() ? sb.height() : 0)); tx.y(sb.y() - tx.height() - 5); }; place(); f.nm.addEventListener('input', place); f.sb.addEventListener('input', place);
  ph.on('dragmove', () => { touched = true; const nx = Math.abs(ph.x() - W / 2) < 7, ny = Math.abs(ph.y() - H / 2) < 7; if (nx) ph.x(W / 2); if (ny) ph.y(H / 2); gv.visible(nx); gh.visible(ny); clamp(); }); ph.on('dragend', () => { gv.visible(false); gh.visible(false); });
  rng.addEventListener('input', () => { touched = true; zoom(base * rng.value / 100); }); $('button', box).onclick = () => { reset(); touched = true; };
  st.on('wheel', e => { e.evt.preventDefault(); touched = true; zoom(ph.scaleX() * (e.evt.deltaY > 0 ? .95 : 1.05)); });
  let pin = null; st.on('touchmove', e => { const [a, b] = e.evt.touches; if (!a || !b) return; e.evt.preventDefault(); if (ph.isDragging()) ph.stopDrag(); const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), g = Math.atan2(b.clientY - a.clientY, b.clientX - a.clientX) * 180 / Math.PI;
    if (pin) { touched = true; let r = pin.r + g - pin.g; r = r > 180 ? r - 360 : r < -180 ? r + 360 : r; r = Math.max(-25, Math.min(25, r)); ph.rotation(Math.abs(r) < 1.5 ? 0 : r); zoom(ph.scaleX() * d / pin.d); pin.d = d; } else pin = { d, g, r: ph.rotation() }; }); st.on('touchend', () => { pin = null; });
  return { touched: () => touched, node: { st, ph },
    // 元の写真がファイルのときは元の場所と切り取り方も残し、次に開いたときに続きから直せるようにする
    save: () => { T.visible(false); const url = st.toDataURL({ pixelRatio: 2.8, mimeType: 'image/jpeg', quality: .85 }); T.visible(true); return /^data:/.test(src) ? { photo: url, photo0: undefined, crop: undefined } : { photo: url, photo0: src, crop: { x: (ph.x() - W / 2) / W, y: (ph.y() - H / 2) / H, s: ph.scaleX() / base, r: ph.rotation() } }; },
    destroy: () => { st.destroy(); box.remove(); pe.classList.remove('kvon'); } };
}
window.WFX_PARTS['fx-cover'] = { cover };
