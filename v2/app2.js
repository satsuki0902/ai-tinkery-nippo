(() => {
  // ========== 道具 ==========
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const local = {
    get(k, d) { try { const v = localStorage.getItem('v2.' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem('v2.' + k, JSON.stringify(v)); return true; } catch { return false; } },
  };
  const params = new URLSearchParams(location.search);
  const FX = (window.WFX && !params.get('offline')) ? window.WFX : {}; // 動きの部品（fx.js）。無くても、これまでどおり動く
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const TODAY = new Date(); TODAY.setHours(0, 0, 0, 0);
  const TODAY_S = ymd(TODAY);
  const daysAgo = n => { const d = new Date(TODAY); d.setDate(d.getDate() - n); return ymd(d); };
  const md = s => { const d = parseD(s); return `${d.getMonth() + 1}/${d.getDate()}`; };
  const WD = ['日', '月', '火', '水', '木', '金', '土'];
  const WDE = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  const when = p => p.date === TODAY_S ? (p.time ? `今日 ${p.time}` : '今日') : p.date === daysAgo(1) ? '昨日' : `${md(p.date)}（${WD[parseD(p.date).getDay()]}）`;
  // 投稿日（予約）：日付と時刻が「いま」より先なら予約。公開前は本人にだけ見える
  const stamp = p => `${p.date}T${p.time || '00:00'}`;
  const nowStamp = () => { const n = new Date(); return `${ymd(n)}T${pad(n.getHours())}:${pad(n.getMinutes())}`; };
  const isSched = p => stamp(p) > nowStamp();
  const whenFull = p => `${md(p.date)}（${WD[parseD(p.date).getDay()]}）${p.time ? ' ' + p.time : ''}`;
  const toast = (t, top) => { const el = $('#toast'); el.textContent = t; el.classList.toggle('up', !!top); el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => el.hidden = true, 2200); };

  // ========== 状態 ==========
  const S = {
    posts: [], byId: {}, counts: {}, questions: [],
    channels: (() => {
      const cp = c => ({ ...c, series: (c.series || []).map(x => ({ ...x })) });
      const st = local.get('channels2', null); if (!st) return CHANNELS.map(cp);
      const v10 = list => { // vol.0.10：メインを AI の5本に。古い「AI」「独り言」は外し、5本を自分のチャネルの先頭に入れる
        const out = list.filter(c => !(c.owner === APP.me && (c.id === 'ai' || c.id === 'hitori')));
        const add = CHANNELS.filter(d => d.id.startsWith('ai-') && !out.some(c => c.id === d.id)).map(cp);
        const k = out.findIndex(c => c.owner === APP.me); out.splice(k < 0 ? 0 : k, 0, ...add);
        return v11(out); };
      const v11 = list => { // vol.0.11：メイン5本の名前・サブタイトル・書体・写真を Satsuki の決めたものに
        const out = list.map(c => { const d = CHANNELS.find(x => x.id === c.id && x.id.startsWith('ai-')); return d ? { ...c, name: d.name, sub: d.sub, font: d.font, photo: d.photo } : c; });
        local.set('channels2', out); local.set('chver', 11); return v12(out); };
      const v12 = list => { // vol.0.12：企画系の背表紙を Adventures に（Satsuki の決定。本人が自分で変えた名前は残す）
        const out = list.map(c => c.id === 'kikaku' && (!c.en || c.en === 'Projects') ? { ...c, en: 'Adventures' } : c);
        local.set('channels2', out); local.set('chver', 12); return v13(out); };
      const v13 = list => { // 2026-12-21：特化型のサブチャンネル（神社仏閣・ラーメン・水族館…）を足す。足すのは一度だけ（あとで本人が消したものは戻さない）
        const out = [...list]; let k = out.map(c => c.owner).lastIndexOf(APP.me);
        CHANNELS.filter(d => d.added === '2026-12-21' && !out.some(c => c.id === d.id)).forEach(d => out.splice(++k, 0, cp(d)));
        local.set('channels2', out); local.set('chver', 13); return out; };
      if (local.get('chver', 0) >= 13) return st;
      if (local.get('chver', 0) >= 12) return v13(st);
      if (local.get('chver', 0) >= 11) return v12(st);
      if (local.get('chver', 0) >= 10) return v11(st);
      if (local.get('chver', 0) >= 9) return v10(st);
      // vol.0.9：置き場（tier）・英語名・サブタイトルを足し、独り言・その他を入れる。本人が直した写真・名前・シリーズは残す
      const out = st.map(c => { const d = CHANNELS.find(x => x.id === c.id); return d ? { ...c, en: c.en || d.en, sub: c.sub || d.sub, tier: d.tier } : { ...c, tier: c.tier || (c.star !== false ? 'main' : 'off') }; });
      CHANNELS.forEach((d, i) => { if (!out.some(c => c.id === d.id)) { const k = out.findIndex(c => c.id === (CHANNELS[i - 1] || {}).id); out.splice(k + 1, 0, cp(d)); } });
      return v10(out);
    })(),
    seen: local.get('seen', {}), rx: local.get('rx', {}),
    dms: local.get('dms', null) || SAMPLE_DMS.map(t => ({ ...t, msgs: t.msgs.map(m => ({ ...m, date: daysAgo(m.d) })) })),
    dmRead: local.get('dmRead', {}),
    tab: 'home',
  };
  const ME = APP.me;
  const userOf = id => USERS.find(u => u.id === id) || { id, name: id, color: '#98a0bd', initial: '?' };
  const chOf = id => S.channels.find(c => c.id === id) || S.channels.find(c => (c.series || []).some(x => x.id === id)) || { id, name: '日報', icon: '📝', grad: ['#98a0bd', '#6b7394'], series: [] };
  // シリーズ：チャネルの中の切り口（例：AI ＞ 歴史・ニュース）。日報は channel と series を持つ
  const serIdx = () => { const m = {}; S.channels.forEach(c => { (c.genres || []).forEach(g => { m[g] = c.id; }); (c.series || []).forEach(x => { m[x.id] = c.id; }); }); return m; };
  const serOf = p => (chOf(p.channel).series || []).find(x => x.id === p.series) || null;
  const chLabel = p => { const c = chOf(p.channel), x = serOf(p); return `${esc(c.name)}${x ? ' ・ ' + esc(x.name) : ''}`; };
  const tierOf = c => c.tier || (c.star !== false ? 'main' : 'off');
  const grad = c => `linear-gradient(160deg,${c.grad[0]},${c.grad[1]})`;
  // アイコン：Phosphor Icons（MIT License, Copyright (c) 2023 Phosphor Icons）。普段は線、選択中は塗り
  const ICONS2 = {
    'trash': 'M216,48H176V40a24,24,0,0,0-24-24H104A24,24,0,0,0,80,40v8H40a8,8,0,0,0,0,16h8V208a16,16,0,0,0,16,16H192a16,16,0,0,0,16-16V64h8a8,8,0,0,0,0-16ZM96,40a8,8,0,0,1,8-8h48a8,8,0,0,1,8,8v8H96Zm96,168H64V64H192ZM112,104v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Zm48,0v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Z',
    'microphone': 'M128,176a48.05,48.05,0,0,0,48-48V64a48,48,0,0,0-96,0v64A48.05,48.05,0,0,0,128,176ZM96,64a32,32,0,0,1,64,0v64a32,32,0,0,1-64,0Zm40,143.6V240a8,8,0,0,1-16,0V207.6A80.11,80.11,0,0,1,48,128a8,8,0,0,1,16,0,64,64,0,0,0,128,0,8,8,0,0,1,16,0A80.11,80.11,0,0,1,136,207.6Z',
    'microphone-fill': 'M80,128V64a48,48,0,0,1,96,0v64a48,48,0,0,1-96,0Zm128,0a8,8,0,0,0-16,0,64,64,0,0,1-128,0,8,8,0,0,0-16,0,80.11,80.11,0,0,0,72,79.6V240a8,8,0,0,0,16,0V207.6A80.11,80.11,0,0,0,208,128Z',
    'camera': 'M208,56H180.28L166.65,35.56A8,8,0,0,0,160,32H96a8,8,0,0,0-6.65,3.56L75.71,56H48A24,24,0,0,0,24,80V192a24,24,0,0,0,24,24H208a24,24,0,0,0,24-24V80A24,24,0,0,0,208,56Zm8,136a8,8,0,0,1-8,8H48a8,8,0,0,1-8-8V80a8,8,0,0,1,8-8H80a8,8,0,0,0,6.66-3.56L100.28,48h55.43l13.63,20.44A8,8,0,0,0,176,72h32a8,8,0,0,1,8,8ZM128,88a44,44,0,1,0,44,44A44.05,44.05,0,0,0,128,88Zm0,72a28,28,0,1,1,28-28A28,28,0,0,1,128,160Z',
    'list': 'M224,128a8,8,0,0,1-8,8H40a8,8,0,0,1,0-16H216A8,8,0,0,1,224,128ZM40,72H216a8,8,0,0,0,0-16H40a8,8,0,0,0,0,16ZM216,184H40a8,8,0,0,0,0,16H216a8,8,0,0,0,0-16Z',
    'reel': 'M72,24H184a32,32,0,0,1,32,32V200a32,32,0,0,1-32,32H72a32,32,0,0,1-32-32V56A32,32,0,0,1,72,24ZM72,40A16,16,0,0,0,56,56V200a16,16,0,0,0,16,16H184a16,16,0,0,0,16-16V56a16,16,0,0,0-16-16ZM108,92l60,36-60,36Z',
    'user': 'M230.92,212c-15.23-26.33-38.7-45.21-66.09-54.16a72,72,0,1,0-73.66,0C63.78,166.78,40.31,185.66,25.08,212a8,8,0,1,0,13.85,8c18.84-32.56,52.14-52,89.07-52s70.23,19.44,89.07,52a8,8,0,1,0,13.85-8ZM72,96a56,56,0,1,1,56,56A56.06,56.06,0,0,1,72,96Z',
    'user-fill': 'M230.93,220a8,8,0,0,1-6.93,4H32a8,8,0,0,1-6.92-12c15.23-26.33,38.7-45.21,66.09-54.16a72,72,0,1,1,73.66,0c27.39,8.95,50.86,27.83,66.09,54.16A8,8,0,0,1,230.93,220Z',
    'arrow-right': 'M221.66,133.66l-72,72a8,8,0,0,1-11.32-11.32L196.69,136H40a8,8,0,0,1,0-16H196.69L138.34,61.66a8,8,0,0,1,11.32-11.32l72,72A8,8,0,0,1,221.66,133.66Z',
    'check': 'M229.66,77.66l-128,128a8,8,0,0,1-11.32,0l-56-56a8,8,0,0,1,11.32-11.32L96,188.69,218.34,66.34a8,8,0,0,1,11.32,11.32Z',
    'calendar-blank': 'M208,32H184V24a8,8,0,0,0-16,0v8H88V24a8,8,0,0,0-16,0v8H48A16,16,0,0,0,32,48V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V48A16,16,0,0,0,208,32ZM72,48v8a8,8,0,0,0,16,0V48h80v8a8,8,0,0,0,16,0V48h24V80H48V48ZM208,208H48V96H208V208Z',
    'sliders': 'M40,88H73a32,32,0,0,0,62,0h81a8,8,0,0,0,0-16H135a32,32,0,0,0-62,0H40a8,8,0,0,0,0,16Zm64-24A16,16,0,1,1,88,80,16,16,0,0,1,104,64ZM216,168H199a32,32,0,0,0-62,0H40a8,8,0,0,0,0,16h97a32,32,0,0,0,62,0h17a8,8,0,0,0,0-16Zm-48,24a16,16,0,1,1,16-16A16,16,0,0,1,168,192Z',
    'download': 'M224,144v64a8,8,0,0,1-8,8H40a8,8,0,0,1-8-8V144a8,8,0,0,1,16,0v56H208V144a8,8,0,0,1,16,0Zm-101.66,5.66a8,8,0,0,0,11.32,0l40-40a8,8,0,0,0-11.32-11.32L136,124.69V32a8,8,0,0,0-16,0v92.69L93.66,98.34a8,8,0,0,0-11.32,11.32Z',
    'copy': 'M216,32H88a8,8,0,0,0-8,8V80H40a8,8,0,0,0-8,8V216a8,8,0,0,0,8,8H168a8,8,0,0,0,8-8V176h40a8,8,0,0,0,8-8V40A8,8,0,0,0,216,32ZM160,208H48V96H160Zm48-48H176V88a8,8,0,0,0-8-8H96V48H208Z',
    'caret-up': 'M213.66,165.66a8,8,0,0,1-11.32,0L128,91.31,53.66,165.66a8,8,0,0,1-11.32-11.32l80-80a8,8,0,0,1,11.32,0l80,80A8,8,0,0,1,213.66,165.66Z',
    'caret-down': 'M213.66,101.66l-80,80a8,8,0,0,1-11.32,0l-80-80A8,8,0,0,1,53.66,90.34L128,164.69l74.34-74.35a8,8,0,0,1,11.32,11.32Z',
  };
  const ICONS = {"sparkle":"M197.58,129.06,146,110l-19-51.62a15.92,15.92,0,0,0-29.88,0L78,110l-51.62,19a15.92,15.92,0,0,0,0,29.88L78,178l19,51.62a15.92,15.92,0,0,0,29.88,0L146,178l51.62-19a15.92,15.92,0,0,0,0-29.88ZM137,164.22a8,8,0,0,0-4.74,4.74L112,223.85,91.78,169A8,8,0,0,0,87,164.22L32.15,144,87,123.78A8,8,0,0,0,91.78,119L112,64.15,132.22,119a8,8,0,0,0,4.74,4.74L191.85,144ZM144,40a8,8,0,0,1,8-8h16V16a8,8,0,0,1,16,0V32h16a8,8,0,0,1,0,16H184V64a8,8,0,0,1-16,0V48H152A8,8,0,0,1,144,40ZM248,88a8,8,0,0,1-8,8h-8v8a8,8,0,0,1-16,0V96h-8a8,8,0,0,1,0-16h8V72a8,8,0,0,1,16,0v8h8A8,8,0,0,1,248,88Z","magnifying-glass":"M229.66,218.34l-50.07-50.06a88.11,88.11,0,1,0-11.31,11.31l50.06,50.07a8,8,0,0,0,11.32-11.32ZM40,112a72,72,0,1,1,72,72A72.08,72.08,0,0,1,40,112Z","caret-left":"M165.66,202.34a8,8,0,0,1-11.32,11.32l-80-80a8,8,0,0,1,0-11.32l80-80a8,8,0,0,1,11.32,11.32L91.31,128Z","x":"M205.66,194.34a8,8,0,0,1-11.32,11.32L128,139.31,61.66,205.66a8,8,0,0,1-11.32-11.32L116.69,128,50.34,61.66A8,8,0,0,1,61.66,50.34L128,116.69l66.34-66.35a8,8,0,0,1,11.32,11.32L139.31,128Z","heart-fill":"M240,102c0,70-103.79,126.66-108.21,129a8,8,0,0,1-7.58,0C119.79,228.66,16,172,16,102A62.07,62.07,0,0,1,78,40c20.65,0,38.73,8.88,50,23.89C139.27,48.88,157.35,40,178,40A62.07,62.07,0,0,1,240,102Z","house":"M219.31,108.68l-80-80a16,16,0,0,0-22.62,0l-80,80A15.87,15.87,0,0,0,32,120v96a8,8,0,0,0,8,8h64a8,8,0,0,0,8-8V160h32v56a8,8,0,0,0,8,8h64a8,8,0,0,0,8-8V120A15.87,15.87,0,0,0,219.31,108.68ZM208,208H160V152a8,8,0,0,0-8-8H104a8,8,0,0,0-8,8v56H48V120l80-80,80,80Z","squares-four":"M104,40H56A16,16,0,0,0,40,56v48a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V56A16,16,0,0,0,104,40Zm0,64H56V56h48v48Zm96-64H152a16,16,0,0,0-16,16v48a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V56A16,16,0,0,0,200,40Zm0,64H152V56h48v48Zm-96,32H56a16,16,0,0,0-16,16v48a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V152A16,16,0,0,0,104,136Zm0,64H56V152h48v48Zm96-64H152a16,16,0,0,0-16,16v48a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V152A16,16,0,0,0,200,136Zm0,64H152V152h48v48Z","newspaper":"M88,112a8,8,0,0,1,8-8h80a8,8,0,0,1,0,16H96A8,8,0,0,1,88,112Zm8,40h80a8,8,0,0,0,0-16H96a8,8,0,0,0,0,16ZM232,64V184a24,24,0,0,1-24,24H32A24,24,0,0,1,8,184.11V88a8,8,0,0,1,16,0v96a8,8,0,0,0,16,0V64A16,16,0,0,1,56,48H216A16,16,0,0,1,232,64Zm-16,0H56V184a23.84,23.84,0,0,1-1.37,8H208a8,8,0,0,0,8-8Z","chat-circle":"M128,24A104,104,0,0,0,36.18,176.88L24.83,210.93a16,16,0,0,0,20.24,20.24l34.05-11.35A104,104,0,1,0,128,24Zm0,192a87.87,87.87,0,0,1-44.06-11.81,8,8,0,0,0-6.54-.67L40,216,52.47,178.6a8,8,0,0,0-.66-6.54A88,88,0,1,1,128,216Z","fire":"M183.89,153.34a57.6,57.6,0,0,1-46.56,46.55A8.75,8.75,0,0,1,136,200a8,8,0,0,1-1.32-15.89c16.57-2.79,30.63-16.85,33.44-33.45a8,8,0,0,1,15.78,2.68ZM216,144a88,88,0,0,1-176,0c0-27.92,11-56.47,32.66-84.85a8,8,0,0,1,11.93-.89l24.12,23.41,22-60.41a8,8,0,0,1,12.63-3.41C165.21,36,216,84.55,216,144Zm-16,0c0-46.09-35.79-85.92-58.21-106.33L119.52,98.74a8,8,0,0,1-13.09,3L80.06,76.16C64.09,99.21,56,122,56,144a72,72,0,0,0,144,0Z","calendar-check":"M208,32H184V24a8,8,0,0,0-16,0v8H88V24a8,8,0,0,0-16,0v8H48A16,16,0,0,0,32,48V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V48A16,16,0,0,0,208,32ZM72,48v8a8,8,0,0,0,16,0V48h80v8a8,8,0,0,0,16,0V48h24V80H48V48ZM208,208H48V96H208V208Zm-38.34-85.66a8,8,0,0,1,0,11.32l-48,48a8,8,0,0,1-11.32,0l-24-24a8,8,0,0,1,11.32-11.32L116,164.69l42.34-42.35A8,8,0,0,1,169.66,122.34Z","heart":"M178,40c-20.65,0-38.73,8.88-50,23.89C116.73,48.88,98.65,40,78,40a62.07,62.07,0,0,0-62,62c0,70,103.79,126.66,108.21,129a8,8,0,0,0,7.58,0C136.21,228.66,240,172,240,102A62.07,62.07,0,0,0,178,40ZM128,214.8C109.74,204.16,32,155.69,32,102A46.06,46.06,0,0,1,78,56c19.45,0,35.78,10.36,42.6,27a8,8,0,0,0,14.8,0c6.82-16.67,23.15-27,42.6-27a46.06,46.06,0,0,1,46,46C224,155.61,146.24,204.15,128,214.8Z","hand-waving":"M220.17,100,202.86,70a28,28,0,0,0-38.24-10.25,27.69,27.69,0,0,0-9,8.34L138.2,38a28,28,0,0,0-48.48,0A28,28,0,0,0,48.15,74l1.59,2.76A27.67,27.67,0,0,0,38,80.41a28,28,0,0,0-10.24,38.25l40,69.32a87.47,87.47,0,0,0,53.43,41,88.56,88.56,0,0,0,22.92,3,88,88,0,0,0,76.06-132Zm-6.66,62.64A72,72,0,0,1,81.62,180l-40-69.32a12,12,0,0,1,20.78-12L81.63,132a8,8,0,1,0,13.85-8L62,66A12,12,0,1,1,82.78,54L114,108a8,8,0,1,0,13.85-8L103.57,58h0a12,12,0,1,1,20.78-12l33.42,57.9a48,48,0,0,0-5.54,60.6,8,8,0,0,0,13.24-9A32,32,0,0,1,172.78,112a8,8,0,0,0,2.13-10.4L168.23,90A12,12,0,1,1,189,78l17.31,30A71.56,71.56,0,0,1,213.51,162.62ZM184.25,31.71A8,8,0,0,1,194,26a59.62,59.62,0,0,1,36.53,28l.33.57a8,8,0,1,1-13.85,8l-.33-.57a43.67,43.67,0,0,0-26.8-20.5A8,8,0,0,1,184.25,31.71ZM80.89,237a8,8,0,0,1-11.23,1.33A119.56,119.56,0,0,1,40.06,204a8,8,0,0,1,13.86-8,103.67,103.67,0,0,0,25.64,29.72A8,8,0,0,1,80.89,237Z","target":"M221.87,83.16A104.1,104.1,0,1,1,195.67,49l22.67-22.68a8,8,0,0,1,11.32,11.32l-96,96a8,8,0,0,1-11.32-11.32l27.72-27.72a40,40,0,1,0,17.87,31.09,8,8,0,1,1,16-.9,56,56,0,1,1-22.38-41.65L184.3,60.39a87.88,87.88,0,1,0,23.13,29.67,8,8,0,0,1,14.44-6.9Z","users-three":"M244.8,150.4a8,8,0,0,1-11.2-1.6A51.6,51.6,0,0,0,192,128a8,8,0,0,1-7.37-4.89,8,8,0,0,1,0-6.22A8,8,0,0,1,192,112a24,24,0,1,0-23.24-30,8,8,0,1,1-15.5-4A40,40,0,1,1,219,117.51a67.94,67.94,0,0,1,27.43,21.68A8,8,0,0,1,244.8,150.4ZM190.92,212a8,8,0,1,1-13.84,8,57,57,0,0,0-98.16,0,8,8,0,1,1-13.84-8,72.06,72.06,0,0,1,33.74-29.92,48,48,0,1,1,58.36,0A72.06,72.06,0,0,1,190.92,212ZM128,176a32,32,0,1,0-32-32A32,32,0,0,0,128,176ZM72,120a8,8,0,0,0-8-8A24,24,0,1,1,87.24,82a8,8,0,1,0,15.5-4A40,40,0,1,0,37,117.51,67.94,67.94,0,0,0,9.6,139.19a8,8,0,1,0,12.8,9.61A51.6,51.6,0,0,1,64,128,8,8,0,0,0,72,120Z","pencil-simple-line":"M227.32,73.37,182.63,28.69a16,16,0,0,0-22.63,0L36.69,152A15.86,15.86,0,0,0,32,163.31V208a16,16,0,0,0,16,16H216a8,8,0,0,0,0-16H115.32l112-112A16,16,0,0,0,227.32,73.37ZM92.69,208H48V163.31l88-88L180.69,120ZM192,108.69,147.32,64l24-24L216,84.69Z","plus":"M224,128a8,8,0,0,1-8,8H136v80a8,8,0,0,1-16,0V136H40a8,8,0,0,1,0-16h80V40a8,8,0,0,1,16,0v80h80A8,8,0,0,1,224,128Z","house-fill":"M224,120v96a8,8,0,0,1-8,8H160a8,8,0,0,1-8-8V164a4,4,0,0,0-4-4H108a4,4,0,0,0-4,4v52a8,8,0,0,1-8,8H40a8,8,0,0,1-8-8V120a16,16,0,0,1,4.69-11.31l80-80a16,16,0,0,1,22.62,0l80,80A16,16,0,0,1,224,120Z","squares-four-fill":"M120,56v48a16,16,0,0,1-16,16H56a16,16,0,0,1-16-16V56A16,16,0,0,1,56,40h48A16,16,0,0,1,120,56Zm80-16H152a16,16,0,0,0-16,16v48a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V56A16,16,0,0,0,200,40Zm-96,96H56a16,16,0,0,0-16,16v48a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V152A16,16,0,0,0,104,136Zm96,0H152a16,16,0,0,0-16,16v48a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V152A16,16,0,0,0,200,136Z","newspaper-fill":"M216,48H56A16,16,0,0,0,40,64V184a8,8,0,0,1-16,0V88A8,8,0,0,0,8,88v96.11A24,24,0,0,0,32,208H208a24,24,0,0,0,24-24V64A16,16,0,0,0,216,48ZM176,152H96a8,8,0,0,1,0-16h80a8,8,0,0,1,0,16Zm0-32H96a8,8,0,0,1,0-16h80a8,8,0,0,1,0,16Z","chat-circle-fill":"M232,128A104,104,0,0,1,79.12,219.82L45.07,231.17a16,16,0,0,1-20.24-20.24l11.35-34.05A104,104,0,1,1,232,128Z"};
  const setIco = (s = 22) => `<span class="gi gi-set" style="width:${s}px;height:${s}px" aria-hidden="true"></span>`;
  const ico = (n, s = 24) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path${n === 'reel' ? ' fill-rule="evenodd"' : ''} d="${ICONS[n] || ICONS2[n]}"/></svg>`;
  // 写真をそのまま（膜なし）。題の下だけ、すりガラスの帯をCSSで重ねる（Apple Music のカードと同じ）
  const coverBg = c => c.photo ? `url('${String(c.photo).replace(/'/g, '%27')}') center/cover no-repeat,#0c1014` : glow(c);
  // ホームのカード：黒い面に、チャネルの色を光としてぼかして置く（Instagram 流＝色は中身だけ）
  const glow = c => `radial-gradient(120% 90% at 85% 0%,${c.grad[0]}e6 0%,${c.grad[1]}99 38%,transparent 70%),radial-gradient(90% 60% at 0% 100%,${c.grad[1]}59 0%,transparent 70%),#0c1014`;
  // カードの写真：上と下を暗くして、白い文字と板が読めるようにする。写真がなければ黒い面＋光
  const SCRIM = 'linear-gradient(180deg,rgba(12,16,20,.62) 0%,rgba(12,16,20,.16) 36%,rgba(12,16,20,.10) 52%,rgba(12,16,20,.74) 100%)';
  const photoBg = c => c.photo ? `${SCRIM},url('${String(c.photo).replace(/'/g, '%27')}') center/cover no-repeat,#0c1014` : glow(c);
  const cdot = c => `style="--c:${c.grad[1]}"`;
  const dash = v => (v === 0 || v === '0' ? '–' : v);
  const av = (u, cls = '', st = '') => u.photo ? `<span class="av has-img ${cls}" style="background:${u.color} url('${u.photo}') center/cover;${st}" role="img" aria-label="${esc(u.name)}"></span>` : `<span class="av ${cls}" style="background:${u.color};${st}">${esc(u.initial)}</span>`;
  const saveCh = () => local.set('channels2', S.channels);
  const myChannels = () => S.channels.filter(c => c.owner === ME);
  const postsOf = (uid, cid, sid) => S.posts.filter(p => p.user === uid && (!cid || p.channel === cid) && (!sid || p.series === sid));

  // ========== 読み込み（本人の日報はいまの日報データから） ==========
  const normSrc = s => /^(https?:|data:)/.test(s) ? s : '../' + s;
  const chanOfGenre = g => (GENRES.find(x => x.id === g || x.name === g) || { id: 'idea' }).id;
  async function load(cacheOnly) {
    let mine = null;
    try {
      if (cacheOnly) throw new Error('まず前回の分');
      const r = await fetch(`${CONFIG.apiUrl}?action=data&t=${Date.now()}`);
      const j = await r.json(); if (!Array.isArray(j.posts)) throw new Error('形がちがう');
      mine = j.posts; S.counts = j.counts || {}; S.questions = j.questions || []; local.set('cache', j);
    } catch (e) {
      const c = local.get('cache', null);
      if (c) { mine = c.posts; S.counts = c.counts || {}; S.questions = c.questions || []; }
      else mine = POSTS;
    }
    mine = mine.filter(p => p.date && parseD(p.date) <= TODAY).map(p => ({
      ...p, user: ME, channel: chanOfGenre(p.genre), photos: (p.photos || []).map(ph => ({ ...ph, src: normSrc(ph.src) })),
    }));
    const samples = SAMPLE_POSTS.map(p => ({ ...p, date: daysAgo(p.d), photos: [], tags: [], refs: [] }));
    const drafts = local.get('myposts', []);
    const extra = window.WREELS ? WREELS.posts() : [];   // リール（鍵付き）とプレミアリーグの試合の投稿（reels.js）
    const all = [...drafts, ...mine, ...extra, ...samples].sort((a, b) => stamp(b).localeCompare(stamp(a)));
    const idx = serIdx(); all.forEach(p => { if (p.channel === 'ai' || p.channel === 'hitori') p.channel = p.series || 'idea'; if (idx[p.channel]) { p.series = p.series || p.channel; p.channel = idx[p.channel]; } });
    // 公開済み（S.posts）と、予約中（S.sched：本人の分だけ。古い順）に分ける。数字やフィードは公開済みだけで数える
    S.posts = all.filter(p => !isSched(p)); S.sched = all.filter(p => isSched(p) && p.user === ME).reverse();
    S.byId = Object.fromEntries(all.map(p => [p.id, p]));
  }

  // ========== 数字 ==========
  const myDays = () => new Set(postsOf(ME).map(p => p.date));
  function streak() {
    const days = myDays(); let n = 0; const d = new Date(TODAY);
    if (!days.has(ymd(d))) d.setDate(d.getDate() - 1);
    while (days.has(ymd(d))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  const mondayOf = d => { const m = new Date(d); m.setDate(m.getDate() - ((m.getDay() + 6) % 7)); return m; };
  function weekCount() { const mon = mondayOf(TODAY); const days = myDays(); let n = 0; for (let i = 0; i < 7; i++) { const d = new Date(mon); d.setDate(mon.getDate() + i); if (days.has(ymd(d))) n++; } return n; }
  const rxOf = id => { const c = S.counts[id] || {}; const m = S.rx[id] || {}; const o = {}; for (const k of ['like', 'try', 'wow', 'more']) o[k] = (c[k] || 0) + (m[k] ? 1 : 0); return o; };
  const sumMine = k => postsOf(ME).reduce((a, p) => a + rxOf(p.id)[k], 0);
  const todayOf = uid => S.posts.filter(p => p.user === uid && p.date === TODAY_S);
  const odai = () => ODAI[Math.floor(TODAY / 864e5) % ODAI.length];

  // ========== 起動のアイキャッチ ==========
  function splash() {
    const sp = $('#splash');
    $('.sp-name', sp).innerHTML = `${esc(APP.name)}<small>${esc(APP.nameSub)}</small>`;
    let shown = false; try { shown = sessionStorage.getItem('v2.splash') === '1'; } catch { }
    if ((shown && !params.get('splash')) || params.get('nosplash')) { sp.remove(); return; }
    try { sessionStorage.setItem('v2.splash', '1'); } catch { }
    if (params.get('freeze')) { const ms = +params.get('freeze'); requestAnimationFrame(() => document.getAnimations().forEach(an => { an.pause(); an.currentTime = ms; })); return; } // 画面写真用：その時点で止める
    const end = () => { sp.classList.add('out'); setTimeout(() => sp.remove(), 260); };
    const t = setTimeout(end, matchMedia('(prefers-reduced-motion: reduce)').matches ? 500 : 950);
    sp.addEventListener('click', () => { clearTimeout(t); end(); });
  }

  // ========== ホーム ==========
  // 自分のホームなので、ストーリーの丸は「自分が作ったストーリーのアーカイブ」（日ごと）
  function storyTray() {
    const mine = postsOf(ME), days = [...new Set(mine.map(p => p.date))].slice(0, 20);
    const add = `<div class="st ed-only"><button class="ring add" data-act="write" aria-label="新しく書く">${ico('plus', 22)}</button><span class="nm">新規</span></div>`;
    return add + (days.map(dd => {
      const p = mine.find(x => x.date === dd), ph = p.photos && p.photos[0];
      const bg = ph ? `url('${String(ph.src).replace(/'/g, '%27')}') center/cover no-repeat` : photoBg(chOf(p.channel));
      return `<div class="st"><button class="ring arc" data-arch="${esc(dd)}" aria-label="${md(dd)} のストーリー"><span class="thumb" style="background:${bg}"></span></button><span class="nm">${md(dd)}</span></div>`;
    }).join('') || '<p class="note" style="margin:18px 4px">まだストーリーがありません</p>');
  }
  const FOLLOWERS = () => USERS.filter(u => u.id !== ME);   // 見本。本番はフォローのしくみを作ってから
  const FOLLOWING = () => USERS.filter(u => u.id !== ME);
  const nfmt = n => Number(n).toLocaleString('ja-JP');
  // ホームの上：Instagram のプロフィールと同じ並び。左にアイコン、右に名前と「投稿・フォロワー・フォロー中」、下に説明
  function profileHtml() {
    const u = userOf(ME);
    return `<div class="hp"><div class="hp-row"><button class="hp-av" data-act="me" aria-label="自分のページ">${av(u)}</button>
      <div class="hp-r"><b class="hp-nm">${esc(u.name)}</b><div class="hp-n">
        <button data-act="me"><b>${nfmt(postsOf(ME).length)}</b><span>投稿</span></button>
        <button data-act="followers"><b>${nfmt(FOLLOWERS().length)}</b><span>フォロワー</span></button>
        <button data-act="feed"><b>${nfmt(FOLLOWING().length)}</b><span>フォロー中</span></button></div></div></div>
      ${u.bio ? `<p class="hp-bio">${esc(u.bio)}</p>` : ''}</div>`;
  }
  // よく使うもの・サービス・推し：丸を横に並べる（はみ出たらこの列だけ横にスクロール）。グループの間に薄い縦線
  const favKey = (g, it) => `${g.ch}:${it.name}`;
  function favsHtml() {
    const hide = local.get('favHide', []), ed = !!S.edit, rowOff = !!local.get('favOff', false);
    // 列ごと隠す（編集モードで切り替え）。隠したときは見る画面に何も出さず、上に詰める
    const rowBtn = `<button type="button" class="fv-row" data-favrow>${rowOff ? '列を表示する' : '列ごと隠す'}</button>`;
    if (rowOff) return ed ? `<div class="favs-box is-off"><div class="fv-ed"><span>趣味アイコン：列ごと隠しています</span>${rowBtn}</div></div>` : '<div class="favs-box is-off"></div>';
    const g = (typeof FAVS !== 'undefined' ? FAVS : []).map(x => ({ ...x, items: x.items.filter(it => ed || !hide.includes(favKey(x, it))) })).filter(x => x.items.length);
    if (!g.length) return ed ? `<div class="favs-box"><p class="fv-ed">趣味アイコン：ぜんぶ隠しています</p></div>` : '<div class="favs-box"></div>';
    const set = g.map(x => x.items.map(it => { const k = favKey(x, it), off = hide.includes(k);
      return `<div class="fv${off ? ' off' : ''}" title="${esc(it.name)}"${ed ? ` role="button" tabindex="0" data-favk="${esc(k)}" aria-pressed="${!off}" aria-label="${esc(it.name)}を${off ? '出す' : '隠す'}"` : ''}><span class="fv-c${it.full ? ' full' : ''}">${it.img ? `<img src="${esc(it.img)}" alt="">` : `<b>${esc(it.txt || it.name.slice(0, 2))}</b>`}${ed ? `<i class="fv-badge">${off ? '+' : '−'}</i>` : ''}</span><span class="nm">${esc(it.name)}</span></div>`; }).join('')).join('<i class="fv-sep" aria-hidden="true"></i>') + '<i class="fv-sep" aria-hidden="true"></i>';
    // 東証のモニターのように、ゆっくり横に流れ続ける（最後まで行くと、そのまま最初へつながる）。指で横に動かすと回り、はじくと速く回ってから元の速さに戻る
    return `<div class="favs-box">${ed ? `<div class="fv-ed"><span>趣味アイコン：タップで隠す・出す</span>${rowBtn}</div>` : ''}<div class="favs" aria-label="趣味アイコン"><div class="fv-track"><div class="fv-set">${set}</div><div class="fv-set" aria-hidden="true">${set}</div></div></div></div>`;
  }
  // 題：タイトルとサブタイトルだけ（写真の下のすりガラスの帯に乗る）
  // 習字の書体では英字を全角で出す（半角だと細い線の別の字になるため）。名前そのものは変えない
  const capName = c => c.font === 'brush' ? String(c.name).replace(/[A-Za-z0-9]/g, ch => String.fromCharCode(ch.charCodeAt(0) + 0xFEE0)) : c.name;
  const capHtml = c => `<span class="cap"><b class="${c.font ? 'f-' + esc(c.font) : ''}">${esc(capName(c))}</b>${c.sub ? `<small>${esc(c.sub)}</small>` : ''}</span>`;
  const mains = () => myChannels().filter(c => tierOf(c) === 'main');
  const subsOf = () => myChannels().filter(c => tierOf(c) === 'sub');
  // メインのチャネル：スポットライトのカルーセル。真ん中の1枚が開いて題を持ち、両隣は小さく細く切り抜かれ、薄く奥に並ぶ。
  // 写真は伸ばさず、枠の形に合わせて切り抜き直す（X で見た Spotlight Carousel の見え方を、数字を手がかりに自分で組んだもの）
  const SPOT = { ratio: 1.25, maxW: .9, sideScale: .74, sideCrop: .76, overlap: .03, pop: .014, sideDim: 1 };
  function spotHtml(list) {
    if (!list.length) return `<p class="note" style="margin:24px 16px">ギャラリーの「編集」で、置き場を「メイン」にしたチャネルがここに並びます</p>`;
    return `<div class="spot" id="spot" tabindex="0" aria-roledescription="カルーセル"><div class="spot-rail">${list.map((c, i) => `<button class="sc${c.photo ? ' has-photo' : ''}" data-sc="${i}" aria-label="${esc(c.name)} を開く" style="background:${coverBg(c)}"><span class="sc-dim"></span>${capHtml(c)}<span class="ed ed-only" data-edit="${c.id}">${ico('pencil-simple-line', 14)}写真・題</span></button>`).join('')}</div></div>
      <div class="pdots" id="pdots">${list.map((c, i) => `<button data-dot="${i}" aria-label="${esc(c.name)}"></button>`).join('')}</div>`;
  }
  function spotInit() {
    const el = $('#spot'); if (!el) { S.spotLayout = null; return; }
    const cards = $$('.sc', el), dots = $$('#pdots button'), list = mains(), n = cards.length;
    const want = params.get('nb'), wi = list.findIndex(c => c.id === want); let pos = wi >= 0 ? wi : Math.floor((n - 1) / 2), target = pos, vel = 0, raf = 0, step = 1, cur = -1;
    const lerp = (a, b, t) => a + (b - a) * t;
    const layout = () => {
      const sw = el.clientWidth, sh = el.clientHeight; if (!sw || !sh) return;
      let H = sh - 28, W = Math.min(sw * SPOT.maxW, H / SPOT.ratio); H = W * SPOT.ratio;
      const sideW = W * SPOT.sideScale * SPOT.sideCrop, gap = -W * SPOT.overlap, first = W / 2 + gap + sideW / 2; step = first;
      cards.forEach((c, i) => {
        const d = i - pos, a = Math.abs(d), t = Math.min(1, a), sg = Math.sign(d);
        const w = lerp(W, sideW, t), h = lerp(H, H * SPOT.sideScale, t);
        const xo = a <= 1 ? first * a : first + (a - 1) * (sideW + gap);
        const x = sw / 2 + sg * xo - w / 2, y = (sh - h) / 2 - SPOT.pop * W * (1 - t);
        c.style.cssText = `background:${c.style.background};width:${w}px;height:${h}px;transform:translate3d(${x}px,${y}px,0);z-index:${100 - Math.round(a * 10)};--t:${t.toFixed(3)};border-radius:${lerp(22, 16, t)}px;visibility:${a > 3.2 ? 'hidden' : 'visible'}`;
      });
      const k = Math.round(Math.max(0, Math.min(n - 1, pos)));
      if (k !== cur) { cur = k; cards.forEach((c, i) => c.classList.toggle('cur', i === k)); dots.forEach((b, i) => { b.classList.toggle('on', i === k); b.setAttribute('aria-current', i === k ? 'true' : 'false'); });
        if (list[k]) { S.curMain = list[k].id; local.set('homeCh', list[k].id); } }
    };
    // ばね（止まる直前に少し行き過ぎて戻る）。途中で触れば止まる
    const run = () => { cancelAnimationFrame(raf); const tick = () => { vel += (target - pos) * 0.075; vel *= 0.74; pos += vel; layout();
      if (Math.abs(target - pos) < 0.0008 && Math.abs(vel) < 0.0008) { pos = target; layout(); return; } raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick); };
    const goTo = i => { target = Math.max(0, Math.min(n - 1, i)); run(); };
    let x0 = 0, p0 = 0, moved = 0, lastX = 0, lastT = 0, v = 0, down = false;
    el.addEventListener('pointerdown', e => { if (e.button) return; down = true; moved = 0; x0 = lastX = e.clientX; lastT = performance.now(); p0 = pos; v = 0; cancelAnimationFrame(raf); vel = 0; });
    el.addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - x0; moved = Math.max(moved, Math.abs(dx));
      if (moved > 6 && !el.hasPointerCapture(e.pointerId)) el.setPointerCapture(e.pointerId);
      const now = performance.now(); v = (e.clientX - lastX) / Math.max(1, now - lastT); lastX = e.clientX; lastT = now;
      let np = p0 - dx / step; if (np < 0) np = np / 3; if (np > n - 1) np = n - 1 + (np - n + 1) / 3; pos = np; layout(); });
    const up = () => { if (!down) return; down = false; if (moved > 6) { el._drag = performance.now(); goTo(Math.round(pos - v * 260 / step)); } };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    let wt = 0; el.addEventListener('wheel', e => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); cancelAnimationFrame(raf); vel = 0;
      pos = Math.max(-.3, Math.min(n - .7, pos + e.deltaX / step)); layout(); clearTimeout(wt); wt = setTimeout(() => goTo(Math.round(pos)), 110); }, { passive: false });
    el.addEventListener('keydown', e => { if (e.key === 'ArrowRight') goTo(Math.round(target) + 1); if (e.key === 'ArrowLeft') goTo(Math.round(target) - 1); });
    el.addEventListener('click', e => {
      if (e.target.closest('[data-edit]')) return;            // 編集は下の共通の処理へ
      e.stopPropagation(); if (el._drag && performance.now() - el._drag < 300) return;
      const c = e.target.closest('.sc'); if (!c) return; const i = +c.dataset.sc;
      if (i !== Math.round(pos)) return goTo(i);              // 両隣は、まず真ん中へ
      flipOpen(c, list[i].id);                                 // 真ん中は、くるっと回ってチャネルのページへ
    });
    dots.forEach(b => b.addEventListener('click', e => { e.stopPropagation(); goTo(+b.dataset.dot); }));
    S.spotLayout = layout; S.spotGo = goTo; S.spotSet = p => { cancelAnimationFrame(raf); vel = 0; pos = target = p; layout(); }; layout();
  }
  window.addEventListener('resize', () => S.spotLayout && S.spotLayout());
  const curNb = () => S.curMain || (mains()[0] || {}).id || '';
  // サブギャラリー：メインでないチャネルを、本棚の背表紙のように左から右へ。名前は英語
  const SPINE_H = [1, .9, .96, .86, 1, .93, .88, .97];
  function subsHtml(list) {
    if (!list.length) return '';
    const PER = 7, rows = []; for (let k = 0; k < list.length; k += PER) rows.push(list.slice(k, k + PER));
    return `<div class="subg"><div class="subg-h"><b>サブチャンネル</b><small>${list.length}</small></div>
      ${rows.map((row, r) => `<div class="shelf2">${row.map((c, j) => { const i = r * PER + j; return `<button class="spine${c.photo ? ' has-photo' : ''}" data-spine="${c.id}" style="background:${coverBg(c)};--h:${SPINE_H[i % SPINE_H.length]}" aria-label="${esc(c.name)} を開く"><span>${esc(c.en || c.name)}</span></button>`; }).join('')}
      ${r === rows.length - 1 ? `<button class="spine add ed-only" data-act="newch" aria-label="新しいチャネル">${ico('plus', 18)}</button>` : ''}</div>`).join('')}</div>`;
  }
  function renderHome() {
    const on = homeLayout().filter(x => x.on).map(x => x.id);
    const part = id => id === 'profile' ? profileHtml() : id === 'favs' ? favsHtml() : id === 'stories' ? `<div class="stories">${storyTray()}</div>`
      : id === 'channels' ? `<div class="spot-wrap">${spotHtml(mains())}</div>` : id === 'subs' ? subsHtml(subsOf()) : widgetHtml(id, true);
    const extra = on.some(id => !DEF_HOME.includes(id)), el = $('#tab-home');
    el.classList.toggle('roomy', extra); el.classList.toggle('fit', !extra);
    el.innerHTML = `<div class="home-top">${on.map(part).join('') + (extra ? `<div class="home-edit ed-only"><button class="btn ghost" data-act="homeedit">${ico('sliders', 16)}ホームを組む</button></div>` : '')}</div>` + recentHtml();
    spotInit(); favsInit(); shelfInit(); recentInit();
  }
  // ホームの下：おすすめ（自分で選ぶ3本）＋最新の投稿（自動で1本）。左にチャネルのポスター、右に時刻・題・本文の書き出し（名前は出さない）
  const rcRow = p => { const c = chOf(p.channel);
    return `<button class="rc" data-post="${p.id}"><span class="rc-th" style="background:${coverBg(c)}"></span><span class="rc-bd"><small>${when(p)}</small><b>${esc(p.title)}</b><span class="rc-ex">${esc(firstLine(p.text))}</span></span></button>`; };
  const myNewest = () => [...postsOf(ME)].sort((a, b) => stamp(b).localeCompare(stamp(a)));
  const picksOf = () => local.get('picks', []).map(id => S.byId[id]).filter(p => p && p.user === ME && !isSched(p)).slice(0, 3);
  function recentHtml() {
    const picks = picksOf(), latest = myNewest()[0];
    const pickBtn = `<button class="rc-pick ed-only" data-act="picks">${ico('sliders', 14)}${picks.length ? '選び直す' : '3つ選ぶ'}</button>`;
    return `<section class="recent" aria-label="おすすめと最新の投稿">
      <div class="rc-block${picks.length ? '' : ' ed-only'}"><div class="subg-h rc-h"><b>おすすめ</b><small>${picks.length}/3</small>${pickBtn}</div>
        ${picks.length ? `<div class="rc-list">${picks.map(rcRow).join('')}</div>` : '<p class="note" style="margin:4px 16px 0">見てほしい日報を3つまで選べます（編集モードのときだけ見える欄です）</p>'}</div>
      ${latest ? `<div class="rc-block"><div class="subg-h rc-h"><b>最新の投稿</b></div><div class="rc-list">${rcRow(latest)}</div></div>` : ''}</section>`;
  }
  function recentInit() {}
  // おすすめを選ぶ：自分の日報から3つまで。選んだ順に並ぶ
  function openPicks() {
    let sel = picksOf().map(p => p.id); const all = myNewest();
    const el = sheet(`<div class="form picks"><h3 style="margin:0;font-weight:700;letter-spacing:-.02em">おすすめを選ぶ</h3>
      <p class="mh-p" style="margin:6px 0 4px">見てほしい日報を3つまで。選んだ順にホームに並びます。</p>
      <div class="pk-list">${all.map(p => `<button type="button" class="pk" data-pk="${p.id}"><i class="pk-n"></i>${rcRow(p).replace('<button class="rc" data-post="' + p.id + '">', '<span class="rc">').replace(/<\/button>$/, '</span>')}</button>`).join('')}</div>
      <div class="mh-btns" style="margin-top:12px"><button type="button" class="btn" data-pksave>決める</button><button type="button" class="btn ghost" data-close>やめる</button></div></div>`);
    const draw = () => $$('.pk', el).forEach(b => { const i = sel.indexOf(b.dataset.pk); b.classList.toggle('on', i >= 0); b.classList.toggle('full', i < 0 && sel.length >= 3); $('.pk-n', b).textContent = i >= 0 ? i + 1 : ''; b.setAttribute('aria-pressed', String(i >= 0)); });
    draw();
    el.addEventListener('click', e => {
      if (e.target.closest('[data-pksave]')) { local.set('picks', sel); closeTop(); renderHome(); toast(sel.length ? `おすすめを${sel.length}つにしました` : 'おすすめを空にしました'); return; }
      const b = e.target.closest('[data-pk]'); if (!b) return; const id = b.dataset.pk, i = sel.indexOf(id);
      if (i >= 0) sel.splice(i, 1); else if (sel.length < 3) sel.push(id); else return toast('3つまでです。外してから選んでください'); draw(); });
  }
  // サブギャラリー：触れたまま横に動かすと（PCはカーソルを動かすと）、指に近い本ほど少し持ち上がる（macOS の Dock の拡大と同じ考え方）
  function shelfInit() { $$('.shelf2').forEach(shelfOne); }
  function shelfOne(sh) {
    if (!sh) return; if (FX.shelf) return FX.shelf(sh, S); const sp = $$('.spine:not(.add)', sh); let on = false, moved = 0, x0 = 0;
    const lift = x => sp.forEach(b => { const r = b.getBoundingClientRect(), d = (x - (r.left + r.width / 2)) / r.width, f = Math.exp(-d * d / 1.2);
      b.style.transform = `translateY(${(-18 * f).toFixed(1)}px) scale(${(1 + .05 * f).toFixed(3)})`; b.classList.toggle('near', f > .75); });
    const settle = () => sp.forEach(b => { b.style.transform = ''; b.classList.toggle('near', false); });
    sh.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' && !on) return; if (on) moved = Math.max(moved, Math.abs(e.clientX - x0)); lift(e.clientX); });
    sh.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') settle(); });
    sh.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; on = true; moved = 0; x0 = e.clientX; lift(e.clientX); });
    const end = () => { if (!on) return; on = false; sh._scrub = moved > 8 ? performance.now() : 0; settle(); };
    sh.addEventListener('pointerup', end); sh.addEventListener('pointercancel', end);
    S.shelfLift = x => x == null ? settle() : lift(x);   // 動画の撮影用
  }
  let FV = null;
  function favsInit() {
    if (FV) { cancelAnimationFrame(FV.raf); FV = null; }
    const box = $('.favs'), tr = $('.fv-track'), s1 = $('.fv-set'); if (!box || !tr || !s1) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const st = FV = { x: 0, v: 0, base: reduce || S.edit ? 0 : 22, drag: null, raf: 0, last: performance.now(), frozen: false, noTap: 0 };
    st.put = () => { const w = s1.getBoundingClientRect().width; if (w) { st.x %= w; if (st.x < 0) st.x += w; } tr.style.transform = `translate3d(${-st.x}px,0,0)`; };
    st.v = st.base;
    const tick = now => { if (st.last == null || now < st.last) st.last = now; const dt = Math.min(64, now - st.last) / 1000; st.last = now;
      if (!st.drag && !st.frozen) { st.v += (st.base - st.v) * Math.min(1, dt * 1.1); st.x += st.v * dt; st.put(); }
      st.raf = requestAnimationFrame(tick); };
    st.raf = requestAnimationFrame(tick);
    box.addEventListener('pointerdown', e => { st.drag = { sx: e.clientX, x0: st.x, lx: e.clientX, lt: e.timeStamp, moved: false, id: e.pointerId }; st.v = 0; });
    box.addEventListener('pointermove', e => { const d = st.drag; if (!d) return; const dx = e.clientX - d.sx;
      if (!d.moved) { if (Math.abs(dx) < 6) return; d.moved = true; try { box.setPointerCapture(d.id); } catch (er) {} }
      const dt = Math.max(8, e.timeStamp - d.lt); st.v = .6 * st.v + .4 * (-(e.clientX - d.lx) / dt * 1000); d.lx = e.clientX; d.lt = e.timeStamp; st.x = d.x0 - dx; st.put(); });
    const up = () => { const d = st.drag; if (!d) return; st.drag = null; st.last = null;
      if (d.moved) { st.noTap = Date.now(); st.v = Math.max(-3200, Math.min(3200, st.v * 1.6)); } else st.v = st.base; };
    box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
    box.addEventListener('wheel', e => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); st.x += e.deltaX; st.v = st.base + e.deltaX * 30; st.put(); }, { passive: false });
    box.addEventListener('click', e => { const fv = e.target.closest('[data-favk]'); if (!fv || !S.edit || Date.now() - st.noTap < 350) return;
      const k = fv.dataset.favk, h = local.get('favHide', []); local.set('favHide', h.includes(k) ? h.filter(x => x !== k) : [...h, k]); favsRefresh(); });
  }
  document.addEventListener('click', e => { if (!e.target.closest('[data-favrow]') || !S.edit) return;
    const off = !local.get('favOff', false); local.set('favOff', off); favsRefresh(); toast(off ? '趣味アイコンの列を隠しました' : '趣味アイコンの列を表示しました'); });
  function favsRefresh() { const b = $('.favs-box'); if (!b) return; const x = FV ? FV.x : 0; b.outerHTML = favsHtml(); favsInit(); if (FV) { FV.x = x; FV.put(); } }
  function openFollowers() {
    page('フォロワー', `<div class="u-list">${FOLLOWERS().map(u => `<button class="u-row" data-user="${u.id}">${av(u)}<span><b>${esc(u.name)}</b><small>${esc(u.bio || '')}</small></span></button>`).join('')}</div>`);
  }

  // ========== ギャラリー ==========
  function renderGallery() {
    const mine = myChannels();
    $('#tab-gallery').innerHTML = `
      <div class="h2"><h2>わたしのギャラリー</h2><span class="lk">${mine.length}チャネル</span></div>
      <p class="note">チャネル＝日報の大きな箱（AI・サウナ・プレミアリーグ…）。中に「シリーズ」を作って切り口ごとに分けられます。「編集」で、ホームの置き場（メイン＝真ん中のカルーセル／サブ＝背表紙）と写真を変えられます。</p>
      <div class="gal">${mine.map(c => `<button class="g-card${c.photo ? ' has-photo' : ''}" data-ch="${c.id}" style="background:${photoBg(c)}">
        <span class="edit" data-edit="${c.id}">${{ main: 'メイン', sub: 'サブ', off: 'ホームに出さない' }[tierOf(c)]} ・ 編集</span>
        <span class="nm">${esc(c.name)}</span><span class="ct">${postsOf(ME, c.id).length}本${(c.series || []).length ? ' ・ ' + c.series.length + 'シリーズ' : ''}</span></button>`).join('')}
        <button class="g-card add" data-act="newch">＋ 新しいチャネル</button></div>`;
  }

  // ========== みんなの日報（縦フィード） ==========
  const firstLine = t => String(t || '').replace(/\[\d+\]/g, '').split('\n').filter(Boolean).join(' ');
  function fc(p) {
    const u = userOf(p.user), c = chOf(p.channel), r = rxOf(p.id), ph = p.photos && p.photos[0];
    return `<div class="fc" data-post="${p.id}" role="button" tabindex="0">
      <button data-user="${u.id}" aria-label="${esc(u.name)}">${av(u)}</button>
      <div class="bd"><div class="hd"><b>${esc(u.name)}</b><span>${isSched(p) ? `<i class="sched">${ico('calendar-blank', 12)}予約 ${whenFull(p)}</i>` : when(p)}</span></div>
        <div class="tt">${esc(p.title)}</div><div class="ex">${esc(firstLine(p.text))}</div>
        ${ph ? `<div class="ph"><img src="${esc(ph.src)}" alt="" loading="lazy"></div>` : ''}
        <div class="ft"><span>${ico('heart', 16)}${r.like}</span><span>${ico('hand-waving', 16)}${r.try}</span><span>${ico('sparkle', 16)}${r.wow}</span></div></div></div>`;
  }
  function renderFeed() {
    $('#tab-feed').innerHTML = `
      <div class="pull" id="pull">↓ 引っぱって更新</div>
      <div class="h2"><button class="back feed-back" data-act="home" aria-label="ホームへ">${ico('caret-left', 20)}</button><h2>フォロー中</h2><span class="lk">新しい順</span></div>
      <button class="newpill" id="newpill" hidden></button>
      <div class="feed">${S.posts.map(fc).join('')}</div>`;
  }
  // 上で引っぱると読み直す（X と同じ：新しいものは上、古いものは下へスクロール）
  function pullToRefresh(el) {
    let y0 = null, dy = 0;
    el.addEventListener('touchstart', e => { y0 = el.scrollTop <= 0 ? e.touches[0].clientY : null; dy = 0; }, { passive: true });
    el.addEventListener('touchmove', e => {
      if (y0 == null) return; dy = e.touches[0].clientY - y0; const p = $('#pull', el); if (!p) return;
      p.style.height = Math.max(0, Math.min(dy / 2, 54)) + 'px'; p.style.lineHeight = p.style.height; p.textContent = dy > 100 ? '↻ はなして更新' : '↓ 引っぱって更新';
    }, { passive: true });
    el.addEventListener('touchend', async () => {
      const p = $('#pull', el); if (y0 == null || !p) return; y0 = null;
      if (dy > 100) { p.textContent = '更新中…'; await refresh(true); toast('更新しました'); }
      else p.style.height = '0px';
    });
  }

  // ========== 質問箱（DM） ==========
  const lastMsg = t => t.msgs[t.msgs.length - 1];
  const unread = () => S.dms.filter(t => { const m = lastMsg(t); return m && m.from !== ME && S.dmRead[t.with] !== t.msgs.length; }).length;
  function renderDM() {
    const booth = S.questions.filter(q => q.show !== false);
    $('#tab-dm').innerHTML = `
      <div class="h2"><h2>質問箱</h2><span class="lk">DM</span></div>
      <p class="note">気になった日報を書いた人に、直接質問できます。ブースの画面から届いた質問は「ブースの質問箱」に入ります。</p>
      <button class="th" data-thread="__booth"><span class="av" style="background:var(--ink)">${ico('chat-circle', 22)}</span>
        <span class="bd"><b>ブースの質問箱</b><small>${booth.length ? esc(booth[0].text) : 'まだ質問はありません'}</small></span><span class="tm">${booth.length}件</span></button>
      ${S.dms.map(t => { const u = userOf(t.with), m = lastMsg(t), un = m && m.from !== ME && S.dmRead[t.with] !== t.msgs.length;
        return `<button class="th" data-thread="${t.with}">${av(u)}<span class="bd"><b>${esc(u.name)}</b><small style="${un ? 'color:var(--ink);font-weight:800' : ''}">${m ? esc(m.t) : ''}</small></span><span class="tm">${m ? md(m.date) : ''}${un ? '<i class="undot" aria-label="未読"></i>' : ''}</span></button>`; }).join('')}`;
    const n = unread(); $('#dmBadge').hidden = !n; $('#dmBadge').textContent = n; $('#dmBadge').setAttribute('aria-label', `未読 ${n}件`);
  }
  function openThread(id) {
    const isBooth = id === '__booth';
    let t = isBooth ? null : S.dms.find(x => x.with === id);
    if (!isBooth && !t) { t = { with: id, msgs: [] }; S.dms.unshift(t); }
    const u = isBooth ? { name: 'ブースの質問箱' } : userOf(id);
    const body = () => isBooth
      ? S.questions.filter(q => q.show !== false).map(q => `<div class="bub">${esc(q.text)}<small class="metoo">${ico('hand-waving', 12)}わたしも ${q.metoo || 0}</small></div>`).join('') || '<p class="note">まだ質問はありません</p>'
      : t.msgs.map(m => `<div class="bub ${m.from === ME ? 'me' : ''}">${esc(m.t)}<small>${md(m.date)}</small></div>`).join('') || '<p class="note">最初のメッセージを送ってみよう</p>';
    const pg = page(esc(u.name), `<div class="chat">${body()}</div>`);
    if (!isBooth) {
      S.dmRead[id] = t.msgs.length; local.set('dmRead', S.dmRead);
      const f = document.createElement('form'); f.className = 'composer';
      f.innerHTML = '<input type="text" placeholder="メッセージ（試作版：この端末だけに保存）" maxlength="300"><button>送る</button>';
      f.onsubmit = e => {
        e.preventDefault(); const v = f.querySelector('input').value.trim(); if (!v) return;
        t.msgs.push({ from: ME, t: v, date: TODAY_S }); S.dmRead[id] = t.msgs.length; local.set('dms', S.dms); local.set('dmRead', S.dmRead);
        $('.chat', pg).innerHTML = body(); f.querySelector('input').value = ''; renderDM();
        $('.pbody', pg).scrollTop = 1e9;
      };
      $('.pbody', pg).appendChild(f);
    }
    renderDM();
  }

  // ========== 重ねる画面 ==========
  const layers = () => $('#layers');
  const stack = () => [...layers().children].filter(x => !x.classList.contains('leaving')); // 開いている画面（閉じる動きの途中のものは数えない）
  function page(title, html, bare) {
    const el = document.createElement('div'); el.className = 'page' + (bare ? ' bare' : '');
    el.innerHTML = (bare ? '' : `<div class="pbar"><button class="back" data-close aria-label="戻る">${ico('caret-left', 20)}</button><b>${title}</b></div>`) + `<div class="pbody">${html}</div>`;
    layers().appendChild(el); return el;
  }
  function sheet(html, cls = '') {
    const dim = document.createElement('div'); dim.className = 'dim'; dim.dataset.close = '';
    const el = document.createElement('div'); el.className = 'sheet ' + cls; el.innerHTML = '<div class="grab"></div>' + html;
    layers().append(dim, el); el._dim = dim; if (FX.sheet) FX.sheet(el); return el;
  }
  // now＝動きを付けずに、すぐ消す
  function closeTop(now) {
    const top = stack().pop(); if (!top) return; if (top._stop) top._stop();
    if (top._leave && now !== true) { top.classList.add('leaving'); if (top._dim) top._dim.classList.add('leaving'); top._leave(); return; }
    if (top._kill) top._kill(); if (top._dim) top._dim.remove(); top.remove();
  }

  // ========== 日報を開く（ポップアップ） ==========
  const fmt = t => esc(t).replace(/\[(\d+)\]/g, '<sup>$1)</sup>');
  function openPost(id) {
    const p = S.byId[id]; if (!p) return; const u = userOf(p.user), c = chOf(p.channel), r = rxOf(id), m = S.rx[id] || {};
    const pics = (p.photos || []).length ? `<div class="pics">${p.photos.map(ph => `<figure><img src="${esc(ph.src)}" alt="">${ph.credit ? `<figcaption>${esc(ph.credit)}${(ph.refs || []).length ? ' ' + ph.refs.map(n => n + ')').join('') : ''}</figcaption>` : ''}</figure>`).join('')}</div>` : '';
    const refs = (p.refs || []).length ? `<div class="refs">📖 参考文献<br>${p.refs.map(f => `${f.n}) ${esc(f.source)}, ${esc(f.title)}${f.url ? `, <a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.url)}</a>` : ''}${f.accessed ? ` （参照日：${esc(f.accessed)}）` : ''}`).join('<br>')}</div>` : '';
    const tryBtn = p.tryit && p.user === ME && !String(p.id).startsWith('my-') ? `<a class="btn" href="../?try=${encodeURIComponent(p.id)}" target="_blank" rel="noopener">スマホで試してみる</a>` : '';
    const el = sheet(`<div class="post">
      <div class="post-hd"><button class="who" data-user="${u.id}">${av(u)}<span><b>${esc(u.name)}</b><small>${chLabel(p)} ・ ${when(p)}</small></span></button>${String(p.id).startsWith('my-') ? `<button class="p-set" data-pset="${p.id}" aria-label="この日報の設定（編集・投稿日・削除）">${setIco(22)}</button>` : ''}</div>
      ${pics}<h3>${esc(p.title)}</h3><div class="txt">${fmt(p.text)}</div>${refs}
      <div class="rx">${[['like', 'heart', 'いいね'], ['try', 'hand-waving', 'やってみたい'], ['wow', 'sparkle', 'へぇ'], ['more', 'magnifying-glass', 'もっと']].map(([k, e, l]) => `<button data-rx="${k}" class="${m[k] ? 'on' : ''}"><span class="e">${ico(k === 'like' && m[k] ? 'heart-fill' : e, 22)}</span><span class="rx-t"><span class="n">${r[k]}</span> ${l}</span></button>`).join('')}</div>
      ${tryBtn}
      ${p.user !== ME ? `<button class="btn ghost" data-dm="${u.id}" style="margin-top:8px">${esc(u.name)}に質問する</button>` : ''}
      <button class="btn ghost" data-close style="margin-top:8px">閉じる</button></div>`);
    if (window.WREELS) WREELS.decorate(p, el);
    el.addEventListener('click', e => {
      const ps = e.target.closest('[data-pset]'); if (ps) return postMenu(ps.dataset.pset);
      const b = e.target.closest('[data-rx]'); if (!b) return;
      const k = b.dataset.rx; S.rx[id] = S.rx[id] || {}; S.rx[id][k] = !S.rx[id][k]; local.set('rx', S.rx);
      const rr = rxOf(id), on = !!S.rx[id][k], n = $('.n', b); b.classList.toggle('on', on); if (FX.roll) FX.roll(n, rr[k], Math.max(0, rr[k] + (on ? -1 : 1)), 500); else n.textContent = rr[k]; if (on && FX.react) FX.react(b, k); if (k === 'like') $('.e', b).innerHTML = ico(S.rx[id][k] ? 'heart-fill' : 'heart', 22);
      toast('試作版：反応はこの端末だけに記録します', true);
    });
  }

  // ========== アカウント（週ごとに横スワイプ） ==========
  function weeksHtml(uid) {
    const ps = postsOf(uid); const oldest = ps.length ? parseD(ps[ps.length - 1].date) : TODAY;
    const mon0 = mondayOf(TODAY), n = Math.min(12, Math.max(3, Math.round((mon0 - mondayOf(oldest)) / (7 * 864e5)) + 1));
    let out = '';
    for (let w = 0; w < n; w++) {
      const mon = new Date(mon0); mon.setDate(mon0.getDate() - 7 * w); const sun = new Date(mon); sun.setDate(mon.getDate() + 6);
      let rows = '';
      for (let i = 0; i < 7; i++) {
        const d = new Date(mon); d.setDate(mon.getDate() + i); const ds = ymd(d), list = ps.filter(p => p.date === ds);
        rows += `<div class="day"><div class="dl d-${WDE[d.getDay()]} ${ds === TODAY_S ? 'today' : ''}">${WD[d.getDay()]}<b>${d.getDate()}</b></div><div class="ds">${list.length ? list.map(p => {
          const c = chOf(p.channel), ph = p.photos && p.photos[0];
          return `<button class="pmini" data-post="${p.id}">${ph ? `<img src="${esc(ph.src)}" alt="">` : `<span class="ph" style="background:${photoBg(c)}"></span>`}<span>${esc(p.title)}</span></button>`;
        }).join('') : `<div class="rest">${ds === TODAY_S ? 'まだ（今日）' : d > TODAY ? 'これから' : 'おやすみ'}</div>`}</div></div>`;
      }
      out += `<div class="week"><div class="wk-h">${w === 0 ? '今週' : w === 1 ? '先週' : `${w}週間前`} <small>${md(ymd(mon))}〜${md(ymd(sun))}${w === 0 ? '　← スワイプで過去の週' : ''}</small></div>${rows}</div>`;
    }
    return `<div class="weeks">${out}</div>`;
  }
  function openUser(uid) {
    const u = userOf(uid), chs = S.channels.filter(c => c.owner === uid), ps = postsOf(uid);
    page(esc(u.name), `
      <div class="prof">${av(u)}<div><b>${esc(u.name)}</b><p>${esc(u.bio || '')}</p></div></div>
      <div class="stats"><div><b>${ps.length}</b>日報</div><div><b>${chs.length}</b>チャネル</div><div><b>${uid === ME ? streak() : '-'}</b>連続日数</div></div>
      <div class="chrow">${chs.map(c => `<button class="cchip" data-ch="${c.id}" ${cdot(c)}>${esc(c.name)}</button>`).join('')}</div>
      ${uid !== ME ? `<div style="padding:0 16px 10px"><button class="btn ghost" data-dm="${uid}">質問する</button></div>` : `<div class="d-row" style="padding:0 16px 12px"><button class="btn ghost" data-act="data">${ico('download', 16)}わたしのデータ・AI</button><button class="btn ghost" data-act="homeedit">${ico('sliders', 16)}ホームを組む</button></div>`}
      ${weeksHtml(uid)}`);
  }

  // ========== チャネル ==========
  // チャネルのページ：上から、見出しの写真（題だけ）→ シリーズ → このチャネルのストーリーのアーカイブ → 表示の切り替え（TikTok のプロフィールの並び）
  // 表示は3つ：X のような一覧／Instagram のような写真の格子／リール・ショートのような縦長。どれを標準にするかは「編集」で選ぶ
  const VIEWS = [['x', 'list', '一覧（X のように）'], ['grid', 'squares-four', '写真（Instagram のように）'], ['reel', 'reel', '縦長（リール・ショートのように）']];
  const tile = (p, c, view) => { const ph = p.photos && p.photos[0], r = rxOf(p.id);
    const bg = ph ? `url('${String(ph.src).replace(/'/g, '%27')}') center/cover no-repeat,#0c1014` : coverBg(c);
    return `<button class="tile${ph ? ' has-img' : ''}${p.vid ? ' is-reel' : ''}" data-post="${p.id}" style="background:${bg}" aria-label="${esc(p.title)}">${!ph || view === 'reel' ? `<span class="tt">${esc(p.title)}</span>` : ''}<span class="lk">${ico(view === 'reel' ? 'reel' : 'heart', 13)}${r.like}</span>${isSched(p) ? '<span class="sb-b">予約</span>' : ''}</button>`; };
  const listHtml = (list, c, view) => view === 'x' ? `<div class="feed">${list.map(fc).join('')}</div>` : `<div class="pgrid ${view}">${list.map(p => tile(p, c, view)).join('')}</div>`;
  function vcontent(cid, sid, view) {
    const c = chOf(cid), own = c.owner === ME, all = postsOf(c.owner, c.id), ps = sid ? all.filter(p => p.series === sid) : all;
    const sched = (S.sched || []).filter(p => p.channel === c.id && (!sid || p.series === sid));
    return `${own && sched.length ? `<div class="ed-only"><div class="h3">予約中 <small>${sched.length}本 ・ 公開まで自分だけに見えます</small></div>${listHtml(sched, c, view)}<div class="h3">公開中</div></div>` : ''}
      ${ps.length ? listHtml(ps, c, view) : '<p class="note" style="margin-top:14px">まだ日報がありません</p>'}`;
  }
  function chBody(cid, sid = '', view) {
    const c = chOf(cid), all = postsOf(c.owner, c.id), own = c.owner === ME, sers = c.series || [];
    view = view || c.view || 'x';
    const ps = sid ? all.filter(p => p.series === sid) : all;
    const chips = sers.length ? `<div class="ser-row">${[{ id: '', name: 'すべて', icon: '' }, ...sers].map(x => {
      const n = x.id ? all.filter(p => p.series === x.id).length : all.length;
      return `<button class="ser${x.id === sid ? ' on' : ''}" data-ser="${x.id}" data-serch="${c.id}">${x.icon ? esc(x.icon) + ' ' : ''}${esc(x.name)}<span class="n">${n}</span></button>`; }).join('')}</div>` : '';
    const cur = sers.find(x => x.id === sid);
    const days = [...new Set(ps.map(p => p.date))].slice(0, 20);
    const arch = days.length ? `<div class="stories ch-arch">${days.map(dd => { const p = ps.find(x => x.date === dd), ph = p.photos && p.photos[0];
      const bg = ph ? `url('${String(ph.src).replace(/'/g, '%27')}') center/cover no-repeat` : coverBg(c);
      return `<div class="st"><button class="ring arc" data-archc="${c.id}" data-archd="${dd}" data-archs="${sid}" aria-label="${md(dd)} のストーリー"><span class="thumb" style="background:${bg}"></span></button><span class="nm">${md(dd)}</span></div>`; }).join('')}</div>` : '';
    const vi = Math.max(0, VIEWS.findIndex(v => v[0] === view));
    const tabs = `<div class="vtabs" role="tablist" style="--i:${vi}">${VIEWS.map(([k, ic, l]) => `<button role="tab" aria-selected="${k === view}" class="${k === view ? 'on' : ''}" data-view="${k}" data-viewch="${c.id}" aria-label="${l}">${ico(ic, 22)}</button>`).join('')}<i class="vbar"></i></div>`;
    return `
      <div class="ch-head${c.photo ? ' has-photo' : ''}" style="background:${coverBg(c)}">
        <button class="hb hb-back" data-close aria-label="戻る">${ico('caret-left', 20)}</button>
        ${own ? `<div class="hb-r"><button class="hb" data-act="write" data-chpre="${c.id}" data-serpre="${sid}" aria-label="${cur ? '「' + esc(cur.name) + '」に書く' : 'このチャネルに書く'}">${ico('pencil-simple-line', 19)}</button><button class="hb" data-edit="${c.id}" aria-label="編集">${ico('sliders', 19)}</button></div>` : ''}
        ${capHtml(c)}</div>
      ${chips}
      ${cur && cur.sub ? `<p class="ser-sub">${esc(cur.sub)}</p>` : ''}
      ${arch}
      ${tabs}
      <div class="vcontent">${vcontent(c.id, sid, view)}</div>`;
  }
  function openChannel(cid, sid = '') { const c = chOf(cid), pg = page(esc(c.name), chBody(c.id, sid), true); pg.dataset.ch = c.id; const pb = $('.pbody', pg); pb.dataset.ch = c.id; pb.dataset.sid = sid; return pg; }
  // カードが立体的に半回転して、チャネルのページの見出しに着地する（表＝カード、裏＝見出し）
  function flipOpen(card, cid) {
    if (FX.flip) return FX.flip(card, cid);
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; if (reduce) return openChannel(cid);
    const from = card.getBoundingClientRect(), c = chOf(cid);
    const pg = openChannel(cid); pg.classList.add('from-flip'); const head = $('.ch-head', pg); if (!head) return;
    const to = head.getBoundingClientRect(); head.style.visibility = 'hidden';
    const box = document.createElement('div'); box.className = 'flip3d';
    const front = card.cloneNode(true); front.classList.add('face', 'front'); front.removeAttribute('data-ch'); front.style.cssText = `background:${card.style.background}`;
    const back = head.cloneNode(true); back.classList.add('face', 'back'); back.style.visibility = 'visible';
    box.append(front, back); document.body.appendChild(box);
    Object.assign(box.style, { left: from.left + 'px', top: from.top + 'px', width: from.width + 'px', height: from.height + 'px' });
    const dx = to.left - from.left, dy = to.top - from.top;
    const anim = box.animate([
      { transform: 'perspective(1100px) translate(0,0) rotateY(0deg)', width: from.width + 'px', height: from.height + 'px' },
      { transform: `perspective(1100px) translate(${dx * 0.45}px,${dy * 0.45 - 40}px) rotateY(100deg) scale(1.04)`, offset: 0.5 },
      { transform: `perspective(1100px) translate(${dx}px,${dy}px) rotateY(180deg)`, width: to.width + 'px', height: to.height + 'px' },
    ], { duration: 640, easing: 'cubic-bezier(.17,.17,0,1)', fill: 'forwards' });
    anim.onfinish = () => { head.style.visibility = ''; box.remove(); pg.classList.add('landed'); };
  }
  const GRADS = [['#5aa2ff', '#2f6bf2'], ['#5fd08a', '#2e9e5b'], ['#a98bff', '#7349e8'], ['#ffbd5a', '#f08a1c'], ['#4fd1c5', '#1a9c90'], ['#ff9cc0', '#e3568b'], ['#ff8f8f', '#de4b4b']];
  function editChannel(cid) {
    const isNew = !cid; const c = isNew ? { id: 'my-ch-' + Date.now(), owner: ME, name: '', icon: '✨', grad: GRADS[0], tier: 'sub', star: false, series: [] } : { ...chOf(cid), series: (chOf(cid).series || []).map(x => ({ ...x })) };
    const serList = () => c.series.map((x, k) => `<span class="ser-ed">${x.icon ? esc(x.icon) + ' ' : ''}${esc(x.name)}<button type="button" data-rmser="${k}" aria-label="${esc(x.name)} を外す">${ico('x', 12)}</button></span>`).join('') || '<span class="note" style="margin:0">まだありません</span>';
    const el = sheet(`<form class="form"><h3 style="margin:0 0 4px">${isNew ? '新しいチャネル' : 'チャネルを編集'}</h3>
      <label>名前</label><input type="text" name="nm" value="${esc(c.name)}" maxlength="24" placeholder="例：AI × 料理">
      <label>サブタイトル<span class="opt">（写真の上、名前の下に小さく）</span></label><input type="text" name="sb" value="${esc(c.sub || '')}" maxlength="30" placeholder="例：AI × 〇〇 を、毎日ためす">
      <label>カードの写真</label><div class="ph-ed"><div class="ph-prev" style="background:${photoBg(c)}"></div>
        <div class="ph-btns"><label class="btn ghost ph-up">写真を選ぶ<input type="file" name="cph" accept="image/*" hidden></label><button type="button" class="btn ghost" data-rmph ${c.photo ? '' : 'hidden'}>写真を外す</button></div></div>
      <label>シリーズ<span class="opt">（任意・チャネルの中の切り口）</span></label><div class="ser-eds">${serList()}</div>
      <div class="ser-add"><input type="text" name="sn" maxlength="20" placeholder="例：リーズ・ユナイテッド"><button type="button" class="btn ghost" data-addser>追加</button></div>
      <label>色<span class="opt">（写真がないときのカード）</span></label><div class="pick">${GRADS.map((g, i) => `<button type="button" data-g="${i}" style="background:linear-gradient(160deg,${g[0]},${g[1]});width:36px;height:36px;${c.grad[0] === g[0] ? 'outline:3px solid #0c1014;outline-offset:2px' : ''}"></button>`).join('')}</div>
      <label>ホームの置き場</label><div class="pick seg">${[['main', 'メイン（真ん中のカルーセル）'], ['sub', 'サブ（背表紙）'], ['off', '出さない']].map(([k, l]) => `<button type="button" data-tier="${k}" class="${tierOf(c) === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      <label>背表紙の英語の名前<span class="opt">（サブチャンネルで使う）</span></label><input type="text" name="en" value="${esc(c.en || '')}" maxlength="24" placeholder="例：Premier League">
      <label>開いたときの表示</label><div class="pick seg">${VIEWS.map(([k, , l]) => `<button type="button" data-vw="${k}" class="${(c.view || 'x') === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      ${isNew ? '' : '<div class="pick" style="margin-top:8px"><button type="button" data-mv="-1">← 前へ</button><button type="button" data-mv="1">後ろへ →</button></div>'}
      <p class="err" style="color:#de4b4b;font-size:12px;margin:8px 0 0" hidden>名前を入れてください</p>
      <button class="btn" style="margin-top:14px">保存</button></form>`);
    const f = $('form', el);
    let cov = null, covN = 0; // 写真を指で動かす部品（写真があるときだけ読み込む）
    const cover = async () => { const n = ++covN; if (cov) { cov.destroy(); cov = null; } if (!c.photo || !FX.cover) return; const k = await FX.cover(f, c); if (n !== covN || !f.isConnected) { if (k) k.destroy(); return; } cov = k; };
    cover();
    f.addEventListener('click', e => {
      const tr = e.target.closest('[data-tier]'); if (tr) { c.tier = tr.dataset.tier; $$('[data-tier]', f).forEach(b => b.classList.toggle('on', b === tr)); return; }
      const vw = e.target.closest('[data-vw]'); if (vw) { c.view = vw.dataset.vw; $$('[data-vw]', f).forEach(b => b.classList.toggle('on', b === vw)); return; }
      const g = e.target.closest('[data-g]'); if (g) { c.grad = GRADS[+g.dataset.g]; $$('[data-g]', f).forEach(b => b.style.outline = b === g ? '3px solid #1d2340' : ''); }
      const rs = e.target.closest('[data-rmser]'); if (rs) { c.series.splice(+rs.dataset.rmser, 1); $('.ser-eds', f).innerHTML = serList(); return; }
      if (e.target.closest('[data-addser]')) { const v = f.sn.value.trim(); if (!v) return; c.series.push({ id: c.id + '-s' + Date.now().toString(36), name: v, icon: '' }); f.sn.value = ''; $('.ser-eds', f).innerHTML = serList(); return; }
      if (e.target.closest('[data-rmph]')) { delete c.photo; delete c.photo0; delete c.crop; cover(); $('.ph-prev', f).style.background = photoBg(c); e.target.closest('[data-rmph]').hidden = true; return; }
      const mv = e.target.closest('[data-mv]');
      if (mv) { const i = S.channels.findIndex(x => x.id === cid); const mine = S.channels.map((x, k) => [x, k]).filter(([x]) => x.owner === ME).map(([, k]) => k); const pos = mine.indexOf(i), to = mine[pos + +mv.dataset.mv];
        if (to != null) { [S.channels[i], S.channels[to]] = [S.channels[to], S.channels[i]]; saveCh(); renderAll(); toast('並びを変えました'); } }
    });
    f.nm.addEventListener('input', () => $('.err', f).hidden = true);
    f.cph.addEventListener('change', async () => { const fl = f.cph.files[0]; if (!fl) return; c.photo = await shrink(fl); delete c.photo0; delete c.crop; $('.ph-prev', f).style.background = photoBg(c); $('[data-rmph]', f).hidden = false; cover(); });
    f.sn.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('[data-addser]', f).click(); } });
    f.onsubmit = e => {
      e.preventDefault(); const nm = f.nm.value.trim(); if (!nm) { $('.err', f).hidden = false; return; }
      if (cov && cov.touched()) Object.assign(c, cov.save());
      c.tier = tierOf(c); Object.assign(c, { name: nm, sub: f.sb.value.trim(), en: f.en.value.trim(), star: c.tier === 'main' });
      if (isNew) S.channels.push(c); else S.channels[S.channels.findIndex(x => x.id === cid)] = c;
      if (!saveCh()) { $('.err', f).textContent = '端末の保存がいっぱいです。写真を小さくするか外してください'; $('.err', f).hidden = false; return; }
      closeTop(); renderAll(); toast(isNew ? 'チャネルを作りました' : '保存しました');
    };
  }

  // ========== 動きのある部品（ギミック） ==========
  // ① スライドして決める：つまみを右へ。途中で離すと弾んで戻る。端まで行くと「済」の丸い札に変わる
  const slideHtml = (label, done = '投稿しました') => `<div class="slide" data-done="${esc(done)}"><div class="fill"></div><span class="lbl">${esc(label)}</span><span class="ok">${ico('check', 18)}${esc(done)}</span>
    <button type="button" class="knob" aria-label="${esc(label)}（Enter でも決まります）">${ico('arrow-right', 20)}</button></div>`;
  function slide(el, onDone) {
    const knob = $('.knob', el), fill = $('.fill', el), lbl = $('.lbl', el);
    let x0 = 0, x = 0, drag = false, moved = 0;
    const max = () => el.clientWidth - knob.offsetWidth - 8;
    const set = v => { x = Math.max(0, Math.min(max(), v)); const r = x / max(); knob.style.transform = `translateX(${x}px)`; fill.style.width = `${x + knob.offsetWidth + 8}px`; lbl.style.opacity = String(Math.max(0, 1 - r * 1.6)); el.style.setProperty('--p', r.toFixed(3)); };
    const back = () => { el.classList.add('spring'); set(0); setTimeout(() => el.classList.remove('spring'), 520); };
    const finish = () => { el.classList.add('spring'); set(max()); setTimeout(() => {
      if (onDone() === false) { el.classList.add('shake'); setTimeout(() => { el.classList.remove('shake'); back(); }, 420); return; }
      el.classList.add('done'); }, 180); };
    knob.addEventListener('pointerdown', e => { if (el.classList.contains('done')) return; drag = true; moved = 0; x0 = e.clientX - x; knob.setPointerCapture(e.pointerId); el.classList.remove('spring'); el.classList.add('held'); });
    knob.addEventListener('pointermove', e => { if (!drag) return; moved = Math.max(moved, Math.abs(e.clientX - x0 - x)); set(e.clientX - x0); });
    const up = () => { if (!drag) return; drag = false; el.classList.remove('held');
      if (x >= max() * 0.88) finish(); else if (moved < 4 && x < 6) { el.classList.add('spring'); set(36); setTimeout(back, 260); toast('右へスライドしてください'); } else back(); };
    knob.addEventListener('pointerup', up); knob.addEventListener('pointercancel', up);
    knob.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); finish(); } });
    return { reset: () => { el.classList.remove('done'); back(); }, finish };
  }
  // ② 同期のバー：文字が溝に転がり込み、バーが少し止まりながら伸びて、チェックに変わる
  function relay(btn, work, doneLabel) {
    if (btn.classList.contains('run')) return;
    const old = btn.innerHTML; btn.classList.add('run'); btn.innerHTML = `<span class="r-old">${old}</span><span class="r-bar"><i></i></span>`;
    const job = Promise.resolve().then(work).then(v => v !== false, () => false);
    setTimeout(async () => { const ok = await job;
      btn.classList.remove('run'); btn.classList.add(ok ? 'ok' : 'ng'); btn.innerHTML = ok ? `${ico('check', 18)}${esc(doneLabel)}` : 'うまくいきませんでした';
      setTimeout(() => { btn.classList.remove('ok', 'ng'); btn.innerHTML = old; }, 1800); }, 900);
  }
  // ③ インクの点：白黒のボタンは、押すと文末の点が広がって、ボタンが黒に満ちる（.btn.ghost すべて）
  document.addEventListener('pointerdown', e => { const b = e.target.closest('.btn.ghost'); if (!b) return; b.classList.remove('inked'); void b.offsetWidth; b.classList.add('inked'); setTimeout(() => b.classList.remove('inked'), 650); });

  // ========== 書く ==========
  function shrink(file, max = 900) {
    return new Promise(res => { const img = new Image(); img.onload = () => { const s = Math.min(1, max / Math.max(img.width, img.height)); const cv = document.createElement('canvas'); cv.width = img.width * s; cv.height = img.height * s; cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); res(cv.toDataURL('image/jpeg', .8)); URL.revokeObjectURL(img.src); }; img.src = URL.createObjectURL(file); });
  }
  // ========== 音声入力（Web Speech API。iPhone の Safari・Android/PC の Chrome で動く。https のときだけ） ==========
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let VOICE = null; // いま聞いているもの
  function voiceTo(field, btn, onText) {
    if (VOICE) { const same = VOICE.btn === btn; VOICE.stop(); if (same) return; }
    if (!SR) { micHelp('none', field); return; }
    const rec = new SR(); rec.lang = 'ja-JP'; rec.continuous = true; rec.interimResults = true;
    let base = field.value, fin = null, on = true, heard = false;
    const done = () => { btn.classList.remove('rec'); btn.setAttribute('aria-pressed', 'false'); if (VOICE === v) VOICE = null; if (onText) onText(false); };
    const v = { btn, stop() { on = false; try { rec.stop(); } catch (e) {} done(); } };
    rec.onaudiostart = () => { heard = true; };
    rec.onresult = e => { heard = true; let f = '', m = ''; for (const r of e.results) { if (r.isFinal) f += r[0].transcript; else m += r[0].transcript; }
      fin = base + f; field.value = fin + m; if (onText) onText(true); };
    rec.onerror = e => { if (/not-allowed/.test(e.error)) { on = false;
        // 一度聞けていたのに止まったとき（iPhone は話の切れ目で止まり、自動で再開できない）は、許可の問題ではないので静かに終える
        if (!heard) { v.stop(); micHelp(e.error === 'service-not-allowed' ? 'service' : 'mic', field); } }
      else if (e.error === 'audio-capture') { on = false; toast('マイクが見つかりません'); } };
    rec.onend = () => { if (fin != null) { base = fin; field.value = fin; fin = null; } // 話の切れ目で止まっても、止めるまで聞き続ける
      if (on && VOICE === v && field.isConnected) { try { rec.start(); return; } catch (e) {} } done(); };
    VOICE = v; btn.classList.add('rec'); btn.setAttribute('aria-pressed', 'true');
    try { rec.start(); } catch (e) { done(); }
  }
  // マイクが使えないとき：ブラウザから iPhone の「設定」アプリを直接開くことはできない（Apple が許していない）ので、手順をその場で出す
  function micHelp(kind, field) {
    const chrome = /CriOS/.test(navigator.userAgent);
    const steps = kind === 'service'
      ? ['「設定」アプリ →「一般」→「キーボード」', '「音声入力」をオンにする', 'この画面に戻って、もう一度マイクを押す']
      : !IOS ? ['アドレスバーの左の鍵のマーク（サイトの情報）を押す', '「マイク」を「許可」にする', 'ページを読み込み直して、もう一度マイクを押す']
      : chrome ? ['「設定」アプリ →「アプリ」→「Chrome」', '「マイク」をオンにする', 'この画面に戻って、もう一度マイクを押す']
      : ['アドレスバーのメニュー（「ぁあ」か「…」）→「Webサイトの設定」→「マイク」を「許可」', 'メニューに無いとき：「設定」アプリ →「アプリ」→「Safari」→ 下の「マイク」を「許可」', 'この画面に戻って、もう一度マイクを押す'];
    const head = kind === 'none' ? 'このブラウザは、ページの音声入力に対応していません' : kind === 'service' ? 'iPhone の音声入力がオフになっています' : 'マイクが許可されていません';
    const el = sheet(`<div class="form mic-help"><h3>${head}</h3>
      ${kind === 'none' ? '<p class="mh-p">キーボードのマイクなら話して入れられます。</p>' : `<p class="mh-p">ブラウザから iPhone の「設定」を直接開くことはできないので、次の手順で許可してください。</p><ol class="mh-steps">${steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>`}
      <div class="mh-btns"><button type="button" class="btn" data-mh="kb">${ico('microphone', 16)}キーボードのマイクで話す</button><button type="button" class="btn ghost" data-close>閉じる</button></div></div>`);
    el.addEventListener('click', e => { if (e.target.closest('[data-mh="kb"]')) { closeTop(); if (field) field.focus(); toast('キーボードのマイクを押して話してください'); } });
  }
  // 録音して Cloudflare の Worker に送る（iPhone のホーム画面アプリでも動く。Web Speech API は Worker の URL が無いときだけ使う）
  const VOICE_URL = () => local.get('voiceUrl', '') || (typeof VOICE_CFG !== 'undefined' && VOICE_CFG.url) || '';
  let REC = null;
  const recMime = () => (window.MediaRecorder ? ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg'].find(t => MediaRecorder.isTypeSupported(t)) : '') || '';
  async function recStart(btn, onStop, onTick) {
    if (!navigator.mediaDevices || !window.MediaRecorder) { micHelp('none', null); return; }
    let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch (e) { if (e && e.name === 'NotFoundError') toast('マイクが見つかりません'); else micHelp('mic', null); return; }
    const mime = recMime(), mr = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined), parts = [], t0 = Date.now();
    const R = REC = { btn, stop() { if (mr.state !== 'inactive') mr.stop(); } };
    mr.ondataavailable = e => { if (e.data && e.data.size) parts.push(e.data); };
    const tick = setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000); if (onTick) onTick(s); if (s >= 180) R.stop(); }, 250);
    mr.onstop = () => { clearInterval(tick); stream.getTracks().forEach(t => t.stop()); if (REC === R) REC = null; btn.classList.remove('rec'); btn.setAttribute('aria-pressed', 'false');
      onStop(new Blob(parts, { type: mr.mimeType || mime || 'audio/mp4' }), (Date.now() - t0) / 1000); };
    mr.start(1000); btn.classList.add('rec'); btn.setAttribute('aria-pressed', 'true'); if (onTick) onTick(0);
  }
  async function voiceSend(blob, mode, extra = {}) {
    const fd = new FormData(); const ext = /mp4|m4a|aac/.test(blob.type) ? 'm4a' : /ogg/.test(blob.type) ? 'ogg' : 'webm';
    fd.append('audio', blob, 'voice.' + ext); fd.append('mode', mode);
    fd.append('words', [...new Set([...S.channels.filter(c => c.owner === ME).map(c => c.name), ...(typeof FAVS !== 'undefined' ? FAVS.flatMap(g => g.items.map(i => i.name)) : []), 'Cloudflare', 'Welcolumn'])].join('、').slice(0, 300)); Object.entries(extra).forEach(([k, v]) => { if (v) fd.append(k, v); });
    const r = await fetch(VOICE_URL().replace(/\/?$/, '').replace(/\/voice$/, '') + '/voice', { method: 'POST', body: fd });
    const j = await r.json().catch(() => ({})); if (!r.ok || j.error) throw new Error(j.error || 'つながりませんでした（' + r.status + '）'); return j;
  }
  const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  // 欄の右の小さなマイク：録音→書き起こしだけ（整えない）
  function micTo(field, btn, onText) {
    if (!VOICE_URL()) return voiceTo(field, btn, onText);
    if (REC) { const same = REC.btn === btn; REC.stop(); if (same) return; }
    recStart(btn, async (blob, sec) => { if (sec < .8) return;
      btn.classList.add('busy'); try { const j = await voiceSend(blob, 'raw'); const add = String(j.raw || '').trim();
        field.value = field.value.trim() ? field.value.replace(/\s+$/, '') + (field.tagName === 'TEXTAREA' ? '\n' : '') + add : add; field.dispatchEvent(new Event('input', { bubbles: true })); }
      catch (e) { toast(e.message); } btn.classList.remove('busy'); if (onText) onText(false); });
  }
  const DEF_VSTYLE = '話し言葉を、読みやすい日報の文に整える。内容は足さない・変えない。';
  // 長い文を大きく開く：閉じるとき（完了・外をタップ）に、直した内容を元の欄へ戻す
  function openBigText(field, label) {
    const el = sheet(`<div class="form bigtx"><div class="bt-h"><h3>${esc(label)}</h3><button type="button" class="btn bt-done" data-btdone>完了</button></div><textarea name="bt" aria-label="${esc(label)}">${esc(field.value)}</textarea></div>`, 'tall');
    const ta = $('textarea', el);
    el._stop = () => { field.value = ta.value; field.dispatchEvent(new Event('input', { bubbles: true })); };
    el.addEventListener('click', e => { if (e.target.closest('[data-btdone]')) closeTop(); });
  }
  const autoTitle = t => { const s = String(t || '').trim().split(/[。！？!?\n]/)[0].trim(); return s.length > 24 ? s.slice(0, 24) + '…' : s; };

  function openWrite(title = '', chPre = '', serPre = '', modeIn = '') {
    const mine = myChannels(); let cid = chPre || local.get('homeCh', null) || (mine[0] && mine[0].id); let photo = null;
    if (!mine.some(c => c.id === cid)) cid = mine[0] && mine[0].id;
    // シリーズは任意。前にそのチャネルで選んだものを最初から選んでおく
    const lastSer = local.get('lastSer', {}); let sid = serPre || lastSer[cid] || '';
    const serHtml = () => { const c = chOf(cid), xs = c.series || []; if (!xs.some(x => x.id === sid)) sid = '';
      return xs.length ? `<label>シリーズ</label><div class="pick ser-pick">${[{ id: '', name: 'なし' }, ...xs].map(x => `<button type="button" data-sid="${x.id}" class="${x.id === sid ? 'on' : ''}">${x.icon ? esc(x.icon) + ' ' : ''}${esc(x.name)}</button>`).join('')}</div>` : ''; };
    // 書き方：＋を右へはじく＝話す／左へはじく＝テキスト。タップだけなら前回の書き方。その書き方だけを出す
    const mode = modeIn === 'voice' || modeIn === 'text' ? modeIn : (local.get('wmode', 'text') === 'voice' ? 'voice' : 'text'); local.set('wmode', mode);
    // チャネル：写真を丸く切った小さな円。メイン→サブチャンネルの順に左から。端で止まる（ホームに出さないチャネルは、いま選んでいるときだけ最後に）
    const list = [...mains(), ...subsOf()]; const cur = chOf(cid); if (cur && !list.some(c => c.id === cid)) list.push(cur);
    const clItem = c => `<button type="button" class="cl${c.id === cid ? ' on' : ''}" data-cid="${c.id}" aria-label="${esc(c.name)}"><span class="cl-c" style="background:${coverBg(c)}">${c.photo ? '' : `<b>${esc(c.icon || c.name.slice(0, 1))}</b>`}</span><span class="nm">${esc(c.name)}</span></button>`;
    const el = sheet(`<form class="form wform m-${mode}">
      <div class="w-top"><h3>${mode === 'voice' ? `${ico('microphone', 18)}話して書く` : `${ico('pencil-simple-line', 18)}テキストで書く`}</h3></div>
      <p class="note w-note">試作版：投稿はこの端末の中だけに保存されます</p>
      <div class="g-tt"><label>タイトル</label><div class="mic-in"><input type="text" name="tt" maxlength="40" value="${esc(title)}" placeholder="${mode === 'voice' ? 'ひとことで（空なら、話した最初のひとこと）' : 'ひとことで'}"><button type="button" class="mic" data-mic="tt" aria-label="タイトルを声で入れる" aria-pressed="false">${ico('microphone', 18)}</button></div></div>
      <div class="g-voice"><button type="button" class="vbig" data-mic="tx" aria-label="話して書く" aria-pressed="false">${ico('microphone-fill', 34)}</button>
        <p class="vhint">タップして話す</p></div>
      <div class="g-tx"><div class="v-tools">
        <details class="v-style"><summary>${ico('sliders', 14)}整え方<span class="vs-now"></span></summary><textarea name="vs" rows="3" placeholder="例：です・ます調にしない。箇条書き3つにまとめる"></textarea></details>
        <details class="v-raw"><summary>${ico('microphone', 14)}話したまま</summary><p class="v-raw-t"></p><button type="button" class="btn ghost" data-useraw>話したままを本文にする</button></details></div>
        <label>${mode === 'voice' ? '話した内容' : '本文'}</label><div class="mic-in"><textarea name="tx" placeholder="${mode === 'voice' ? '話した言葉が、ここに出ます（あとから直せます）' : 'やったこと・わかったこと。出所は [1] のように番号で'}"></textarea><button type="button" class="mic" data-mic="tx" aria-label="本文を声で入れる" aria-pressed="false">${ico('microphone', 18)}</button></div></div>
      <div class="g-ch"><label>チャネル<b class="cl-cur"></b></label><div class="chloop" aria-label="チャネル（横にスクロールしてタップ）"><div class="cl-track">${list.map(clItem).join('')}</div></div></div>
      <div class="ser-slot">${serHtml()}</div>
      <div class="g-ph"><div class="photo-in"><label class="ph-add">${ico('camera', 18)}<span>写真を添える</span><input type="file" name="ph" accept="image/*" hidden></label><span class="ph-prev" hidden><img alt=""><button type="button" data-rmphoto aria-label="写真を外す">${ico('x', 12)}</button></span></div></div>
      <div class="g-when"><label>投稿日</label>
      <div class="when-pick"><button type="button" class="wp on" data-wp="now">今すぐ</button><button type="button" class="wp" data-wp="set">${ico('calendar-blank', 16)}日時を選ぶ</button></div>
      <input type="datetime-local" name="wd" class="wd" hidden><p class="when-note" hidden></p></div>
      <p class="err" style="color:#de4b4b;font-size:12px;margin:8px 0 0" hidden></p>
      <div class="g-slide" style="margin-top:16px">${slideHtml('スライドして投稿')}</div></form>`);
    const f = $('form', el), err = $('.err', f);
    let wmode = 'now';
    const curName = () => { const c = chOf(cid); $('.cl-cur', f).textContent = c ? c.name : ''; };
    curName();
    // 左端から並べる。選んでいるチャネルが見えないときだけ、見えるところまで送る
    const loop = $('.chloop', f);
    requestAnimationFrame(() => { const b = $('.cl.on', loop); if (!b) return; const r = b.getBoundingClientRect(), lr = loop.getBoundingClientRect();
      if (r.right > lr.right - 12) loop.scrollLeft += r.right - lr.right + 40; });
    el._stop = () => { if (VOICE) VOICE.stop(); if (REC) REC.stop(); };
    const vhint = $('.vhint', f), raws = []; let think = null; // think＝整えている間の表示
    const vs = f.vs; vs.value = local.get('voiceStyle', DEF_VSTYLE); const vsNow = () => { $('.vs-now', f).textContent = '：' + (vs.value.trim() || '指定なし'); }; vsNow();
    vs.addEventListener('input', () => { local.set('voiceStyle', vs.value); vsNow(); });
    $('.v-style', f).hidden = !VOICE_URL(); // 整えるのは Cloudflare につながっているときだけ
    if (mode === 'voice') { f.tx.readOnly = true; f.tx.addEventListener('click', () => openBigText(f.tx, '話した内容')); }
    const bigMic = btn => {
      if (!VOICE_URL()) { voiceTo(f.tx, btn, onVoice); onVoice(); return; }
      if (REC) { REC.stop(); return; }
      if (btn.classList.contains('busy')) return; if (think) { think.off(); think = null; }
      recStart(btn, async (blob, sec) => {
        if (sec < .8) { vhint.textContent = '短すぎました。もう一度タップして話す'; return; }
        btn.classList.add('busy'); vhint.textContent = '書き起こして、整えています…'; if (FX.think) { think = FX.think(vhint); vhint.hidden = true; }
        try {
          const j = await voiceSend(blob, 'edit', { style: vs.value.trim(), mystyle: local.get('mystyle', ''), channel: (chOf(cid) || {}).name, before: f.tx.value.trim() });
          raws.push(j.raw); f.tx.value = f.tx.value.trim() ? f.tx.value.replace(/\s+$/, '') + '\n\n' + j.body : j.body;
          if (!f.tt.value.trim() && j.title) f.tt.value = j.title;
          $('.v-raw-t', f).textContent = raws.join('\n\n');
          vhint.textContent = j.warn || (think ? '続けるなら、もう一度タップして話す' : 'できました。続けるなら、もう一度タップして話す'); if (think) think.done();
        } catch (e) { vhint.textContent = e.message + '。もう一度タップして話す'; if (think) think.off(); think = null; }
        vhint.hidden = false; btn.classList.remove('busy'); err.hidden = true;
      }, s => { vhint.textContent = `録音中 ${mmss(s)} ・ もう一度タップで止める`; });
    };
    const onVoice = () => { err.hidden = true;
      vhint.textContent = $('.vbig', f).classList.contains('rec') ? '聞いています… もう一度タップで止める' : (f.tx.value.trim() ? 'タップで続きを話す' : 'タップして話す'); };
    const noteW = () => { const n = $('.when-note', f); if (wmode === 'now' || !f.wd.value) { n.hidden = true; return; }
      const [d, t] = f.wd.value.split('T'); const fut = f.wd.value > nowStamp();
      n.textContent = fut ? `${md(d)}（${WD[parseD(d).getDay()]}）${t} に公開します。それまでは自分にだけ見えます` : `${md(d)}（${WD[parseD(d).getDay()]}）${t} の日報として、その日に並びます`; n.hidden = false; };
    f.wd.addEventListener('input', noteW);
    f.addEventListener('click', e => {
      const mic = e.target.closest('[data-mic]'); if (mic) { if (mic.classList.contains('vbig')) return bigMic(mic); return micTo(f[mic.dataset.mic], mic, () => { err.hidden = true; }); }
      if (e.target.closest('[data-useraw]')) { if (!raws.length) return toast('まだ話していません'); f.tx.value = raws.join('\n\n'); toast('話したままを本文にしました'); return; }
      if (e.target.closest('[data-rmphoto]')) { photo = null; f.ph.value = ''; $('.ph-prev', f).hidden = true; return; }
      const wp = e.target.closest('[data-wp]'); if (wp) { wmode = wp.dataset.wp; $$('[data-wp]', f).forEach(x => x.classList.toggle('on', x === wp)); f.wd.hidden = wmode === 'now'; if (wmode === 'set' && !f.wd.value) f.wd.value = nowStamp(); noteW(); return; }
      const sb = e.target.closest('[data-sid]'); if (sb) { sid = sb.dataset.sid; $$('[data-sid]', f).forEach(x => x.classList.toggle('on', x === sb)); return; }
      const b = e.target.closest('[data-cid]'); if (!b) return;
      cid = b.dataset.cid; $$('[data-cid]', f).forEach(x => x.classList.toggle('on', x.dataset.cid === cid)); curName();
      sid = (local.get('lastSer', {}))[cid] || ''; $('.ser-slot', f).innerHTML = serHtml(); err.hidden = true; });
    f.tt.addEventListener('input', () => { err.hidden = true; });
    f.ph.addEventListener('change', async () => { const fl = f.ph.files[0]; if (!fl) return; photo = await shrink(fl); const pv = $('.ph-prev', f); $('img', pv).src = photo; pv.hidden = false; });
    const sl = slide($('.slide', f), () => post());
    f.onsubmit = e => { e.preventDefault(); sl.finish(); };
    const post = () => {
      if (VOICE) VOICE.stop(); if (REC) REC.stop();
      if (!cid) { err.textContent = 'チャネルを選んでください'; err.hidden = false; return false; }
      if (!f.tt.value.trim() && mode === 'voice' && f.tx.value.trim()) f.tt.value = autoTitle(f.tx.value);
      if (!f.tt.value.trim()) { err.textContent = mode === 'voice' ? 'タイトルを入れるか、マイクを押して話してください' : 'タイトルを入れてください'; err.hidden = false; return false; }
      const now = new Date(); const [wdD, wdT] = wmode === 'set' && f.wd.value ? f.wd.value.split('T') : [TODAY_S, `${pad(now.getHours())}:${pad(now.getMinutes())}`];
      if (sid) { const ls = local.get('lastSer', {}); ls[cid] = sid; local.set('lastSer', ls); }
      const p = { id: 'my-' + now.getTime(), user: ME, channel: cid, series: sid || undefined, date: wdD, time: wdT, title: f.tt.value.trim(), text: f.tx.value.trim(), photos: photo ? [{ src: photo }] : [], refs: [] };
      const list = local.get('myposts', []); list.unshift(p);
      if (!local.set('myposts', list)) { err.textContent = '端末の保存がいっぱいです。写真を外してください'; err.hidden = false; return false; }
      const okt = $('.slide .ok', f); if (okt && isSched(p)) okt.lastChild.textContent = '予約しました';
      const msg = isSched(p) ? `${whenFull(p)} に公開します（予約）` : wmode === 'set' ? `${whenFull(p)} の日報として並べました` : '投稿しました（試作版：この端末だけ）';
      if (FX.posted) FX.posted();
      setTimeout(() => { closeTop(); refresh(false).then(() => toast(msg)); }, 700); return true;
    };
  }

  // ========== ストーリー ==========
  function openStory(uid, dayList) {
    const queue = dayList ? [uid] : [uid, ...USERS.map(u => u.id).filter(id => id !== uid && todayOf(id).length && S.seen[id] !== TODAY_S)];
    if (!dayList && !todayOf(uid).length) { if (uid === ME) openWrite(); else toast('今日の日報はまだありません'); return; }
    let ui = 0, pi = 0, t0 = 0, raf = 0, paused = false; const DUR = 5000;
    const el = document.createElement('div'); el.className = 'story'; layers().appendChild(el);
    const show = () => {
      const u = userOf(queue[ui]), list = dayList || todayOf(u.id), p = list[pi], c = chOf(p.channel), ph = p.photos && p.photos[0];
      if (!dayList) { S.seen[u.id] = TODAY_S; local.set('seen', S.seen); }
      el.innerHTML = `<div class="segs">${list.map((_, i) => `<i><b style="width:${i < pi ? 100 : 0}%"></b></i>`).join('')}</div>
        <div class="sh">${av(u)}<span><b>${esc(u.name)}</b> <small>${p.time || ''}</small></span><button class="x" data-sx aria-label="閉じる">${ico('x', 22)}</button></div>
        <div class="sb" style="background:${ph ? `url('${ph.src.replace(/'/g, '%27')}')` : photoBg(c)};background-size:cover;background-position:center">
          <button class="tapL" data-sp aria-label="前へ"></button><button class="tapR" data-sn aria-label="次へ"></button>
          <span class="cchip glass" style="align-self:flex-start">${chLabel(p)}</span>
          <h3>${esc(p.title)}</h3><button class="btn" data-sopen="${p.id}">日報を読む</button></div>`;
      t0 = performance.now();
    };
    const next = () => { const n = (dayList || todayOf(queue[ui])).length; if (pi < n - 1) pi++; else if (ui < queue.length - 1) { ui++; pi = 0; } else return stop(); show(); };
    const prev = () => { if (pi > 0) pi--; else if (ui > 0) { ui--; pi = 0; } show(); };
    const tick = now => { if (!paused) { const k = Math.min(1, (now - t0) / DUR); const b = $$('.segs b', el)[pi]; if (b) b.style.width = k * 100 + '%'; if (k >= 1) next(); } else t0 = now - (parseFloat(($$('.segs b', el)[pi] || {}).style?.width || 0) / 100) * DUR; raf = requestAnimationFrame(tick); };
    const stop = () => { cancelAnimationFrame(raf); el.remove(); renderHome(); };
    el._stop = () => cancelAnimationFrame(raf);
    el.addEventListener('click', e => {
      if (e.target.closest('[data-sx]')) return stop();
      if (e.target.closest('[data-sn]')) return next();
      if (e.target.closest('[data-sp]')) return prev();
      const o = e.target.closest('[data-sopen]'); if (o) { stop(); openPost(o.dataset.sopen); }
    });
    el.addEventListener('pointerdown', () => paused = true); el.addEventListener('pointerup', () => paused = false);
    show(); raf = requestAnimationFrame(tick);
  }

  // ========== 切り替え・全体 ==========
  function go(tab) {
    const from = S.tab; S.tab = tab; $$('.tab').forEach(s => s.hidden = s.id !== 'tab-' + tab); $$('.tabbar button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    while (stack().length) closeTop(from !== tab);
    capMove(); if (FX.tab) FX.tab(from, tab); if (tab === 'me' && from !== tab && FX.numbers) FX.numbers($('#tab-me'));
    if (tab === 'home' && S.spotLayout) requestAnimationFrame(S.spotLayout);
  }
  // 選んだタブの後ろのカプセル（Apple Music のタブと同じ）。ばねで次のタブへ動く
  function capMove() {
    const cap = $('.tb-cap'), b = $(`.tabbar button[data-tab="${S.tab}"]`); if (!cap) return;
    if (!b) { cap.style.opacity = '0'; return; }
    cap.style.opacity = '1'; cap.style.width = b.offsetWidth + 'px'; cap.style.transform = `translateX(${b.offsetLeft}px)`;
  }
  window.addEventListener('resize', () => capMove());
  // 書くタブ：いま開いているチャネル（なければホームの真ん中のチャネル）に書く。mode＝'voice'｜'text'（タップだけなら前回の書き方）
  function writeFromTab(btn, mode) {
    const pg = stack().reverse().find(x => x.classList.contains('page') && x.dataset.ch);
    const cid = pg ? pg.dataset.ch : curNb(); const sid = pg ? ($('.pbody', pg).dataset.sid || '') : '';
    openWrite('', cid, sid, mode);
  }
  // ＋を押したまま右へはじく＝マイクで話す、左へはじく＝テキスト。はじく間、茶色の札がにゅっと伸びて、うっすらアイコンが見える
  function flickInit() {
    const b = $('.tabbar .tb-write'); if (!b || b._flick) return; b._flick = true;
    const wb = () => $('.wbtn', b); let d = null;
    const show = dx => { const k = Math.max(-1, Math.min(1, dx / 56)); const w = wb(); if (!w) return;
      w.style.setProperty('--r', Math.max(0, k).toFixed(3)); w.style.setProperty('--l', Math.max(0, -k).toFixed(3)); w.style.setProperty('--fx', k.toFixed(3)); };
    b.addEventListener('pointerdown', e => { d = { sx: e.clientX, dx: 0, id: e.pointerId }; try { b.setPointerCapture(e.pointerId); } catch (er) {} const w = wb(); if (w) w.classList.add('hold'); });
    b.addEventListener('pointermove', e => { if (!d) return; d.dx = e.clientX - d.sx; if (Math.abs(d.dx) > 6) show(d.dx); });
    const end = e => { if (!d) return; const dx = d.dx; d = null; const w = wb(); if (w) w.classList.remove('hold'); show(0);
      if (e.type === 'pointercancel' || Math.abs(dx) < 26) return; // 短い動きはタップとして、ふつうの click に任せる
      b._flickAt = Date.now(); writeFromTab(b, dx > 0 ? 'voice' : 'text'); };
    b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end);
  }
  function renderMe() {
    const u = userOf(ME), ps = postsOf(ME), chs = S.channels.filter(c => c.owner === ME);
    const el = $('#tab-me'); if (!el) return; const keepCases = el.querySelector('.cases');
    el.innerHTML = `<div class="prof">${av(u)}<div><b>${esc(u.name)}</b><p>${esc(u.bio || '')}</p></div></div>
      <div class="stats"><div><b>${ps.length}</b>日報</div><div><b>${chs.length}</b>チャネル</div><div><b>${streak()}</b>連続日数</div></div>
      <div class="d-row" style="padding:0 16px 12px"><button class="btn ghost" data-act="data">${ico('download', 16)}わたしのデータ・AI</button><button class="btn ghost" data-act="homeedit">${ico('sliders', 16)}ホームを組む</button></div>
      ${(S.sched || []).length ? `<div class="h3">予約中 <small>${S.sched.length}本</small></div><div class="feed sched-feed">${S.sched.map(fc).join('')}</div>` : ''}
      <div class="cases-slot"></div>`;
    // 「今週」の欄はやめて「取り組み」（cases.js）。1分ごとの描き直しで開いた地図が閉じないよう、前の取り組みの欄をそのまま戻す
    const slot = el.querySelector('.cases-slot');
    if (keepCases) slot.replaceWith(keepCases); else if (typeof WCASES !== 'undefined') { slot.outerHTML = WCASES.html(); WCASES.init(el); } else slot.remove();
  }
  function renderAll() { renderHome(); renderGallery(); renderFeed(); renderDM(); renderMe(); tabIcons(); }
  // 右上：ふだんは閲覧モード（みんなに見えている画面）。押すと編集モード（ノートの写真・アイコン、予約中、新しいノート、ホームを組む）
  function setMode(edit, quiet) {
    S.edit = edit; document.body.classList.toggle('editor', edit); local.set('mode', edit ? 'edit' : 'view');
    const b = $('#modeBtn'); if (b) { b.classList.toggle('on', edit); b.setAttribute('aria-pressed', String(edit)); b.setAttribute('aria-label', edit ? '閲覧モードにもどす' : '編集モードにする');
      b.innerHTML = `${ico('pencil-simple-line', 18)}<span>${edit ? '編集中' : ''}</span>`; }
    if (typeof favsRefresh === 'function' && $('.favs-box')) favsRefresh();
    if (!quiet) toast(edit ? '編集モード：ノートの写真・アイコンや、予約中の日報が出ます' : '閲覧モード：みんなに見えている画面です');
  }
  // 下のタブ：絵文字をやめて線のアイコン。選択中は塗り（Instagram と同じ）。文字は読み上げ用に残す
  function tabIcons() {
    flickInit();
    const map = { home: 'house', gallery: 'squares-four', me: 'user', feed: 'newspaper', dm: 'chat-circle' };
    $$('.tabbar button').forEach(b => { const ti = $('.ti', b); if (!ti || ti.dataset.done) return; ti.dataset.done = '1';
      ti.innerHTML = b.dataset.tab === 'write' ? `<span class="wbtn"><i class="wl"><span class="wh">${ico('pencil-simple-line', 15)}</span></i><i class="wr"><span class="wh">${ico('microphone', 15)}</span></i><b>${ico('plus', 20)}</b></span>` : `<span class="o">${ico(map[b.dataset.tab], 24)}</span><span class="f">${ico(map[b.dataset.tab] + '-fill', 24)}</span>`; });
    requestAnimationFrame(capMove);
  }
  // 自分の日報を直した・消したときは、ネットを待たずに手元の分で描き直す
  async function quick() { await load(true); if (FX.idle) await FX.idle(); const ft = $('#tab-feed').scrollTop; renderAll(); $('#tab-feed').scrollTop = ft; }
  async function refresh(full) {
    const before = new Set(S.posts.map(p => p.id)); if (full) await load(); else await load();
    const fresh = S.posts.filter(p => !before.has(p.id)).length;
    const feedTop = $('#tab-feed').scrollTop; renderAll(); $('#tab-feed').scrollTop = feedTop; return fresh;
  }

  document.addEventListener('click', e => {
    const t = e.target;
    if (t.closest('[data-close]')) return closeTop();
    const vw = t.closest('.vtabs [data-view]'); if (vw) { const pb = vw.closest('.pbody'), vt = vw.closest('.vtabs'); if (!pb || !vt) return; pb.dataset.view = vw.dataset.view;
      $$('[data-view]', vt).forEach((b, i) => { const on = b === vw; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); if (on) vt.style.setProperty('--i', i); });
      const vc = $('.vcontent', pb); vc.innerHTML = vcontent(vw.dataset.viewch, pb.dataset.sid || '', vw.dataset.view); vc.classList.remove('swap'); void vc.offsetWidth; vc.classList.add('swap'); return; }
    const ach = t.closest('[data-archc]'); if (ach) { const c = chOf(ach.dataset.archc); return openStory(c.owner, postsOf(c.owner, c.id, ach.dataset.archs || '').filter(p => p.date === ach.dataset.archd)); }
    const spn = t.closest('[data-spine]'); if (spn) { const sh = spn.closest('.shelf2'); if (sh && sh._scrub && performance.now() - sh._scrub < 400) return; return flipOpen(spn, spn.dataset.spine); }
    const sr = t.closest('[data-ser]'); if (sr) { const pb = sr.closest('.pbody'); if (pb) { const sl = $('.ser-row', pb), x = sl ? sl.scrollLeft : 0; pb.dataset.sid = sr.dataset.ser; pb.innerHTML = chBody(sr.dataset.serch, sr.dataset.ser, pb.dataset.view); const nl = $('.ser-row', pb); if (nl) { nl.scrollLeft = x; const on = $('.ser.on', nl); if (on) { const r = on.getBoundingClientRect(), rr = nl.getBoundingClientRect(); if (r.left < rr.left || r.right > rr.right) nl.scrollBy({ left: r.left - rr.left - 16, behavior: 'smooth' }); } } } return; }
    const ed = t.closest('[data-edit]'); if (ed) { e.stopPropagation(); return editChannel(ed.dataset.edit); }
    const arc = t.closest('[data-arch]'); if (arc) return openStory(ME, postsOf(ME).filter(p => p.date === arc.dataset.arch));
    if (t.closest('#modeBtn')) return setMode(!S.edit);
    const us = t.closest('[data-user]'); if (us) { closeSheets(); return openUser(us.dataset.user); }
    const st = t.closest('[data-story]'); if (st) return openStory(st.dataset.story);
    const dm = t.closest('[data-dm]'); if (dm) { while (stack().length) closeTop(true); go('dm'); return openThread(dm.dataset.dm); }
    const th = t.closest('[data-thread]'); if (th) return openThread(th.dataset.thread);
    const pc = t.closest('[data-post]'); if (pc) return openPost(pc.dataset.post);
    const ch = t.closest('[data-ch]');
    if (ch) return openChannel(ch.dataset.ch);
    const ac = t.closest('[data-act]');
    if (ac) {
      const a = ac.dataset.act;
      if (a === 'write' && ac.classList.contains('write') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        // 書く：ペンが走って線を書いてから、書く画面が上がる
        ac.classList.remove('scribbling'); void ac.offsetWidth; ac.classList.add('scribbling');
        setTimeout(() => { ac.classList.remove('scribbling'); openWrite('', curNb()); }, 480); return;
      }
      if (a === 'write') return openWrite('', ac.dataset.chpre || curNb() || '', ac.dataset.serpre || '');
      if (a === 'followers') return openFollowers();
      if (a === 'me') return go('me');
      if (a === 'odai') return openWrite(odai(), curNb());
      if (a === 'feed') return go('feed');
      if (a === 'home') return go('home');
      if (a === 'newch') return editChannel(null);
      if (a === 'homeedit') return openHomeEdit();
      if (a === 'picks') return openPicks();
      if (a === 'data') return openData();
    }
    const tb = t.closest('.tabbar button'); if (tb) return tb.dataset.tab === 'write' ? (e.detail === 0 ? writeFromTab(tb, 'text') : null) : go(tb.dataset.tab); // ＋はタップだけでは何もしない（キーボードで押したときだけテキストで開く）
    if (t.closest('#meMini')) return openUser(ME);
    if (t.closest('#newpill')) { $('#newpill').hidden = true; $('#tab-feed').scrollTo({ top: 0, behavior: 'smooth' }); }
  });
  function closeSheets() { for (let t; (t = stack().pop()) && t.classList.contains('sheet');) closeTop(); }

  // ========== 投稿日を変える（自分の投稿だけ） ==========
  // ========== 日報の設定（自分の日報だけ）：内容を編集・投稿日を変える・削除 ==========
  function postMenu(id) {
    const p = S.byId[id]; if (!p) return;
    const el = sheet(`<div class="pmenu"><p class="pm-t">${esc(p.title)}</p>
      <button type="button" data-pm="edit">${ico('pencil-simple-line', 20)}<span>内容を編集する<small>タイトル・本文・写真</small></span></button>
      <button type="button" data-pm="date">${ico('calendar-blank', 20)}<span>${isSched(p) ? '予約の日時を変える' : '投稿日を変える'}</span></button>
      <button type="button" data-pm="del" class="danger">${ico('trash', 20)}<span>削除する</span></button>
      <button type="button" class="btn ghost" data-close>やめる</button></div>`);
    el.addEventListener('click', e => { const b = e.target.closest('[data-pm]'); if (!b) return; closeTop();
      ({ edit: editPost, date: redate, del: delPost })[b.dataset.pm](id); });
  }
  function editPost(id) {
    const q0 = local.get('myposts', []).find(x => x.id === id); if (!q0) return toast('この端末で書いた日報だけ直せます');
    let photos = (q0.photos || []).map(x => ({ ...x }));
    const el = sheet(`<form class="form"><h3 style="margin:0;font-weight:700;letter-spacing:-.02em">内容を編集する</h3>
      <label>タイトル</label><div class="mic-in"><input type="text" name="tt" maxlength="40" value="${esc(q0.title)}"><button type="button" class="mic" data-mic="tt" aria-label="タイトルを声で入れる" aria-pressed="false">${ico('microphone', 18)}</button></div>
      <label>本文</label><div class="mic-in"><textarea name="tx">${esc(q0.text || '')}</textarea><button type="button" class="mic" data-mic="tx" aria-label="本文を声で入れる" aria-pressed="false">${ico('microphone', 18)}</button></div>
      <label>写真</label><div class="ph-list"></div>
      <p class="err" style="color:#de4b4b;font-size:12px;margin:8px 0 0" hidden></p>
      <div style="margin-top:16px">${slideHtml('スライドして保存', '保存しました')}</div></form>`);
    const f = $('form', el), err = $('.err', f);
    const drawPh = () => {
      $('.ph-list', f).innerHTML = photos.map((ph, i) => `<span class="ph-prev"><img src="${esc(ph.src)}" alt=""><button type="button" data-rmi="${i}" aria-label="写真を外す">${ico('x', 12)}</button></span>`).join('')
        + (photos.length < 4 ? `<label class="ph-add">${ico('camera', 18)}<span>写真を添える</span><input type="file" name="ph" accept="image/*" multiple hidden></label>` : '');
      const inp = $('input[name=ph]', f); if (inp) inp.addEventListener('change', async () => { for (const fl of [...inp.files].slice(0, 4 - photos.length)) photos.push({ src: await shrink(fl) }); drawPh(); });
    };
    drawPh();
    el._stop = () => { if (VOICE) VOICE.stop(); if (REC) REC.stop(); };
    f.addEventListener('click', e => {
      const mic = e.target.closest('[data-mic]'); if (mic) return micTo(f[mic.dataset.mic], mic, () => { err.hidden = true; });
      const rm = e.target.closest('[data-rmi]'); if (rm) { photos.splice(+rm.dataset.rmi, 1); drawPh(); } });
    const sl = slide($('.slide', f), () => {
      if (VOICE) VOICE.stop();
      if (!f.tt.value.trim()) { err.textContent = 'タイトルを入れてください'; err.hidden = false; return false; }
      const list = local.get('myposts', []); const q = list.find(x => x.id === id); if (!q) return false;
      Object.assign(q, { title: f.tt.value.trim(), text: f.tx.value.trim(), photos });
      if (!local.set('myposts', list)) { err.textContent = '端末の保存がいっぱいです。写真を減らしてください'; err.hidden = false; return false; }
      setTimeout(() => { closeTop(); closeTop(); quick().then(() => { toast('直しました'); openPost(id); }); }, 700); return true; });
    f.onsubmit = e => { e.preventDefault(); sl.finish(); };
  }
  function delPost(id) {
    const p = S.byId[id];
    const el = sheet(`<div class="form pdel"><h3>この日報を削除しますか？</h3><p class="mh-p">「${esc(p ? p.title : '')}」を削除します。元に戻せません。</p>
      <div class="mh-btns"><button type="button" class="btn danger" data-del>${ico('trash', 16)}削除する</button><button type="button" class="btn ghost" data-close>やめる</button></div></div>`);
    el.addEventListener('click', e => { if (!e.target.closest('[data-del]')) return;
      local.set('myposts', local.get('myposts', []).filter(x => x.id !== id)); closeTop(); closeTop(); quick().then(() => toast('削除しました')); });
  }
  function redate(id) {
    const p = S.byId[id]; if (!p) return;
    const el = sheet(`<form class="form"><h3 style="margin:0 0 4px">投稿日を変える</h3>
      <p class="note" style="margin:6px 0 0">過去にすると、その日の日報として並びます。先にすると予約になり、その日時まで自分にだけ見えます。</p>
      <label>日時</label><input type="datetime-local" name="wd" class="wd" value="${p.date}T${p.time || '00:00'}">
      <div style="margin-top:16px">${slideHtml('スライドして変える', '変えました')}</div></form>`);
    const f = $('form', el);
    const sl = slide($('.slide', f), () => { if (!f.wd.value) return false; const [d, t] = f.wd.value.split('T');
      const list = local.get('myposts', []); const q = list.find(x => x.id === id); if (!q) return false; q.date = d; q.time = t; local.set('myposts', list);
      setTimeout(() => { closeTop(); closeTop(); refresh(false).then(() => toast(isSched(q) ? `${whenFull(q)} に公開します（予約）` : `${whenFull(q)} に動かしました`)); }, 700); return true; });
    f.onsubmit = e => { e.preventDefault(); sl.finish(); };
  }

  // ========== わたしのデータ（手元に落とす）× AI ==========
  // 日報はこの端末とファイルに置く。AI には「頼み文」をコピーして渡し、返ってきた「わたしの型」をこの端末に保存する（API キーは使わない）
  const myAll = () => [...S.posts, ...(S.sched || [])].filter(p => p.user === ME).sort((a, b) => stamp(a).localeCompare(stamp(b)));
  const stripRef = t => String(t || '').replace(/\[\d+\]/g, '');
  const postMd = p => { const c = chOf(p.channel), x = serOf(p); return `## ${p.date} ${p.time || ''} ${p.title}\n- チャネル：${c.name}${x ? ' ＞ ' + x.name : ''}\n\n${stripRef(p.text).trim()}\n`; };
  const dl = (name, text, type) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  async function copy(text) { try { await navigator.clipboard.writeText(text); return true; } catch { const t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch {} t.remove(); return ok; } }
  // 端末の中だけで数える「わたしの癖」（AI なし）
  function habits() {
    const ps = myAll().filter(p => !isSched(p)); if (!ps.length) return null;
    const hours = ps.filter(p => p.time).map(p => +p.time.slice(0, 2)); const band = h => h < 5 ? '深夜' : h < 11 ? '朝' : h < 17 ? '昼' : h < 22 ? '夜' : '深夜';
    const bc = {}; hours.forEach(h => bc[band(h)] = (bc[band(h)] || 0) + 1); const topBand = Object.entries(bc).sort((a, b) => b[1] - a[1])[0];
    const len = Math.round(ps.reduce((a, p) => a + stripRef(p.text).length, 0) / ps.length);
    const wc = {}; ps.forEach(p => (stripRef(p.title + ' ' + p.text).match(/[一-龠々]{2,}|[ァ-ヴー]{3,}|[A-Za-z][A-Za-z0-9]{2,}/g) || []).forEach(w => wc[w] = (wc[w] || 0) + 1));
    const words = Object.entries(wc).filter(([w]) => !/^(こと|ため|よう|それ|これ|もの)$/.test(w)).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([w]) => w);
    const chs = {}; ps.forEach(p => chs[p.channel] = (chs[p.channel] || 0) + 1); const topCh = chOf(Object.entries(chs).sort((a, b) => b[1] - a[1])[0][0]);
    return { n: ps.length, band: topBand ? topBand[0] : '-', len, words, topCh };
  }
  const STYLE_ASK = posts => `あなたは、わたしの書き方を分析する編集者です。下の日報（${posts.length}本）を読んで、わたしの「型」を言葉にしてください。

出してほしいもの（日本語・箇条書き・全部で20行以内）
1. 書き出しと締めのくせ
2. よく使う言い回し・語尾
3. 何を大事だと思って書いているか（判断の軸）
4. 1本の組み立て（何をどの順に書くか）
5. 書かないこと・避けていること
6. わたしっぽく書くための指示（AI に渡す用、5行）

推測で埋めず、日報に書いてあることだけから言ってください。

---
${posts.map(postMd).join('\n')}`;
  const mystyleLink = () => `<button type="button" class="draft-link" data-draft>${ico('sparkle', 16)}わたしの型で下書きを頼む（AI に渡す文をコピー）</button>`;
  async function askDraft(f, cid, sid) {
    const st = local.get('mystyle', ''), c = chOf(cid), x = (c.series || []).find(y => y.id === sid), recent = myAll().filter(p => !isSched(p)).slice(-3);
    const topic = f.tt.value.trim() || '（題はまだ。いくつか案を出して）', memo = f.tx.value.trim();
    const text = `次の日報の下書きを、わたしっぽく書いてください。\n\n# わたしの型\n${st || '（まだ作っていません。下の最近の日報から書き方をまねてください）'}\n\n# 書く日報\n- チャネル：${c.name}${x ? ' ＞ ' + x.name : ''}\n- 題：${topic}\n${memo ? `- メモ：${memo}\n` : ''}\n# 最近の日報（書き方の見本）\n${recent.map(postMd).join('\n')}`;
    if (await copy(text)) toast('コピーしました。Claude や ChatGPT に貼ってください'); else toast('コピーできませんでした');
  }
  function openData() {
    const h = habits(), st = local.get('mystyle', ''), n = myAll().length;
    const el = sheet(`<div class="form data-sheet"><h3 style="margin:0">わたしのデータ</h3>
      <p class="note" style="margin:6px 0 0">日報は、この端末とファイルに置きます。サーバーには送りません。</p>
      <div class="d-sec"><b>手元に保存する</b><small>日報 ${n}本・チャネル・反応を、ファイルにして保存します</small>
        <div class="d-row"><button class="btn relay" data-dl="json">${ico('download', 18)}JSON で保存</button><button class="btn relay ghost-r" data-dl="md">${ico('download', 18)}Markdown で保存</button></div>
        <label class="btn ghost d-imp">保存したファイルを読み込む<input type="file" accept="application/json,.json" hidden></label></div>
      <div class="d-sec"><b>わたしの癖（この端末で数えた）</b>${h ? `<div class="hab"><div><small>よく書く時間</small><b>${h.band === '-' ? '記録なし' : h.band}</b></div><div><small>1本の長さ</small><b>${h.len}字</b></div><div><small>いちばん書くチャネル</small><b>${esc(h.topCh.name)}</b></div></div>
        <div class="words">${h.words.map(w => `<span>${esc(w)}</span>`).join('')}</div>` : '<small>まだ日報がありません</small>'}</div>
      <div class="d-sec"><b>AI で「わたしの型」を作る</b><small>暗黙知（自分では言葉にしていない書き方のくせ）を、AI に言葉にしてもらいます</small>
        <ol class="steps"><li><button class="btn relay" data-ask>${ico('copy', 18)}AI に渡す文をコピー</button><small>日報 ${n}本が入ります。Claude や ChatGPT に貼ってください</small></li>
        <li><textarea name="st" placeholder="AI の答えをここに貼る">${esc(st)}</textarea><button class="btn ghost" data-savest>わたしの型として保存</button></li></ol></div>
      <button class="btn ghost" data-close>閉じる</button></div>`);
    el.addEventListener('click', e => {
      const d = e.target.closest('[data-dl]'); if (d) return relay(d, () => {
        const day = ymd(new Date()).replace(/-/g, '').slice(2);
        if (d.dataset.dl === 'json') dl(`mirukaku_${day}.json`, JSON.stringify({ app: APP.name, savedAt: new Date().toISOString(), posts: myAll(), channels: S.channels.filter(c => c.owner === ME).map(c => ({ ...c, photo: String(c.photo || '').startsWith('data:') ? '(端末の写真)' : c.photo })), reactions: S.rx, mystyle: local.get('mystyle', '') }, null, 2), 'application/json');
        else dl(`mirukaku_${day}.md`, `# ${APP.name} わたしの日報\n\n${myAll().map(postMd).join('\n')}`, 'text/markdown');
      }, '保存しました');
      const a = e.target.closest('[data-ask]'); if (a) return relay(a, () => copy(STYLE_ASK(myAll())), 'コピーしました');
      if (e.target.closest('[data-savest]')) { local.set('mystyle', $('[name=st]', el).value.trim()); toast('わたしの型を保存しました'); renderHome(); }
    });
    $('.d-imp input', el).addEventListener('change', async ev => { const fl = ev.target.files[0]; if (!fl) return;
      try { const j = JSON.parse(await fl.text()); const mine = local.get('myposts', []); const have = new Set(mine.map(p => p.id));
        const add = (j.posts || []).filter(p => String(p.id).startsWith('my-') && !have.has(p.id)); local.set('myposts', [...add, ...mine]);
        if (j.mystyle) local.set('mystyle', j.mystyle); await refresh(false); toast(`${add.length}本を読み込みました`); } catch { toast('読み込めませんでした（JSON の形がちがう）'); } });
  }

  // ========== ホームのウィジェット（自由に組める） ==========
  const WIDGETS = [
    { id: 'profile', name: 'プロフィール', desc: 'アイコン・名前・投稿・フォロワー・フォロー中・説明' },
    { id: 'favs', name: '趣味アイコン', desc: 'モノ・サービス・推しのアイコンを丸で並べる' },
    { id: 'stories', name: 'ストーリー', desc: '自分のストーリーのアーカイブ' },
    { id: 'channels', name: 'メインのチャネル', desc: '奥行きのあるカルーセル' },
    { id: 'subs', name: 'サブチャンネル', desc: 'サブのチャネルを背表紙で並べる' },
    { id: 'week', name: '今週のカレンダー', desc: '書いた日に点がつく' },
    { id: 'sched', name: '予約中の日報', desc: '公開を待っている日報' },
    { id: 'style', name: 'わたしの型', desc: '癖と、AI で作った型' },
    { id: 'recent', name: 'みんなの新着', desc: 'ほかの人の新しい日報3本' },
  ];
  const DEF_HOME = ['profile', 'favs', 'channels', 'subs'];
  const homeLayout = () => { if (params.get('homeall')) return WIDGETS.map(w => ({ id: w.id, on: true })); const v = local.get('home3', null); if (!v) return WIDGETS.map(w => ({ id: w.id, on: DEF_HOME.includes(w.id) }));
    const ids = v.map(x => x.id); return [...v.filter(x => WIDGETS.some(w => w.id === x.id)), ...WIDGETS.filter(w => !ids.includes(w.id)).map(w => ({ id: w.id, on: false }))]; };
  const wHead = (t, act = '') => `<div class="w-h"><b>${t}</b>${act}</div>`;
  function widgetHtml(id, on) {
    if (id === 'week') { const mon = mondayOf(TODAY), days = myDays(), sd = new Set((S.sched || []).map(p => p.date)); let cells = '';
      for (let i = 0; i < 7; i++) { const d = new Date(mon); d.setDate(mon.getDate() + i); const ds = ymd(d);
        cells += `<div class="wk${ds === TODAY_S ? ' today' : ''}"><small>${WD[d.getDay()]}</small><b>${d.getDate()}</b><i class="${days.has(ds) ? 'on' : sd.has(ds) ? 'sc' : ''}"></i></div>`; }
      return `<section class="widget w-week">${wHead('今週', `<span class="w-sub">${weekCount()}/7日</span>`)}<div class="wk-row">${cells}</div></section>`; }
    if (id === 'sched') { const l = (S.sched || []).slice(0, 3);
      return `<section class="widget w-sched">${wHead('予約中', `<span class="w-sub">${(S.sched || []).length}本</span>`)}${l.length ? l.map(p => `<button class="w-item" data-post="${p.id}"><span class="w-dt">${whenFull(p)}</span><span class="w-tt">${esc(p.title)}</span></button>`).join('') : '<p class="w-empty">書くときに投稿日を先にすると、ここに並びます</p>'}</section>`; }
    if (id === 'style') { const h = habits(), st = local.get('mystyle', '');
      return `<section class="widget w-style">${wHead('わたしの型', `<button class="w-link" data-act="data">${st ? '見る' : 'AI で作る'}</button>`)}
        ${h ? `<div class="hab sm"><div><small>よく書く</small><b>${h.band === '-' ? '記録なし' : h.band}</b></div><div><small>長さ</small><b>${h.len}字</b></div><div><small>多いのは</small><b>${esc(h.topCh.name)}</b></div></div>` : ''}
        ${st ? `<p class="w-style-t">${esc(st.split('\n').filter(Boolean).slice(0, 2).join(' / '))}</p>` : '<p class="w-empty">日報を AI に読ませて、自分の書き方のくせを言葉にします</p>'}</section>`; }
    if (id === 'recent') { const l = S.posts.filter(p => p.user !== ME).slice(0, 3);
      return `<section class="widget w-recent">${wHead('みんなの新着', '<button class="w-link" data-act="feed">すべて</button>')}${l.map(p => { const u = userOf(p.user); return `<button class="w-item" data-post="${p.id}">${av(u, 'sm')}<span class="w-tt">${esc(p.title)}</span><span class="w-dt">${when(p)}</span></button>`; }).join('')}</section>`; }
    return '';
  }
  function openHomeEdit() {
    let lay = homeLayout();
    const rows = () => lay.map((x, i) => { const w = WIDGETS.find(y => y.id === x.id); return `<div class="he-row${x.on ? ' on' : ''}" data-i="${i}">
      <button type="button" class="sw" role="switch" aria-checked="${x.on}" data-tg="${i}" aria-label="${esc(w.name)}を出す"><i></i></button>
      <span class="he-t"><b>${esc(w.name)}</b><small>${esc(w.desc)}</small></span>
      <button type="button" class="he-mv" data-up="${i}" aria-label="上へ" ${i ? '' : 'disabled'}>${ico('caret-up', 16)}</button><button type="button" class="he-mv" data-dn="${i}" aria-label="下へ" ${i < lay.length - 1 ? '' : 'disabled'}>${ico('caret-down', 16)}</button></div>`; }).join('');
    const el = sheet(`<div class="form"><h3 style="margin:0">ホームを組む</h3><p class="note" style="margin:6px 0 10px">出すものを選んで、上下で並べ替えます。</p>
      <div class="he-list">${rows()}</div>
      <div class="d-row" style="margin-top:14px"><button class="btn ghost" data-reset>はじめの形に戻す</button><button class="btn" data-savehome>ホームに反映</button></div></div>`);
    const list = $('.he-list', el);
    el.addEventListener('click', e => {
      const tg = e.target.closest('[data-tg]'), up = e.target.closest('[data-up]'), dn = e.target.closest('[data-dn]');
      if (tg) lay[+tg.dataset.tg].on = !lay[+tg.dataset.tg].on;
      else if (up || dn) { const i = +(up || dn).dataset[up ? 'up' : 'dn'], j = i + (up ? -1 : 1); [lay[i], lay[j]] = [lay[j], lay[i]];
        list.innerHTML = rows(); const r = $(`[data-i="${j}"]`, list); r.classList.add('moved'); return; }
      else if (e.target.closest('[data-reset]')) lay = WIDGETS.map(w => ({ id: w.id, on: DEF_HOME.includes(w.id) }));
      else if (e.target.closest('[data-savehome]')) { local.set('home3', lay); closeTop(); renderHome(); toast('ホームを組み替えました'); return; }
      else return;
      list.innerHTML = rows();
    });
  }

  // ========== はじめる ==========
  if (params.get('offline')) document.body.classList.add('noanim');
  if (FX.init) FX.init({ S, closeTop, openChannel });
  splash();
  document.title = `${APP.name}（試作）`; setMode(local.get('mode', 'view') === 'edit', true);
  const cached = local.get('cache', null) || (params.get('offline') ? {} : null); // offline＝画面写真用（ネットを待たない）
  (async () => {
    if (cached) { await load(true); if (!params.get('offline')) load().then(async () => { if (FX.idle) await FX.idle(); if (!stack().length) { const ft = $('#tab-feed').scrollTop; renderAll(); $('#tab-feed').scrollTop = ft; } }); }
    else { $('#tab-home').innerHTML = '<p class="note" style="margin-top:40px;text-align:center">読み込んでいます…</p>'; await load(); }
    renderAll(); pullToRefresh($('#tab-feed'));
    if (window.WREELS) WREELS.onReady(() => quick());
    if (params.get('tab')) go(params.get('tab'));
    if (params.get('user')) openUser(params.get('user'));
    if (params.get('post')) openPost(params.get('post'));
    if (params.get('write')) openWrite(params.get('title') || '', params.get('ch') && params.get('write') === 'ch' ? params.get('ch') : '');
    if (params.get('data')) openData();
    if (params.get('homeedit')) openHomeEdit();
    if (params.get('story')) openStory(params.get('story'));
    if (params.get('ch')) openChannel(params.get('ch'));
    if (params.get('thread')) { go('dm'); openThread(params.get('thread')); }
    if (S.tab === 'home' && !stack().length) { if (FX.intro) FX.intro(); if (FX.numbers) FX.numbers($('#tab-home')); }
    // 1分ごとに新しい日報を見に行く。フィードを下に読んでいる最中なら「新しい日報 n件」を出す
    setInterval(async () => {
      if (stack().length) return;
      const top = $('#tab-feed').scrollTop; const n = await refresh(true);
      if (n && S.tab === 'feed' && top > 40) { const pill = $('#newpill'); pill.textContent = `↑ 新しい日報 ${n}件`; pill.hidden = false; }
    }, 60000);
  })();
  // 動画の撮影用：カルーセルの位置と、アイコンの列の流れを、決めた値で止める
  const favSet = x => { if (FV) { FV.frozen = true; FV.x = x; FV.put(); } };
  window.__v2 = { fv: () => FV, micHelp, voiceSend, S, go, openPost, openUser, openStory, openWrite, openChannel, setMode, favSet, flipOpen, writeFromTab };
})();
