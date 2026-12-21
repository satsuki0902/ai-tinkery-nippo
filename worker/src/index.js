// Welcolumn の声の受け口（Cloudflare Workers AI）
// 録音した声を受け取り、① Whisper で書き起こし、② Gemma で「その人の整え方」に合わせて日報の文に整えて返す。
// API キーは要らない（Workers AI の binding を使う）。無料プランなら 1日 10,000 Neurons までで、超えると止まるだけで請求はされない。
const ALLOWED = ['https://satsuki0902.github.io', 'http://localhost:8796', 'http://192.168.2.101:8796'];
const ASR = '@cf/openai/whisper-large-v3-turbo';
const LLM = '@cf/google/gemma-4-26b-a4b-it';
const MAX_BYTES = 8 * 1024 * 1024; // 8MB（3分の録音で 2〜3MB）

const cors = origin => ({
  'Access-Control-Allow-Origin': ALLOWED.includes(origin) ? origin : ALLOWED[0],
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400',
  'Vary': 'Origin',
});
const json = (obj, status, origin) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors(origin) } });

function toBase64(buf) {
  const bytes = new Uint8Array(buf); let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

const SYSTEM = `あなたは、話した言葉を日報の文章に整える編集者です。
守ること：
- 話した内容だけを使う。事実・数字・感想を足さない。意味を変えない。
- 「えー」「あの」「なんか」などの口ぐせ、言い直し、くり返しは消す。
- 明らかな聞き間違い（同じ音の別の漢字）は、文脈から直してよい。
- 「整え方」と「わたしの型」があれば、それに従う。
- 出力は JSON だけ：{"title": "24字以内の題", "body": "整えた本文"}`;

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });
    const url = new URL(req.url);
    if (req.method === 'GET' && url.pathname === '/') return json({ ok: true, name: 'welcolumn-voice' }, 200, origin);
    if (req.method !== 'POST' || url.pathname !== '/voice') return json({ error: 'not found' }, 404, origin);
    if (!ALLOWED.includes(origin)) return json({ error: 'このページからは使えません' }, 403, origin);

    let form; try { form = await req.formData(); } catch { return json({ error: '形がちがいます' }, 400, origin); }
    const audio = form.get('audio');
    if (!audio || typeof audio === 'string') return json({ error: '声が入っていません' }, 400, origin);
    if (audio.size > MAX_BYTES) return json({ error: '長すぎます（3分まで）' }, 413, origin);
    const mode = form.get('mode') === 'raw' ? 'raw' : 'edit';

    // ① 書き起こし（よく出る言葉＝チャネル名や使っているサービス名を手がかりに渡す）
    const words = String(form.get('words') || '').slice(0, 300);
    let raw = '';
    try {
      const tr = await env.AI.run(ASR, { audio: toBase64(await audio.arrayBuffer()), language: 'ja', vad_filter: true, initial_prompt: ('日本語の日報です。句読点を付けて書き起こします。' + (words ? 'よく出る言葉：' + words + '。' : '')).slice(0, 400) });
      raw = String((tr && (tr.text || (tr.transcription_info && tr.transcription_info.text))) || '').trim();
    } catch (e) { return json({ error: '書き起こしに失敗しました（' + String(e.message || e).slice(0, 120) + '）' }, 502, origin); }
    if (!raw) return json({ error: '声が聞き取れませんでした' }, 422, origin);
    if (mode === 'raw') return json({ raw }, 200, origin);

    // ② 整える
    const style = String(form.get('style') || '').slice(0, 600);
    const mystyle = String(form.get('mystyle') || '').slice(0, 1200);
    const channel = String(form.get('channel') || '').slice(0, 60);
    const before = String(form.get('before') || '').slice(0, 1500);
    const user = [
      channel && `チャネル：${channel}`,
      style && `整え方：${style}`,
      mystyle && `わたしの型：\n${mystyle}`,
      before && `（すでに書いてある本文。続きとして自然につながるように。ここはくり返さない）\n${before}`,
      `話した言葉：\n${raw}`,
    ].filter(Boolean).join('\n\n');
    try {
      const out = await env.AI.run(LLM, { messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: user }], max_tokens: 1200, temperature: 0.3,
        chat_template_kwargs: { enable_thinking: false }, response_format: { type: 'json_object' } }); // 考える段階を止める（止めないと考えるだけで上限を使い切り、答えが空になる）
      const text = String((out && (out.response || (out.choices && out.choices[0] && out.choices[0].message && out.choices[0].message.content))) || '');
      const m = text.match(/\{[\s\S]*\}/);
      let title = '', body = '';
      if (m) { try { const j = JSON.parse(m[0]); title = String(j.title || '').trim(); body = String(j.body || '').trim(); } catch {} }
      if (!body) body = text.replace(/```(json)?/g, '').trim() || raw;
      return json({ raw, title: title.slice(0, 40), body }, 200, origin);
    } catch (e) {
      return json({ raw, title: '', body: raw, warn: '整えるのに失敗したので、話したままを返しました' }, 200, origin);
    }
  },
};
