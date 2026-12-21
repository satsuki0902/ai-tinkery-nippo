// リール（Instagram の投稿から作った縦の動画）と、プレミアリーグの試合の投稿を Welcolumn に足す（2026-12-21）
// ・Instagram の分は鍵アカの中身なので、暗号化して置いてある（AES-GCM）。鍵を入れた端末だけが中を見られる
//   鍵は「…/v2/#unlock=<鍵>」のリンクを一度開くと、その端末の localStorage に入る（# より後ろはサーバーに送られない）
// ・プレミアリーグ（リーズ）の分は公開。写真は Leeds United 公式 Instagram の投稿を埋め込みで見せる（画像は複製しない）
(() => {
  const KEY_LS = 'v2.reelKey';
  const D = typeof REELS_CFG !== 'undefined' ? REELS_CFG : { base: '', index: '', leeds: [] };
  const b64u = { dec: s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)) };
  let key = null, priv = [], ready = null, onReady = [];

  // 鍵：リンクの # から受け取ったら保存して、アドレスから消す
  try {
    const m = location.hash.match(/unlock=([A-Za-z0-9_-]+)/);
    if (m) { localStorage.setItem(KEY_LS, m[1]); history.replaceState(null, '', location.pathname + location.search); }
  } catch (e) { /* 何もしない */ }
  const rawKey = () => { try { return localStorage.getItem(KEY_LS) || ''; } catch (e) { return ''; } };

  async function getKey() {
    if (key) return key; const r = rawKey(); if (!r) return null;
    key = await crypto.subtle.importKey('raw', b64u.dec(r), 'AES-GCM', false, ['decrypt']); return key;
  }
  async function dec(path, type) {
    const k = await getKey(); if (!k) throw new Error('鍵がありません');
    const buf = new Uint8Array(await (await fetch(D.base + path)).arrayBuffer());
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.slice(0, 12) }, k, buf.slice(12));
    return type === 'json' ? JSON.parse(new TextDecoder().decode(plain)) : URL.createObjectURL(new Blob([plain], { type }));
  }

  // 鍵があれば、一覧と表紙だけ先に開ける（動画は開いたときに）
  async function start() {
    if (!rawKey() || !D.base || !D.index) return;
    try {
      const list = await dec(D.index, 'json');
      const posters = await Promise.all(list.map(p => dec(p.poster, 'image/jpeg').catch(() => '')));
      priv = list.map((p, i) => ({ ...p, user: APP.me, photos: posters[i] ? [{ src: posters[i] }] : [], refs: [], tags: [], reel: true, locked: true }));
      onReady.forEach(f => f());
    } catch (e) { console.warn('リールを開けませんでした', e); }
  }
  ready = start();

  // 表紙（格子のマス）はその試合の公式画像。開いたときは同じ画像を重ねず、公式投稿の埋め込みを出す
  const leeds = () => (D.leeds || []).map(p => ({ ...p, user: APP.me, photos: p.thumb ? [{ src: p.thumb }] : [], refs: p.refs || [], tags: [] }));

  // 投稿を開いたとき：動画か、公式投稿の埋め込みを、いちばん上に出す
  function decorate(p, el) {
    const post = el.querySelector('.post'); if (!post) return;
    if (p.vid) {
      const old = post.querySelector('.pics'); if (old) old.remove();
      const box = document.createElement('div'); box.className = 'reel-box';
      box.innerHTML = `<video playsinline controls loop preload="none"${p.photos && p.photos[0] ? ` poster="${p.photos[0].src}"` : ''}></video><span class="reel-wait">読み込んでいます…</span>`;
      post.querySelector('.post-hd').after(box);
      const v = box.querySelector('video');
      dec(p.vid, 'video/mp4').then(u => { v.src = u; box.classList.add('ok'); v.play().catch(() => {}); el._stop = (prev => () => { v.pause(); URL.revokeObjectURL(u); prev && prev(); })(el._stop); })
        .catch(() => { box.querySelector('.reel-wait').textContent = 'この端末では開けません（鍵がありません）'; });
    }
    if (p.embeds && p.embeds.length) {
      const pics = post.querySelector('.pics'); if (pics) pics.remove();
      const box = document.createElement('div'); box.className = 'ig-embeds';
      box.innerHTML = p.embeds.map(u => { const m = String(u).match(/instagram\.com\/(p|reel)\/([^/?#]+)/); return m ? `<div class="ig-emb"><iframe src="https://www.instagram.com/${m[1]}/${m[2]}/embed/" loading="lazy" title="Leeds United 公式の投稿" scrolling="no" allowtransparency="true"></iframe></div>` : ''; }).join('');
      post.querySelector('.post-hd').after(box);
    }
  }

  window.WREELS = {
    posts: () => [...priv, ...leeds()],
    decorate,
    onReady: f => { onReady.push(f); if (priv.length) f(); },
    hasKey: () => !!rawKey(),
  };
})();
