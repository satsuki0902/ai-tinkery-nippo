// 使い方：cd fx && npm ci --ignore-scripts && node build.mjs → ../v2/fx.js・fx-extra.js・fx-cover.js・fx-licenses.txt
import { build } from 'esbuild'; import { readFileSync, writeFileSync, readdirSync } from 'node:fs'; import { gzipSync } from 'node:zlib';
const tween = { name: 'tweenjs', setup(b) { b.onLoad({ filter: /tweenjs\/lib\/tweenjs\.js$/ }, a => ({ contents: `window.createjs = window.createjs || {};\n(function () {\n${readFileSync(a.path, 'utf8')}\n}).call(window);`, loader: 'js' })); } };
for (const [src, out] of [['fx.js', 'fx'], ['fx-extra.jsx', 'fx-extra'], ['fx-cover.js', 'fx-cover']]) {
  await build({ entryPoints: ['src/' + src], outfile: `../v2/${out}.js`, bundle: true, minify: true, format: 'iife', target: ['safari16', 'chrome110'], charset: 'utf8', jsx: 'automatic', legalComments: 'none', plugins: [tween], define: { 'process.env.NODE_ENV': '"production"', 'process.env': '{}' },
    alias: { react: 'preact/compat', 'react-dom/client': 'preact/compat/client', 'react/jsx-runtime': 'preact/jsx-runtime' }, banner: { js: '/* 自動で作ったファイル。直すときは fx/src を直して fx/build.mjs。ライセンスは fx-licenses.txt */' } });
  const f = readFileSync(`../v2/${out}.js`); console.log(out, Math.round(f.length / 1024) + 'KB', '圧縮後', Math.round(gzipSync(f).length / 1024) + 'KB');
}
const lic = ['motion', 'tweenjs', 'shifty', 'animejs', 'ola', 'lottie-web', 'preact', 'konva'].map(n => { const d = `node_modules/${n}/`, l = n === 'shifty' ? '../../src/vendor/shifty-LICENSE.txt' : readdirSync(d).find(x => /^licen[sc]e/i.test(x)), p = JSON.parse(readFileSync(d + 'package.json')); return `==== ${n} ${p.version} (${p.license}) ====\n${l ? readFileSync(d + l, 'utf8').trim() : 'LICENSE ファイルなし'}`; });
lic.push('==== affectUI c280188 (MIT) ====\n' + readFileSync('src/vendor/affectui-LICENSE.txt', 'utf8').trim()); writeFileSync('../v2/fx-licenses.txt', lic.join('\n\n') + '\n'); if (lic.some(x => x.includes('ファイルなし'))) console.log('注意：LICENSE の無い部品あり');
