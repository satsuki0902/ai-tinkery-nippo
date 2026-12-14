/* ===========================================================
   AI Tinkery 日報サイネージ ── データ（毎日ここに書き足す）
   -----------------------------------------------------------
   書き方
   - 本文の中の [1] は、上付きの「1)」になる（参考文献の番号）
   - photos[].refs に番号を書くと、その写真のときだけその文献を出す
     （書かなければ、全部の文献を出す）
   - photos[].text を書くと、その写真のときだけ本文が変わる
     （書かなければ、全部の写真で post.text を出す）
   - tryit … QR で開く先
       type: 'claude' | 'chatgpt' | 'gemini'  → プロンプト入りで試す
       type: 'source'                          → 情報源（論文・記事）へ
       type: 'site'                            → この日報のスマホ版へ
   =========================================================== */

const CONFIG = {
  // 試作用の「今日」。本番では null にすると、端末の本当の日付を使う
  demoToday: null,
  // 共有の置き場（GAS ウェブアプリ）のURL。空のあいだは、このファイルの日報と、端末の中の記録だけで動く
  apiUrl: 'https://script.google.com/macros/s/AKfycbyuGHl_1dR2ckpfBihvt-f8MUhT7NePCnNXygmatiPHMGIEUPhO5Ji5Oy14hbYTPyIxSA/exec',
  // 公開したあとのサイトのURL（QR の飛び先の土台）。空なら今開いているURL
  siteUrl: 'https://satsuki0902.github.io/ai-tinkery-nippo/',
  // キオスク：さわられないまま何秒たったら、今週のホームに戻すか（0 で戻さない）
  idleSeconds: 90,
  // キオスク：何秒ごとに新しい日報・リアクションを読み直すか
  refreshSeconds: 60,
};

const GENRES = [
  { id: 'news',     name: '歴史・ニュース', sub: 'AIの歴史と最新ニュース', kind: 'news',
    upcoming: ['ChatGPTの登場とAIの民主化', '民主化のあと、何が変わった？', 'リアタイニュース'] },
  { id: 'basic',    name: '基礎知識', sub: 'そもそも、〇〇とは？', kind: 'level', num: 1, color: '#2f7cf6',
    upcoming: ['AIとは？', '生成AIとは？', 'MCP・APIキー・コネクタ・プラグイン'] },
  { id: 'standard', name: '標準知識', sub: '生成AI × 〇〇', kind: 'level', num: 2, color: '#3aa35c',
    upcoming: ['Claude × Blender', 'Claude × Instagram', 'Gemini × Googleカレンダー'] },
  { id: 'applied',  name: '応用系', sub: 'AIをもっと使い込む', kind: 'level', num: 3, color: '#8b5cf6',
    upcoming: ['GitHub連携', 'PCを閉じていてもClaudeを動かすには'] },
  // 「どこの誰に、何を掛け合わせて」の「何を」。名前を変えれば、軸を入れ替えられる
  { id: 'cross',    name: 'AI × 3Dプリンター', kind: 'cross', icon: '🧊',
    desc: 'AIと3Dプリンターを掛け合わせて、作ってみたもの・わかったこと。',
    upcoming: ['study with me スタンド（3Dプリンター）', 'Claude × Blender で形を作る'] },
  { id: 'think',    name: '自分はどう考えているのか', kind: 'series', icon: '🧠',
    desc: 'AIについて考えたこと、\nアイデアや気づきをシェア！', color: '#2f7cf6' },
  { id: 'idea',     name: '思いついた！これいいじゃん！', kind: 'series', icon: '💡',
    desc: 'ふとした発見や、\n「これ面白い！」をシェア！', color: '#8b5cf6' },
];

const POSTS = [
  {
    id: 'gslides-dec', date: '2026-12-09', genre: 'news',
    title: 'Googleスライド、ひとことで全部直る時代に。',
    photos: [{ src: 'img/p1.jpg', credit: '写真：Wikimedia Commons（CC0）', refs: [1] }],
    text: `12月のGoogle Workspaceのアップデートが来てた（12/3）[1]。
いちばん気になったのはスライド。Geminiに1回お願いするだけで、デッキ全体のレイアウトや話す内容、見た目のルールまでまとめて直してくれるらしい。
直したあともふつうに編集できて、何を変えたかの一覧も出るし、元にも戻せる。

最近スライドを1枚ずつAIと直してたので、ちょっと複雑な気持ち。笑
GmailのAI Inbox（メールをまとめてくれるやつ）は、いまはアメリカの英語だけ。日本はもう少し先っぽい。`,
    tags: ['Google Workspace', 'Gemini', 'Googleスライド', '12月のアップデート'],
    refs: [
      { n: 1, source: 'Google Workspace Blog',
        title: 'December Workspace Drops: AI Inbox in Gmail, longer, sharper videos in Vids, one-prompt deck editing in Slides, and more',
        url: 'https://workspace.google.com/blog/product-announcements/december-workspace-drops-ai-inbox-in-gmail-longer-sharper-videos-in-vids-one-prompt-deck-editing-in-slides-and-more',
        accessed: '20261214' },
    ],
    tryit: { type: 'source', label: 'Google の発表を読む', refN: 1 },
  },
  {
    id: 'fable52', date: '2026-12-09', genre: 'news',
    title: 'AI 1,000体で、フェルマーの最終定理を30時間。',
    photos: [{ src: 'img/p2.jpg', credit: '写真：Wikimedia Commons（パブリックドメイン）', refs: [1] }],
    text: `AnthropicのClaude Fable 5.2（11/9発表）[1]。少し前だけど、まだびっくりしてるので。
1,000体のFable 5.2が、ほとんど人の手を借りずに、フェルマーの最終定理を30時間で「形式化」したらしい。
形式化＝コンピュータが1行ずつ正しいと確かめられる形に書き直すこと。
人が証明するまで350年以上かかった定理です。

前の版より最大30%速くなって、断りすぎる場面も減ったとのこと。
写真のアインシュタインも、たぶん黒板の前で固まってる。`,
    tags: ['Claude', 'Anthropic', 'Fable 5.2', 'フェルマーの最終定理'],
    refs: [
      { n: 1, source: 'Anthropic', title: 'Introducing Claude Fable 5.2 and Claude Mythos 5.2', url: '', accessed: '' },
    ],
    tryit: { type: 'claude', label: 'Claude で「形式化」を聞いてみる',
      prompt: '「形式化」って何？ フェルマーの最終定理を例にして、中学生にもわかるように説明して。' },
  },
  {
    id: 'scheduled-run', date: '2026-12-03', genre: 'applied',
    title: '13時12分、AIにドライブを見回ってもらった。',
    photos: [{ src: 'img/p4.jpg', credit: '写真：Wikimedia Commons（CC0）' }],
    text: `AIに決まった時間に仕事をしてもらう「定期実行」を、ためしにやってみた。
お願いしたのは、自分のGoogleドライブを見て、昨日から何が増えたか・変わったかを出すこと。見るだけで、ファイルには触らない約束。
13時12分、ちゃんと動いて、差分が出てきた。

人が毎日やると地味にだるい確認を、先にやっておいてくれる。
次は、何を見てもらうといちばん楽になるかを考えたい。`,
    tags: ['Claude', '定期実行', 'Googleドライブ', '13:12'],
    refs: [],
    tryit: { type: 'claude', label: 'Claude で定期実行の手順を聞く',
      prompt: '毎日決まった時間に、Googleドライブで昨日から増えたファイル・変わったファイルを一覧にしてほしい。Claude の定期実行でやる手順を、初めての人向けに教えて。' },
  },
  {
    id: 'hello', date: '2026-12-09', genre: 'think',
    title: '日報、はじめます。',
    photos: [{ src: 'img/p7.jpg', credit: '写真：本人' }],
    text: `AI Tinkeryのブースに、日報を置いてみることにしました。
スタンフォード大学のAI Tinkeryを参考にした、日本版のAI Tinkery。
ここでは、AIを使ってやったこと、うまくいかなかったこと、最近のAIのニュースを、ゆるく書いていきます。

立ち寄った人は、気軽にのぞいてってください。`,
    tags: ['AI Tinkery', '日報', 'はじめまして'],
    refs: [],
    tryit: { type: 'site', label: 'スマホで日報を見る' },
  },
  {
    id: 'photo-drive', date: '2026-12-08', genre: 'idea',
    title: 'AIに写真を見せるなら、フォトよりドライブ。',
    photos: [{ src: 'img/p8.jpg', credit: '写真：本人' }],
    text: `ブースの投稿にいい感じの写真を使いたくて、Googleフォトとドライブ、どっちに置けばAIが探しやすいか調べた。
結論はドライブ。Googleフォトは2025年の仕様変更で、外のアプリが自分のアルバムを読めなくなってる。ドライブなら、AIがフォルダの中を探して、名前で見つけられる。

撮るのはフォト、使う写真だけドライブへ。ファイル名に中身を書いておくと、AIが迷わない。
ちなみにこの写真のファイル名は、ただの数字でした。直さねば。`,
    tags: ['Googleフォト', 'Googleドライブ', '写真の置き場', 'AIの使い方'],
    refs: [],
    tryit: { type: 'gemini', label: 'Gemini でファイル名の付け方を聞く',
      prompt: 'AIに写真を探してもらいやすくするには、Googleドライブのファイル名をどう付けるといい？ 例を5つ出して。' },
  },
];

/* ストーリー（いまのTinkery）：24時間で見えなくなる短い投稿 */
const STORIES = [
  { at: '2026-12-09T17:30', photo: 'img/p7.jpg', text: '日報、はじめました。ブースに来たら、画面をさわってみてください。' },
];
