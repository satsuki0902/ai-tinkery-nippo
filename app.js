/* AI Tinkery 日報サイネージ ── 動き（ふだんは触らなくてよい）
   開き方
   - キオスク（センターのモニタ）： index.html?kiosk=1
   - スマホ版（右上の QR の飛び先）： index.html
   - 投稿ごとの QR の飛び先：        index.html?try=<日報のid>
*/
(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const params = new URLSearchParams(location.search);
  const KIOSK = params.get('kiosk') === '1';
  const SRC = KIOSK ? 'kiosk' : (params.get('src') === 'qr' ? 'qr' : 'phone');
  document.documentElement.classList.add(KIOSK ? 'kiosk' : 'phone');
  if (params.get('shot')) document.documentElement.classList.add('noanim');

  const genreOf = id => GENRES.find(g => g.id === id || g.name === id) || { id, name: id };
  const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const DOW_VAR = ['--sun', '--mon', '--tue', '--wed', '--thu', '--fri', '--sat'];

  // ---------- 日付 ----------
  const parseD = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
  const TODAY = CONFIG.demoToday ? parseD(CONFIG.demoToday) : (() => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); })();
  const nowT = () => CONFIG.demoToday ? new Date(TODAY.getTime() + 19 * 3600e3) : new Date();
  const key = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const md = d => `${d.getMonth() + 1}/${d.getDate()}`;
  const monday = d => { const x = new Date(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const ago = (t, ref = Date.now()) => { const m = Math.max(1, Math.round((ref - new Date(t)) / 60000)); return m < 60 ? `${m}分前` : m < 1440 ? `${Math.round(m / 60)}時間前` : `${Math.round(m / 1440)}日前`; };

  // ---------- データ（共有の置き場があればそこから、なければ data.js） ----------
  const S = { posts: [], byId: {}, stories: [], counts: {}, questions: [], remote: false };
  const RXK = ['like', 'try', 'wow', 'more'];
  const local = {
    get(k, def) { try { return JSON.parse(localStorage.getItem('nippo.' + k)) ?? def; } catch { return def; } },
    set(k, v) { localStorage.setItem('nippo.' + k, JSON.stringify(v)); },
  };
  function setPosts(list) {
    S.posts = list.filter(p => p.date && parseD(p.date) <= TODAY).map(p => ({ ...p, genre: genreOf(p.genre).id }))
      .sort((a, b) => b.date.localeCompare(a.date));
    S.byId = Object.fromEntries(S.posts.map(p => [p.id, p]));
  }
  function applyRemote(j) { setPosts(j.posts || []); S.stories = j.stories || []; S.counts = j.counts || {}; S.questions = j.questions || []; S.remote = true; }
  async function load() {
    if (CONFIG.apiUrl) {
      try {
        const r = await fetch(`${CONFIG.apiUrl}?action=data&t=${Date.now()}`);
        const j = await r.json();
        if (!Array.isArray(j.posts)) throw new Error('形がちがう');
        applyRemote(j); local.set('cache', j);
        return;
      } catch (e) {
        console.warn('共有の置き場を読めませんでした。前に読んだ日報で表示します', e);
        const c = local.get('cache', null);
        if (c && Array.isArray(c.posts)) { applyRemote(c); return; }
      }
    }
    setPosts(POSTS); S.stories = STORIES; S.counts = local.get('rx', {}); S.questions = local.get('questions', []); S.remote = false;
  }
  function send(payload) {
    payload = { ...payload, src: SRC };
    if (CONFIG.apiUrl) {
      return fetch(CONFIG.apiUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload) })
        .then(r => r.json()).catch(e => console.warn('送れませんでした', e));
    }
    // 置き場がないあいだは端末の中に残す
    if (payload.type === 'react') local.set('rx', S.counts);
    if (payload.type === 'question' || payload.type === 'metoo') local.set('questions', S.questions);
    if (payload.type === 'event') { const ev = local.get('events', []); ev.push({ ...payload, at: new Date().toISOString() }); local.set('events', ev.slice(-500)); }
    return Promise.resolve();
  }
  const logEvent = (kind, id = '') => send({ type: 'event', kind, id });

  const rxOf = id => ({ like: 0, try: 0, wow: 0, more: 0, ...(S.counts[id] || {}) });
  const rxTotal = id => RXK.reduce((a, k) => a + (rxOf(id)[k] || 0), 0);
  const RX = [
    { k: 'like', e: '❤️', l: 'いいね' },
    { k: 'try', e: '💡', l: 'やってみたい' },
    { k: 'wow', e: '😮', l: 'へぇ' },
    { k: 'more', e: '🙋', l: 'もっと知りたい' },
  ];

  // ---------- QR ----------
  const base = () => (CONFIG.siteUrl || location.href).split('?')[0].split('#')[0];
  const siteUrl = (q = '') => `${base()}?src=qr${q}`;
  const qrSvg = text => {
    if (typeof qrcode !== 'function') return `<div class="qr-fallback">${esc(text)}</div>`;
    const q = qrcode(0, 'M'); q.addData(text); q.make();
    return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  };
  const refUrl = (p, n) => { const r = (p.refs || []).find(r => r.n === n); return r ? (r.url || (r.line || '').match(/https?:\/\/[^\s,）)]+/)?.[0] || '') : ''; };
  const tryUrl = p => {
    const t = p.tryit || {};
    if (t.type === 'source') return t.url || refUrl(p, t.refN || 1);
    if (t.type === 'site') return siteUrl(`&post=${encodeURIComponent(p.id)}`);
    return siteUrl(`&try=${encodeURIComponent(p.id)}`);
  };
  const APP = {
    claude: { name: 'Claude', url: q => `https://claude.ai/new?q=${encodeURIComponent(q)}` },
    chatgpt: { name: 'ChatGPT', url: q => `https://chatgpt.com/?q=${encodeURIComponent(q)}` },
    gemini: { name: 'Gemini', url: () => 'https://gemini.google.com/app' },
  };

  // ---------- 小物 ----------
  const toast = msg => { const t = $('#toast'); if (!t) return; t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 1800); };
  const chip = g => `<span class="chip g-${esc(g)}">${esc(genreOf(g).name)}</span>`;
  const renderText = s => String(s || '').split(/\n{2,}/).map(par => `<p>${esc(par).replace(/\[(\d+)\]/g, '<sup class="ref" data-n="$1">$1)</sup>').replace(/\n/g, '<br>')}</p>`).join('');
  const refLine = r => {
    if (r.line) return `<b>${r.n})</b>${esc(r.line.replace(/^\s*\d+\)\s*/, ''))}`;
    const parts = [esc(r.source), esc(r.title)];
    if (r.page) parts.push(esc(r.page));
    parts.push(r.url ? esc(r.url) : '<span class="todo">URL要確認</span>');
    return `<b>${r.n})</b>${parts.join(', ')} （参照日：${r.accessed ? esc(r.accessed) : '<span class="todo">要確認</span>'}）`;
  };
  const thumb = p => p.photos?.[0]?.src || '';
  const carouselArrows = () => `<button class="arrow hc-arrow l" data-dir="-1">‹</button><button class="arrow hc-arrow r" data-dir="1">›</button>`;
  const wireCarousel = (wrap, strip, dotsEl) => {
    const step = () => (strip.firstElementChild?.getBoundingClientRect().width || strip.clientWidth) + parseFloat(getComputedStyle(strip).columnGap || 0);
    $$('.hc-arrow', wrap).forEach(b => b.onclick = e => { e.stopPropagation(); strip.scrollBy({ left: step() * +b.dataset.dir, behavior: 'smooth' }); });
    if (dotsEl) strip.addEventListener('scroll', () => {
      const i = Math.round(strip.scrollLeft / step());
      $$('i', dotsEl).forEach((d, j) => d.classList.toggle('on', j === Math.min(i, dotsEl.children.length - 1)));
    }, { passive: true });
  };

  // ========== 今週 ==========
  function renderHome() {
    const keepIdx = renderHome.idx || 0;
    const thisMon = monday(TODAY);
    const weekKeys = new Set(S.posts.map(p => key(monday(parseD(p.date)))));
    weekKeys.add(key(thisMon));
    const weeks = [...weekKeys].sort().reverse().map(parseD);
    const label = w => { const n = Math.round((thisMon - w) / (7 * 864e5)); return n === 0 ? '今週' : n === 1 ? '先週' : `${n}週前`; };

    const v = $('#view-home');
    v.innerHTML = `
      <div class="weekbar">
        <div class="wk" id="wkLabel"></div>
        <div class="wk-nav"><span class="swipe-hint">← スワイプで過去の日報</span>
          <button class="arrow" id="wkNewer" aria-label="新しい週">‹</button><button class="arrow" id="wkOlder" aria-label="過去の週">›</button></div>
      </div>
      <div class="weeks" id="weeks">${weeks.map(weekHtml).join('')}</div>
      <div class="wk-dots" id="wkDots">${weeks.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>`;

    const strip = $('#weeks', v);
    const setLabel = () => {
      const i = Math.min(weeks.length - 1, Math.round(strip.scrollLeft / (strip.clientWidth || 1)));
      renderHome.idx = i;
      const w = weeks[i];
      $('#wkLabel').innerHTML = `${label(w)}<small>${md(w)}（月）〜 ${md(addDays(w, 6))}（日）</small>`;
      $$('#wkDots i').forEach((d, j) => d.classList.toggle('on', j === i));
      $('#wkNewer').disabled = i === 0; $('#wkOlder').disabled = i === weeks.length - 1;
    };
    strip.addEventListener('scroll', setLabel, { passive: true });
    $('#wkNewer').onclick = () => strip.scrollBy({ left: -strip.clientWidth, behavior: 'smooth' });
    $('#wkOlder').onclick = () => strip.scrollBy({ left: strip.clientWidth, behavior: 'smooth' });
    if (keepIdx) strip.scrollLeft = keepIdx * strip.clientWidth;
    setLabel();
    renderHome.reset = () => { strip.scrollTo({ left: 0 }); $$('.week', strip).forEach(w => w.scrollTop = 0); setLabel(); };
  }
  function weekHtml(mon) {
    let html = '';
    for (let i = 0; i < 7; i++) {
      const d = addDays(mon, i), k = key(d), dow = d.getDay();
      const ps = S.posts.filter(p => p.date === k);
      const isToday = k === key(TODAY), future = d > TODAY;
      const body = ps.length
        ? `<div class="day-posts ${ps.length > 1 ? 'multi' : ''}">${ps.map(p => `
            <button class="pcard" data-post="${esc(p.id)}">
              <img src="${esc(thumb(p))}" alt="">
              <div class="pt"><div class="tt">${esc(p.title)}</div>${chip(p.genre)}${rxOf(p.id).like ? `<span class="rx-mini">❤️ ${rxOf(p.id).like}</span>` : ''}</div>
              <span class="chev">›</span>
            </button>`).join('')}</div>`
        : `<div class="day-empty">${future ? 'これから' : isToday ? '今日はまだ書いていません' : 'おやすみ'}</div>`;
      html += `<div class="day ${isToday ? 'today' : ''} ${future ? 'future' : ''} ${ps.length ? '' : 'rest'}">
          <div class="day-tile" style="background:var(${DOW_VAR[dow]})"><span class="dw">${DOW[dow]}</span><span class="dd">${md(d)}</span></div>${body}</div>`;
    }
    return `<div class="week">${html}</div>`;
  }

  // ========== ジャンル ==========
  function renderGenre() {
    const of = g => S.posts.filter(p => p.genre === g);
    const news = of('news');
    const tile = p => `<button class="tile" data-post="${esc(p.id)}"><img src="${esc(thumb(p))}" alt=""><span class="badge">${md(parseD(p.date))}</span><span class="cap">${esc(p.title)}</span></button>`;
    const phTiles = g => (g.upcoming || []).map(u => `<div class="tile placeholder"><div class="ph">書く予定<br>${esc(u)}</div></div>`).join('');
    const dots = n => `<div class="dots">${Array.from({ length: Math.max(1, n) }, (_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>`;

    const levels = GENRES.filter(g => g.kind === 'level').map(g => {
      const ps = of(g.id); const n = ps.length + (g.upcoming || []).length;
      return `<div class="gcard lcard">
        <button class="ghead" data-genre="${g.id}" style="width:100%"><h2><span class="numc" style="background:${g.color}">${g.num}</span>${esc(g.name)}</h2><span class="more">›</span></button>
        <div class="lsub">${esc(g.sub)}</div>
        <div class="hcarousel"><div class="hstrip">${ps.map(tile).join('')}${phTiles(g)}</div></div>${dots(n)}</div>`;
    }).join('');

    const cross = GENRES.filter(g => g.kind === 'cross').map(g => {
      const ps = of(g.id); const n = ps.length + (g.upcoming || []).length;
      return `<div class="gcard xcard">
        <button class="ghead" data-genre="${g.id}" style="width:100%"><h2><span class="xicon">${g.icon}</span>${esc(g.name)}<small>シリーズ</small></h2><span class="more">もっと見る ›</span></button>
        <div class="lsub">${esc(g.desc)}</div>
        <div class="hcarousel">${n > 2 ? carouselArrows() : ''}<div class="hstrip">${ps.map(tile).join('')}${phTiles(g)}</div></div>${dots(n)}</div>`;
    }).join('');

    const series = GENRES.filter(g => g.kind === 'series').map(g => {
      const ps = of(g.id);
      return `<div class="gcard scard s-${g.id}">
        <button data-genre="${g.id}" style="text-align:left;width:100%">
          <div class="sicon">${g.icon}</div>
          <h3>${esc(g.name)}<small>シリーズ</small></h3>
          <p>${esc(g.desc)}</p></button>
        <div class="hcarousel">${ps.length > 1 ? carouselArrows() : ''}<div class="hstrip">${ps.length ? ps.map(tile).join('') : '<div class="tile placeholder"><div class="ph">まだありません</div></div>'}</div></div>${dots(ps.length)}</div>`;
    }).join('');

    $('#view-genre').innerHTML = `<div class="scroll"><div class="stack">
      <div class="gcard">
        <button class="ghead" data-genre="news" style="width:100%"><h2>📣 歴史・ニュース</h2><span class="more">もっと見る ›</span></button>
        <div class="hcarousel">${carouselArrows()}<div class="hstrip">
          ${news.map((p, i) => `<button class="news-card" data-post="${esc(p.id)}"><img src="${esc(thumb(p))}" alt=""><span class="badge ${i ? '' : 'new'}">${i ? md(parseD(p.date)) : '最新'}</span><span class="cap">${esc(p.title)}</span></button>`).join('')}
          ${(genreOf('news').upcoming || []).map(u => `<div class="news-card placeholder"><div class="ph">書く予定<br>${esc(u)}</div></div>`).join('')}
        </div></div>
      </div>
      ${cross}
      <div class="levels">${levels}</div>
      <div class="series">${series}</div>
      <div class="gcard ask-banner"><span class="ic">📝</span><div class="tx"><b>書いて欲しい日報や投稿を受け付けています 👋</b><span>AIや日報に関する疑問を、みんなでシェアしませんか？</span></div><button class="btn" data-tabgo="ask">投稿する ›</button></div>
    </div></div>`;
    $$('#view-genre .hcarousel').forEach(w => wireCarousel(w, $('.hstrip', w), w.nextElementSibling?.classList.contains('dots') ? w.nextElementSibling : null));
  }

  function openGenreList(gid) {
    const g = genreOf(gid);
    const ps = S.posts.filter(p => p.genre === g.id);
    return openSheet(`
      <div class="sbar"><button class="back" data-close>‹ 戻る</button><span></span></div>
      <div class="scroll"><div class="d-title">${esc(g.name)}${g.kind === 'series' || g.kind === 'cross' ? ' シリーズ' : ''}</div>
      <div class="d-meta" style="margin-bottom:.6rem">${esc(g.sub || g.desc || '')}</div>
      <div class="stack">${ps.map(p => `<button class="pcard" data-post="${esc(p.id)}"><img src="${esc(thumb(p))}" alt=""><div class="pt"><div class="tt">${esc(p.title)}</div><span class="chip">${md(parseD(p.date))}</span></div><span class="chev">›</span></button>`).join('') || '<div class="empty">まだありません</div>'}
      ${(g.upcoming || []).map(u => `<div class="day-empty" style="min-height:3rem">書く予定：${esc(u)}</div>`).join('')}</div></div>`);
  }

  // ========== 日報の詳細 ==========
  function openPost(id) {
    const p = S.byId[id]; if (!p) return;
    const g = genreOf(p.genre);
    const tryLabel = { source: '情報源を開く', site: 'スマホで見る' }[p.tryit?.type] || '試してみる';
    const sh = openSheet(`
      <div class="sbar"><button class="back" data-close>‹ 戻る</button><span class="likes" id="likeTop">❤️ ${rxOf(p.id).like}</span></div>
      <div class="scroll">
        <div class="d-title">${esc(p.title)}</div>
        <div class="d-meta">${chip(p.genre)}${g.kind === 'series' || g.kind === 'cross' ? '<span>シリーズ</span>' : ''}<span>${md(parseD(p.date))}（${'日月火水木金土'[parseD(p.date).getDay()]}）</span></div>
        <div class="gallery">${p.photos.length > 1 ? carouselArrows() : ''}
          <div class="gstrip">${p.photos.map(ph => `<figure><img src="${esc(ph.src)}" alt="">${ph.credit ? `<figcaption>${esc(ph.credit)}</figcaption>` : ''}</figure>`).join('')}</div>
        </div>
        ${p.photos.length > 1 ? `<div class="dots" id="gdots">${p.photos.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>` : ''}
        <div class="d-text" id="dText"></div>
        <div class="tags">${(p.tags || []).map(t => `<span>#${esc(t)}</span>`).join('')}</div>
        <div id="dRefs"></div>
      </div>
      <div class="d-foot">
        <div class="rx">${RX.map(r => `<button data-rx="${r.k}"><span class="e">${r.e}</span><span class="n">${rxOf(p.id)[r.k]}</span><span class="l">${r.l}</span></button>`).join('')}</div>
        ${p.tryit && p.tryit.type ? (KIOSK
          ? `<button class="btn try-btn" id="tryBtn"><span class="qi">▣</span><span>スマホで<br>${tryLabel}</span></button>`
          : `<button class="btn try-btn" id="tryBtn"><span>${p.tryit.type === 'source' ? '情報源を<br>開く' : 'いま<br>試してみる'}</span></button>`) : ''}
      </div>`);

    const strip = $('.gstrip', sh);
    let cur = -1;
    const showPhoto = i => {
      if (i === cur) return; cur = i;
      const ph = p.photos[i] || {};
      $('#dText', sh).innerHTML = renderText(ph.text || p.text);
      const refs = (p.refs || []).filter(r => !ph.refs || !ph.refs.length || ph.refs.includes(r.n));
      $('#dRefs', sh).innerHTML = refs.length ? `<div class="refs"><h4>📖 参考文献${p.photos.length > 1 ? `<small>${i + 1}枚目の写真に関わる文献</small>` : ''}</h4><ol>${refs.map(r => `<li data-n="${r.n}">${refLine(r)}</li>`).join('')}</ol></div>` : '';
      $$('#gdots i', sh).forEach((d, j) => d.classList.toggle('on', j === i));
    };
    showPhoto(0);
    strip.addEventListener('scroll', () => showPhoto(Math.round(strip.scrollLeft / strip.clientWidth)), { passive: true });
    wireCarousel($('.gallery', sh), strip, null);
    logEvent('open', p.id);

    sh.addEventListener('click', e => {
      const s = e.target.closest('sup.ref');
      if (s) { const li = $(`#dRefs li[data-n="${s.dataset.n}"]`, sh); if (li) { li.scrollIntoView({ behavior: 'smooth', block: 'center' }); li.classList.remove('flash'); void li.offsetWidth; li.classList.add('flash'); setTimeout(() => li.classList.remove('flash'), 1600); } }
      const b = e.target.closest('[data-rx]');
      if (b) {
        if (b.dataset.lock) return; b.dataset.lock = 1; setTimeout(() => delete b.dataset.lock, 700);
        const k = b.dataset.rx;
        S.counts[p.id] = rxOf(p.id); S.counts[p.id][k]++;
        send({ type: 'react', id: p.id, kind: k });
        $('.n', b).textContent = S.counts[p.id][k]; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
        const f = document.createElement('span'); f.className = 'plus1'; f.textContent = '+1'; b.appendChild(f); setTimeout(() => f.remove(), 700);
        $('#likeTop', sh).textContent = `❤️ ${rxOf(p.id).like}`;
        renderHome();
      }
      if (e.target.closest('#tryBtn')) {
        if (KIOSK) openTryQr(p);
        else if (p.tryit.type === 'source') { logEvent('source_open', p.id); location.href = tryUrl(p); }
        else if (APP[p.tryit.type]) location.href = `${base()}?try=${encodeURIComponent(p.id)}${SRC === 'qr' ? '&src=qr' : ''}`;
      }
    });
  }

  function openTryQr(p) {
    const t = p.tryit, url = tryUrl(p);
    const head = t.type === 'source' ? { ttl: '情報源をスマホで開く', sub: 'スマホのカメラで読み取ると、この日報の元になった記事が開きます。' }
      : t.type === 'site' ? { ttl: 'スマホで日報を見る', sub: 'スマホのカメラで読み取ると、この日報がスマホで開きます。' }
      : { ttl: `${APP[t.type].name} で試してみる`, sub: `スマホのカメラで読み取ると、下のプロンプトをコピーして ${APP[t.type].name} を開けるページに進みます。` };
    logEvent('qr_show', p.id);
    openSheet(`<div class="qr-card">
      <div class="ttl">${esc(head.ttl)}</div><div class="sub">${esc(head.sub)}</div>
      <div class="qr-big">${url ? qrSvg(url) : '<div class="qr-fallback">リンクは準備中です</div>'}</div>
      ${t.prompt ? `<div class="prompt"><b>プロンプト</b>${esc(t.prompt)}</div>` : ''}
      <button class="btn ghost" data-close>閉じる</button></div>`, true);
  }

  function openMainQr() {
    logEvent('qr_show_main');
    openSheet(`<div class="qr-card">
      <div class="ttl">スマホで日報を見る</div>
      <div class="sub">読み取ると、この日報のスマホ版が開きます。<br>リアクションや質問も、スマホから送れます。</div>
      <div class="qr-big">${qrSvg(siteUrl())}</div>
      <button class="btn ghost" data-close>閉じる</button></div>`, true);
  }

  // ========== 質問箱 ==========
  function renderAsk() {
    const keep = $('#askText')?.value || '';
    const qs = S.questions.filter(q => q.show !== false);
    $('#view-ask').innerHTML = `<div class="scroll">
      <div class="ask-hero"><h2>質問してみよう！</h2><p>書いて欲しい日報や、AIについて知りたいことを受け付けています 👋</p></div>
      <textarea id="askText" maxlength="200" placeholder="どんなことでも気軽にどうぞ…（名前は書かなくてOK）"></textarea>
      <div class="ask-row"><span class="cnt" id="askCnt">0 / 200</span><button class="btn" id="askSend">✈︎ 投稿する</button></div>
      <div class="qhead">💬 みんなの質問</div>
      <div class="stack">${qs.length ? qs.slice().reverse().map(q => `
        <div class="qitem"><div class="qt">${esc(q.text)}</div>
        <div class="qm"><span>${ago(q.at)}</span><button class="metoo" data-metoo="${esc(q.qid)}">🙋 わたしも知りたい ${q.metoo || 0}</button></div></div>`).join('') : '<div class="empty">まだ質問はありません。最初の1件をどうぞ！</div>'}</div>
    </div>`;
    const ta = $('#askText'); ta.value = keep;
    ta.oninput = () => $('#askCnt').textContent = `${ta.value.length} / 200`; ta.oninput();
    $('#askSend').onclick = () => {
      const text = ta.value.trim(); if (!text) { toast('質問を書いてから投稿してね'); return; }
      const q = { qid: `q${Date.now()}${Math.random().toString(36).slice(2, 6)}`, text, at: new Date().toISOString(), metoo: 0, show: true };
      S.questions.push(q); send({ type: 'question', qid: q.qid, text });
      ta.value = ''; renderAsk(); toast('投稿しました。ありがとう！');
    };
    $$('[data-metoo]').forEach(b => b.onclick = () => {
      if (b.dataset.lock) return; b.dataset.lock = 1;
      const q = S.questions.find(x => x.qid === b.dataset.metoo); if (!q) return;
      q.metoo = (q.metoo || 0) + 1; send({ type: 'metoo', qid: q.qid });
      b.textContent = `🙋 わたしも知りたい ${q.metoo}`;
    });
  }

  // ========== いまのTinkery ==========
  const liveStories = () => S.stories.filter(s => (nowT() - new Date(s.at)) < 24 * 3600e3 && new Date(s.at) <= nowT()).sort((a, b) => String(b.at).localeCompare(String(a.at)));
  function renderMore() {
    const ss = liveStories();
    $('#view-more').innerHTML = `<div class="scroll">
      <div class="more-hero"><h2>Tinkeryの今を<br>リアルタイムで！</h2><p>24時間で消える、いまの様子です。</p></div>
      <div class="stack">
        ${ss.length ? ss.map(s => `<div class="gcard story"><div class="sh">⚡ いまのTinkery<span class="ago">${ago(s.at, nowT())}</span></div><div class="st">${esc(s.text)}</div>${s.photo ? `<img src="${esc(s.photo)}" alt="">` : ''}</div>`).join('') : '<div class="empty">いまの投稿はありません</div>'}
        ${KIOSK ? `<div class="gcard acct"><div class="qr-box">${qrSvg(siteUrl())}</div>
          <div><b>スマホでもチェック！</b><span>QRコードを読み取ると、この日報のスマホ版が開きます。<br>リアクションや質問も、スマホから送れます。</span></div></div>` : ''}
      </div></div>`;
    $('#liveBtn').hidden = !ss.length;
  }

  // ========== シート ==========
  function openSheet(html, modal = false) {
    const el = document.createElement('div');
    el.className = 'sheet' + (modal ? ' modal' : '');
    el.innerHTML = html;
    el.addEventListener('click', e => { if (e.target.closest('[data-close]') || (modal && e.target === el)) el.remove(); });
    $('#sheets').appendChild(el);
    return el;
  }
  const closeAll = () => $('#sheets').innerHTML = '';

  // ========== タブ ==========
  function go(tab) {
    $$('.tabbar button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    $$('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + tab));
    $('#pageTitle').textContent = { home: 'AIのあれこれ日報！', genre: 'ジャンルで探す', ask: '質問箱', more: 'いまのTinkery' }[tab];
  }
  const renderAll = () => { renderHome(); renderGenre(); renderAsk(); renderMore(); };

  // ========== スマホで試す（投稿ごとの QR の飛び先） ==========
  function phoneTry(id) {
    const p = S.byId[id]; const t = p?.tryit;
    if (!p || !t || !APP[t.type]) return false;
    const a = APP[t.type];
    if (SRC === 'qr') logEvent('qr_try', p.id);
    document.body.innerHTML = `<div id="app"><div class="phone-try">
      <div class="kicker"><span class="spark">✳︎</span> AI Tinkery の日報から</div>
      <h2>${esc(p.title)}</h2>
      <img src="${esc(thumb(p))}" alt="">
      <h2 style="font-size:.85rem">${esc(a.name)} で試してみよう</h2>
      <div class="prompt" id="pr">${esc(t.prompt)}</div>
      <div class="apps">
        <button class="btn" id="goApp">プロンプトをコピーして ${esc(a.name)} を開く</button>
        <button class="btn ghost" id="copyOnly">コピーだけする</button>
        <button class="btn ghost" id="tried">✅ 試してみた！</button>
        <a class="btn ghost" href="${esc(base())}?post=${encodeURIComponent(p.id)}">日報を読む</a>
      </div>
      <p class="hint">${esc(a.name)} が開いたら、入力欄に貼り付けて送ってください。<br>（プロンプトが最初から入っていることもあります）<br>試したら「試してみた！」を押してもらえると、うれしいです。</p>
    </div><div id="toast"></div></div>`;
    const copy = async () => { try { await navigator.clipboard.writeText(t.prompt); toast('コピーしました'); return true; } catch { toast('長押しでコピーしてください'); return false; } };
    $('#copyOnly').onclick = () => { copy(); logEvent('copy', p.id); };
    $('#goApp').onclick = async () => { await copy(); logEvent('app_open', p.id); setTimeout(() => location.href = a.url(t.prompt), 400); };
    $('#tried').onclick = e => { if (e.currentTarget.dataset.done) return; e.currentTarget.dataset.done = 1; logEvent('tried', p.id); e.currentTarget.textContent = '✅ ありがとう！'; toast('記録しました'); };
    return true;
  }

  // ========== はじめる ==========
  (async () => {
    if (!KIOSK) $('#mainQrBtn')?.remove();
    // 前に読んだ日報があれば、まずそれで表示して、うしろで新しいものを読む（読み込み中に画面が空にならないように）
    const cached = CONFIG.apiUrl ? local.get('cache', null) : null;
    if (cached && Array.isArray(cached.posts)) applyRemote(cached);
    else if (CONFIG.apiUrl) $('#view-home').innerHTML = '<div class="empty" style="padding-top:6rem">日報を読み込んでいます…</div>';
    const fresh = load();
    if (!cached) await fresh;
    if (params.get('try')) { if (!S.byId[params.get('try')]) await fresh; if (phoneTry(params.get('try'))) return; }

    renderAll();
    fresh.then(() => { if (cached) renderAll(); });
    if (KIOSK) { $('#mainQrMini').innerHTML = qrSvg(siteUrl()); $('#mainQrBtn').onclick = openMainQr; }
    else { if (SRC === 'qr' && !params.get('post')) logEvent('qr_main'); }
    $('#liveBtn').onclick = () => go('more');
    $$('.tabbar button').forEach(b => b.onclick = () => go(b.dataset.tab));
    document.addEventListener('click', e => {
      const pc = e.target.closest('[data-post]'); if (pc) { openPost(pc.dataset.post); return; }
      const gc = e.target.closest('[data-genre]'); if (gc) { openGenreList(gc.dataset.genre); return; }
      const tg = e.target.closest('[data-tabgo]'); if (tg) { closeAll(); go(tg.dataset.tabgo); }
    });
    if (params.get('post')) { if (SRC === 'qr') logEvent('qr_post', params.get('post')); openPost(params.get('post')); }
    if (params.get('tab')) go(params.get('tab'));
    if (params.get('genrelist')) openGenreList(params.get('genrelist'));
    if (params.get('qr') && S.byId[params.get('qr')]) openTryQr(S.byId[params.get('qr')]);
    if (params.get('mainqr')) openMainQr();

    if (KIOSK) {
      // しばらくさわられなかったら、今週のホームに戻す
      if (CONFIG.idleSeconds > 0 && !params.get('noidle')) {
        let timer;
        const arm = () => { clearTimeout(timer); timer = setTimeout(() => { closeAll(); go('home'); renderHome.reset?.(); }, CONFIG.idleSeconds * 1000); };
        ['pointerdown', 'keydown', 'scroll'].forEach(ev => document.addEventListener(ev, arm, { passive: true, capture: true }));
        arm();
      }
      // 新しい日報・スマホからのリアクションを読み直す（だれかが見ている最中は、画面を作り直さない）
      if (CONFIG.apiUrl && CONFIG.refreshSeconds > 0) setInterval(async () => {
        if ($('#sheets').children.length || document.activeElement?.id === 'askText') return;
        await load(); renderAll();
      }, CONFIG.refreshSeconds * 1000);
    }
  })();
  window.__nippo = { S, go };
})();
