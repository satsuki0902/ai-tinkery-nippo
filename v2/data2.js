// 試作版 v2 のデータ。本人（Satsuki）の日報は、いまの日報データ（GAS）からそのまま読む。
// ほかの人の分は「サンプル部員」の見本。本番では、メンバーの登録と投稿のしくみを作ってから入れ替える。

const APP = {
  name: 'Welcolumn',        // ウェルコラム＝welcome＋column。どんな投稿もウェルカム、というグラウンドルール（2026-12-19 Satsuki 決定）
  nameKana: 'ウェルコラム',
  nameSub: 'どんな投稿も、ウェルカム',
  logo: 'icons/welcolumn-icon-512.png',  // ChatGPT の画像生成で作ったロゴ（2026-12-19）。元画像は ~/Downloads/Welcolumn 手描きロゴ.png
  me: 'satsuki',
};

// photo：アイコンの絵（ChatGPT の画像生成で作成、2026-12-18）。ない人は color と initial の丸になる
const USERS = [
  { id: 'satsuki', photo: 'img/av/satsuki.jpg', name: 'Satsuki', bio: 'AI Tinkery の日報係。AI × 〇〇 を毎日ためしてます', color: '#7349e8', initial: 'S' },
  { id: 'demo1', photo: 'img/av/demo1.jpg', name: 'サンプル部員A', bio: '（見本のアカウント）写真とAI', color: '#2e9e5b', initial: 'A', sample: true },
  { id: 'demo2', photo: 'img/av/demo2.jpg', name: 'サンプル部員B', bio: '（見本のアカウント）ゲームづくりとAI', color: '#f08a1c', initial: 'B', sample: true },
  { id: 'demo3', photo: 'img/av/demo3.jpg', name: 'サンプル部員C', bio: '（見本のアカウント）勉強法とAI', color: '#e3568b', initial: 'C', sample: true },
  { id: 'demo4', photo: 'img/av/demo4.jpg', name: 'サンプル部員D', bio: '（見本のアカウント）音楽とAI', color: '#1a9c90', initial: 'D', sample: true },
];

// チャネル：日報の大きな箱（AI・プレミアリーグ・サウナ…）。その中に「シリーズ」（切り口）を持てる。
// tier：main＝ホームの真ん中のカルーセル、sub＝その下のサブギャラリー（背表紙。en の英語名で出す）、off＝ホームに出さない（2026-12-19 Satsuki：メインはAI・独り言）。
// ⭐（star）は前の版の名残。photo はカードの写真（本人の写真に差し替えられる）。grad は写真がないときの色。
// Satsuki のチャネルは、プレミアリーグ・サウナと、YouTube 企画書（261120_vol.0.3）の分類から（2026-12-18）。
// AI のシリーズの id は、いまの日報データ（GAS）のジャンルの id と同じ。
const CHANNELS = [
  // メインは AI に特化した5本（2026-12-19 Satsuki）。名前・サブタイトルは Satsuki が付けたもの。font：題の書体（その番組の世界観に合わせる）。並びは左から Academy・Chronicle・Monologue・Pro Tools・Daily、真ん中の Monologue が最初の位置。
  // genres：いまの日報データ（GAS）のジャンルの id。そのジャンルの日報がこのチャネルに入る（シリーズの札は出さない）
  { id: 'ai-academy', owner: 'satsuki', name: '普通にAIの定義から知りたい。', en: 'AI Academy', sub: '基本的なことからニッチ用語までを整理する', font: 'pure', tier: 'main', icon: '🎓', grad: ['#5aa2ff', '#2f6bf2'], photo: 'img/ch/main_academy.jpg', star: true,
    series: [
      { id: 'basic',    name: '基礎', sub: 'そもそも、〇〇とは？' },
      { id: 'standard', name: '標準', sub: '生成AI × 〇〇' },
      { id: 'applied',  name: '応用', sub: 'AIをもっと使い込む' },
    ] },
  { id: 'ai-chronicle', owner: 'satsuki', name: 'エーアイヒストリー', en: 'AI Chronicle', sub: 'AIの歴史をたどる', font: 'flow', tier: 'main', icon: '🕰️', grad: ['#c9a27a', '#8a5a3c'], photo: 'img/ch/main_history.jpg', star: true, genres: [], series: [] },
  { id: 'ai-monologue', owner: 'satsuki', name: 'AI日報', en: 'AI Monologue', sub: '', font: 'brush', tier: 'main', icon: '💭', grad: ['#ffb38a', '#e2725b'], photo: 'img/ch/main_nippo.jpg', star: true, genres: ['think', 'idea'], series: [] },
  { id: 'ai-protools', owner: 'satsuki', name: 'AI × 専門ソフト', en: 'AI Pro Tools', sub: 'MCP連携で、専門ソフトとAIの幹線を開通せよ！', font: 'math', tier: 'main', icon: '🛠️', grad: ['#a98bff', '#7349e8'], photo: 'img/ch/main_protools.jpg', star: true, genres: ['cross'], series: [] },
  { id: 'ai-daily', owner: 'satsuki', name: '探偵！AIスクープ', en: 'AI Daily', sub: '気になるAIのニュースを、お届け！', font: 'scoop', tier: 'main', icon: '📣', grad: ['#5aa2ff', '#2f6bf2'], photo: 'img/ch/main_scoop.jpg', star: true, genres: ['news'], series: [] },
  { id: 'premier', owner: 'satsuki', name: 'プレミアリーグ', en: 'Premier League', sub: 'リーズとブライトンを追いかける', tier: 'sub', icon: '⚽', grad: ['#7fb0ff', '#4a63e0'], photo: 'img/ch/premier.jpg', star: true,
    series: [{ id: 'pl-leeds', name: 'リーズ・ユナイテッド', icon: '🦚' }, { id: 'pl-brighton', name: 'ブライトン', icon: '🕊️' }] },
  { id: 'sauna', owner: 'satsuki', name: 'サウナ', en: 'Sauna', sub: 'サウナと温泉の記録', tier: 'sub', icon: '🧖', grad: ['#ff9a6b', '#f0603c'], photo: 'img/ch/sauna.jpg', star: true,
    series: [{ id: 'sa-sauna', name: 'サウナ', icon: '🔥' }, { id: 'sa-onsen', name: '温泉', icon: '♨️' }] },
  { id: 'kikaku', owner: 'satsuki', name: '企画系', en: 'Adventures', tier: 'sub', icon: '🏂', grad: ['#4fd1c5', '#1a9c90'], photo: 'img/ch/kikaku.jpg', star: true,
    sub: '旅行・挑戦・やってみたかったこと', series: [] },
  { id: 'travel', owner: 'satsuki', name: '旅行', en: 'Travel', sub: '神社仏閣と散歩', tier: 'sub', icon: '🗻', grad: ['#5fd08a', '#2e9e5b'], photo: 'img/ch/travel.jpg', star: false,
    series: [{ id: 'tr-shrine', name: '神社仏閣', icon: '⛩️' }, { id: 'tr-walk', name: '散歩', icon: '👣' }] },
  { id: 'work', owner: 'satsuki', name: '作業', en: 'Work', sub: 'Study with me', tier: 'sub', icon: '💻', grad: ['#a98bff', '#7349e8'], photo: 'img/ch/work.jpg', star: false,
    series: [{ id: 'wk-swm', name: 'Study with me', icon: '📚' }] },
  { id: 'art', owner: 'satsuki', name: '絵', en: 'Drawing', sub: 'デザインと落書き', tier: 'sub', icon: '✏️', grad: ['#ff9cc0', '#e3568b'], photo: 'img/ch/art.jpg', star: false,
    series: [{ id: 'art-design', name: 'デザイン', icon: '🎨' }] },
  { id: 'other', owner: 'satsuki', name: 'その他', en: 'Others', sub: 'どれにも入らないこと', tier: 'sub', icon: '📦', grad: ['#9aa0a6', '#4a4f55'], star: false, series: [] },
  { id: 'ir', owner: 'satsuki', name: 'IR', en: 'IR', tier: 'off', icon: '📈', grad: ['#ffd36b', '#f0a31c'], photo: 'img/ch/ir.jpg', star: false,
    sub: '月報・数字・決算発表のパロディ', series: [{ id: 'ir-monthly', name: '月報', icon: '🗓️' }] },
  { id: 'sub', owner: 'satsuki', name: 'サブ', en: 'Sub', tier: 'off', icon: '☕', grad: ['#ffbd5a', '#f08a1c'], photo: 'img/ch/sub.jpg', star: false,
    sub: 'サブチャンネル：ゆるく、なんでも', series: [] },
  // 見本の部員：趣味をチャネルに、AI の使い方は説明（sub）に
  { id: 'd1-photo', owner: 'demo1', name: '写真', icon: '📷', sub: 'AIで写真を試す', grad: ['#5fd08a', '#2e9e5b'], photo: 'img/ch/photo.jpg', series: [] },
  { id: 'd2-game', owner: 'demo2', name: 'ゲーム制作', icon: '🎮', sub: 'AIでゲームを作る', grad: ['#ffbd5a', '#f08a1c'], photo: 'img/ch/game.jpg', series: [] },
  { id: 'd3-study', owner: 'demo3', name: '勉強法', icon: '📚', sub: 'AIで勉強を楽にする', grad: ['#ff9cc0', '#e3568b'], photo: 'img/ch/study.jpg', series: [] },
  { id: 'd4-music', owner: 'demo4', name: '音楽', icon: '🎵', sub: 'AIで音楽を作る', grad: ['#4fd1c5', '#1a9c90'], photo: 'img/ch/music.jpg', series: [] },
];

// 見本の日報（d：今日から何日前か）
const SAMPLE_POSTS = [
  { id: 's1', user: 'demo1', channel: 'd1-photo', d: 0, time: '10:12', title: '（見本）逆光の写真、AIで救えるか試した', text: '見本の投稿です。本番では、メンバーが書いた日報がここに並びます。' },
  { id: 's2', user: 'demo2', channel: 'd2-game', d: 0, time: '09:40', title: '（見本）敵キャラの名前をAIと100個出した', text: '見本の投稿です。本番では、メンバーが書いた日報がここに並びます。' },
  { id: 's3', user: 'demo3', channel: 'd3-study', d: 0, time: '08:05', title: '（見本）単語テストをAIに作ってもらう朝', text: '見本の投稿です。本番では、メンバーが書いた日報がここに並びます。' },
  { id: 's4', user: 'demo4', channel: 'd4-music', d: 1, time: '21:30', title: '（見本）鼻歌からコード進行を起こしてもらった', text: '見本の投稿です。本番では、メンバーが書いた日報がここに並びます。' },
  { id: 's5', user: 'demo1', channel: 'd1-photo', d: 2, time: '18:20', title: '（見本）写真の説明文をAIに書かせて比べた', text: '見本の投稿です。本番では、メンバーが書いた日報がここに並びます。' },
  { id: 's6', user: 'demo2', channel: 'd2-game', d: 4, time: '15:00', title: '（見本）ゲームのルール説明をAIに読ませた', text: '見本の投稿です。本番では、メンバーが書いた日報がここに並びます。' },
];

// 今日のお題（日報ネタ候補100本から）
const ODAI = [
  'そもそも生成AIの定義って？', 'プラグインとMCP、何がちがう？', 'シャドーAIって何？',
  '「埋め込み（エンベディング）」とは', 'STLと3MF、何がちがう？', 'Claudeの定期実行、知っておきたいこと',
  '「AIっぽい動画」をなくす4つのコツ', 'AIに書けなかった所に、暗黙知がある', 'ChatGPTで議論、Claudeで形に',
  '印刷の前に、Blenderで「映る範囲」を確かめる',
];

// 質問箱（DM）の見本
const SAMPLE_DMS = [
  { with: 'demo3', msgs: [{ from: 'demo3', t: '（見本）定期実行ってPC閉じてても動くんですか？', d: 1 }, { from: 'satsuki', t: '（見本）動きます！間隔は最短1時間です', d: 1 }] },
  { with: 'demo2', msgs: [{ from: 'demo2', t: '（見本）Blender MCP の入れ方を知りたいです', d: 2 }] },
];

// ホームの丸の列：よく使うもの・サービス・推し（2026-12-19 Satsuki）。グループごとに薄い縦線で区切る。
// img がないものは、丸に文字（txt）で出す。full：絵が四角いもの（丸いっぱいに切り抜く）
const FAVS = [
  { ch: 'ai', items: [{ name: 'ChatGPT', img: 'img/fav/chatgpt.png' }, { name: 'Gemini', img: 'img/fav/gemini.png' }, { name: 'Claude', img: 'img/fav/claude.png' }, { name: 'Muse', img: 'img/fav/muse.png' }] },
  { ch: 'ai-protools', items: [{ name: 'Antigravity', img: 'img/fav/antigravity.png' }, { name: 'Workspace', txt: 'GW' }, { name: 'Blender', img: 'img/fav/blender.png' }, { name: 'Penpot', img: 'img/fav/penpot.png' }] },
  { ch: 'premier', items: [{ name: 'プレミアリーグ', img: 'img/fav/premier.png' }, { name: 'Leeds United', img: 'img/fav/leeds.png' }] },
  { ch: 'sauna', items: [{ name: 'THE SAUNA', img: 'img/fav/thesauna.png' }] },
  { ch: 'kikaku', items: [{ name: 'フルマラソン', img: 'img/fav/kanazawa.png', full: true }, { name: '筋トレ', img: 'img/fav/fitplace.png', full: true }, { name: 'スキー・スノボ', img: 'img/fav/salomon.png' }, { name: '釣り', img: 'img/fav/daiwa.png' }] },
  { ch: 'art', items: [{ name: '戸泉さん', txt: '戸泉' }] },
];


// 声の受け口（Cloudflare Workers AI の Worker）。録音→書き起こし→整える。空なら端末の音声入力（Web Speech API）を使う
const VOICE_CFG = { url: 'https://welcolumn-voice.welcolumn-voice.workers.dev' };
