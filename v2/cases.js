// 自分タブ「取り組み」：やったことを1つずつ、タップで開くトグルで並べる（これから増やせる）
// 1つ目＝Instagram の保存を Muse で分けて、行きたい場所を地図とルートに（2026-12-21）
(() => {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const CARET = '<svg class="ic" width="18" height="18" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M213.66,101.66l-80,80a8,8,0,0,1-11.32,0l-80-80A8,8,0,0,1,53.66,90.34L128,164.69l74.34-74.35a8,8,0,0,1,11.32,11.32Z"/></svg>';
  const COL = { '旅行・おでかけ': '#2563eb', 'グルメ・お店': '#dc2626', 'サウナ・温泉': '#0d9488', 'お店・イベント': '#9333ea' };
  const VIEWS = { all: [[24.0, 122.5], [45.8, 146.2]], kanto: [[35.15, 138.85], [36.15, 140.45]], hokuriku: [[36.1, 135.9], [37.0, 137.2]] };
  const MAX_STOPS = 4; // スマホのブラウザで開く Google マップのルートは、途中の地点が3つまで（＋目的地で4か所）

  const igData = () => (typeof CASE_IG !== 'undefined' ? CASE_IG : { places: [], overseas: [], cats: [] });
  const embedUrl = u => { const m = String(u).match(/instagram\.com\/(p|reel)\/([^/?#]+)/); return m ? `https://www.instagram.com/${m[1]}/${m[2]}/embed/` : ''; };
  const plainName = n => String(n).replace(/（/g, ' ').replace(/）/g, '').trim();

  // ---------- 取り組み1の中身 ----------
  function igBody() {
    const d = igData(), total = d.cats.reduce((a, c) => a + c[1], 0), max = Math.max(...d.cats.map(c => c[1]), 1);
    const nCat = cat => d.places.filter(p => p[3] === cat).length;
    const steps = [
      ['Muse に頼む', '「Instagram の保存済みを、中身に合わせて分けて」「場所の投稿は地図にして」と頼んだ（頼んだことの要約）'],
      ['保存を全部取ってくる', `保存 264件のうち ${total}件を取得。35件は削除・非公開などで取れなかった`],
      ['中身から分け方を作る', '決まったカテゴリを使わず、実際の分布から15のカテゴリを作った。キャプションが空・あいまいな14件は投稿の中身を確かめてから分けた。振り分けは追加だけで、保存の削除や既存コレクションの変更はしていない'],
      ['場所を地図に', `場所に結びつく44件を抜き出し、「12選」のような投稿はスポットごとに分けて、国内${d.places.length}か所のピンに。海外は${d.overseas.length}件`],
      ['まわる', '行きたい場所を選んで、Google マップのルートで開く（ここは Welcolumn で足した部分）'],
    ];
    return `
      <p class="cs-lead">保存したまま、で終わらせない。Instagram の保存を AI（Muse）で分けて、行きたい場所を地図にし、そのまままわれるルートにした。</p>
      <ol class="cs-steps">${steps.map(([t, s], i) => `<li><b><i>${i + 1}</i>${esc(t)}</b><span>${esc(s)}</span></li>`).join('')}</ol>
      <div class="cs-h">何に興味があるか <small>保存 ${total}件 ・ 取れなかった 35件</small></div>
      <div class="cs-bars">${d.cats.map(([n, c]) => `<div class="cs-bar"><span class="nm">${esc(n)}</span><span class="tr"><i style="width:${(c / max * 100).toFixed(1)}%"></i></span><b>${c}</b></div>`).join('')}</div>
      <div class="cs-h">行きたい場所 <small>${d.places.length}か所 ・ 2本指で広げると近づく</small></div>
      <div class="cs-views" role="group" aria-label="地図の範囲"><button type="button" data-csview="all" class="on">日本全体</button><button type="button" data-csview="kanto">関東</button><button type="button" data-csview="hokuriku">金沢・北陸</button></div>
      <div class="cs-cats">${Object.keys(COL).map(c => `<button type="button" class="on" data-cscat="${esc(c)}" aria-pressed="true"><i style="background:${COL[c]}"></i>${esc(c)} ${nCat(c)}</button>`).join('')}</div>
      <div class="cs-map" aria-label="行きたい場所の地図"><p class="cs-loading">地図を読み込んでいます…</p></div>
      <div class="cs-card" hidden></div>
      <div class="cs-route"><div class="cs-rh"><b>まわるルート</b><small>ピンを押して「ルートに入れる」。${MAX_STOPS}か所まで</small></div>
        <ol class="cs-stops"></ol>
        <div class="cs-rbtns"><a class="btn cs-go" target="_blank" rel="noopener" aria-disabled="true">Google マップで開く</a><button type="button" class="btn ghost cs-clear">選び直す</button></div>
        <p class="cs-rnote">今いる場所から、選んだ順にまわるルートで開きます。</p></div>
      <div class="cs-h">海外 <small>地図の外</small></div>
      <ul class="cs-over">${d.overseas.map(([n, c, ps]) => `<li><b>${esc(n)}</b>（${esc(c)}）${ps.map(([u, url, s]) => `<br><span>${esc(s)}</span> <a href="${esc(url)}" target="_blank" rel="noopener">@${esc(u)}</a>`).join('')}</li>`).join('')}</ul>
      <p class="cs-note">ピンの位置は、投稿の位置情報・住所表記をもとに置いています。市区町村までしか分からない場所は「〇〇付近」として、その中心あたりに置いています。期間限定イベントのピンは開催地を示すもので、今も開催しているとは限りません。地図：© OpenStreetMap contributors</p>`;
  }

  // ---------- 地図（Leaflet：開いたときに読み込む） ----------
  let leafletP = null;
  const loadLeaflet = () => leafletP || (leafletP = new Promise((res, rej) => {
    if (window.L) return res(window.L);
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'; document.head.appendChild(css);
    const s = document.createElement('script'); s.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'; s.onload = () => res(window.L); s.onerror = () => { leafletP = null; rej(new Error('地図を読み込めませんでした')); }; document.head.appendChild(s);
  }));

  function igInit(root) {
    if (root._csDone) { if (root._map) setTimeout(() => root._map.invalidateSize(), 60); return; }
    root._csDone = true;
    const d = igData(), mapEl = root.querySelector('.cs-map'), card = root.querySelector('.cs-card');
    const on = new Set(Object.keys(COL)); let route = []; const markers = [];
    const go = root.querySelector('.cs-go'), stopsEl = root.querySelector('.cs-stops');
    const drawRoute = () => {
      stopsEl.innerHTML = route.length ? route.map((i, k) => `<li><i>${k + 1}</i><span>${esc(d.places[i][0])}</span><button type="button" data-csrm="${i}" aria-label="ルートから外す">×</button></li>`).join('') : '<li class="empty">まだ選んでいません</li>';
      if (route.length) {
        const names = route.map(i => plainName(d.places[i][0])), dest = names[names.length - 1], wps = names.slice(0, -1);
        go.href = 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(dest) + (wps.length ? '&waypoints=' + encodeURIComponent(wps.join('|')) : '');
        go.removeAttribute('aria-disabled');
      } else { go.removeAttribute('href'); go.setAttribute('aria-disabled', 'true'); }
      markers.forEach((m, i) => { const el = m.getElement && m.getElement(); if (!el) return; const k = route.indexOf(i); el.querySelector('.cs-pin').dataset.n = k >= 0 ? k + 1 : ''; el.classList.toggle('in-route', k >= 0); });
      const b = card.querySelector('[data-csadd]'); if (b) { const i = +b.dataset.csadd; b.textContent = route.includes(i) ? 'ルートから外す' : 'ルートに入れる'; b.classList.toggle('ghost', route.includes(i)); }
    };
    const showCard = i => {
      const [n, , , cat, approx, ps] = d.places[i], emb = embedUrl(ps[0] && ps[0][1]);
      card.innerHTML = `<div class="cs-ch"><i style="background:${COL[cat]}"></i><div><b>${esc(n)}</b><small>${esc(cat)}${approx ? ` ・ ${esc(approx)}にピンを置いています` : ''}</small></div><button type="button" class="cs-x" aria-label="閉じる">×</button></div>
        ${emb ? `<div class="cs-emb"><iframe src="${esc(emb)}" loading="lazy" title="${esc(n)} の元の投稿" allowtransparency="true" scrolling="no"></iframe></div>` : ''}
        <ul class="cs-posts">${ps.map(([u, url, s]) => `<li>${esc(s)}<br><a href="${esc(url)}" target="_blank" rel="noopener">@${esc(u)} の投稿を見る</a></li>`).join('')}</ul>
        <button type="button" class="btn" data-csadd="${i}">ルートに入れる</button>`;
      card.hidden = false; drawRoute();
    };
    root.addEventListener('click', e => {
      const v = e.target.closest('[data-csview]'); if (v) { root.querySelectorAll('[data-csview]').forEach(b => b.classList.toggle('on', b === v)); if (root._map) root._map.flyToBounds(VIEWS[v.dataset.csview], { duration: .8 }); return; }
      const c = e.target.closest('[data-cscat]'); if (c) { const k = c.dataset.cscat; if (on.has(k)) on.delete(k); else on.add(k); c.classList.toggle('on', on.has(k)); c.setAttribute('aria-pressed', String(on.has(k)));
        markers.forEach((m, i) => { const vis = on.has(d.places[i][3]); if (root._map) { if (vis) m.addTo(root._map); else m.remove(); } }); drawRoute(); return; }
      if (e.target.closest('.cs-x')) { card.hidden = true; return; }
      const a = e.target.closest('[data-csadd]'); if (a) { const i = +a.dataset.csadd, k = route.indexOf(i);
        if (k >= 0) route.splice(k, 1); else if (route.length >= MAX_STOPS) { alert(`ルートに入れられるのは${MAX_STOPS}か所までです（スマホで開く Google マップの決まり）`); return; } else route.push(i); drawRoute(); return; }
      const rm = e.target.closest('[data-csrm]'); if (rm) { route = route.filter(x => x !== +rm.dataset.csrm); drawRoute(); return; }
      if (e.target.closest('.cs-clear')) { route = []; drawRoute(); return; }
      if (e.target.closest('.cs-go[aria-disabled]')) e.preventDefault();
    });
    drawRoute();
    loadLeaflet().then(L => {
      mapEl.innerHTML = '';
      const map = root._map = L.map(mapEl, { zoomControl: true, attributionControl: true, minZoom: 4, maxZoom: 17, zoomSnap: .25, worldCopyJump: false });
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors' }).addTo(map);
      map.fitBounds(VIEWS.all);
      d.places.forEach((p, i) => {
        const icon = L.divIcon({ className: 'cs-mk', html: `<span class="cs-pin" style="--c:${COL[p[3]]}" data-n=""></span>`, iconSize: [26, 34], iconAnchor: [13, 33] });
        const m = L.marker([p[1], p[2]], { icon, title: p[0], keyboard: true }).addTo(map);
        m.on('click', () => showCard(i)); markers.push(m);
      });
      drawRoute();
    }).catch(err => { mapEl.innerHTML = `<p class="cs-loading">${esc(err.message)}</p>`; });
  }

  // ---------- 取り組みの一覧 ----------
  const CASES = [
    { id: 'ig-map', icon: 'img/case/case-saved-map.png', title: '保存したままにしない', sub: 'Instagram の保存を Muse で分けて、まわれる地図に', date: '2026-12-21', body: igBody, init: igInit },
  ];
  function html() {
    return `<section class="cases" aria-label="取り組み"><div class="h3">取り組み <small>${CASES.length}</small></div>
      ${CASES.map(c => `<div class="case" data-case="${c.id}"><button type="button" class="case-hd" aria-expanded="false" aria-controls="case-${c.id}">
        <span class="case-ic" style="--m:url('${c.icon}')"></span><span class="case-t"><b>${esc(c.title)}</b><small>${esc(c.sub)}</small></span><span class="case-cv">${CARET}</span></button>
        <div class="case-bd" id="case-${c.id}" hidden></div></div>`).join('')}</section>`;
  }
  function init(scope) {
    (scope || document).querySelectorAll('.case').forEach(box => {
      if (box._bound) return; box._bound = true;
      box.querySelector('.case-hd').addEventListener('click', () => {
        const c = CASES.find(x => x.id === box.dataset.case), bd = box.querySelector('.case-bd'), hd = box.querySelector('.case-hd');
        const open = bd.hidden; bd.hidden = !open; hd.setAttribute('aria-expanded', String(open)); box.classList.toggle('open', open);
        if (open) { if (!bd._filled) { bd.innerHTML = c.body(); bd._filled = true; } c.init(bd); }
      });
    });
  }
  window.WCASES = { html, init };
})();
