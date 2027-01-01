// 建置後處理：把互動工具用到的外部程式（Tailwind、React、Babel、圖示、Firebase）
// 換成放在 smilecloud.tw 自己的檔案，外部網站掛掉或改版時工具仍可使用。
// public/ 裡的原始檔不會被改動，照原本的寫法編輯即可。
// 新增工具時，把資料夾加進 TOOLS。任何一頁處理失敗，就保留原本的外部連結。
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { build } from 'esbuild';
import postcss from 'postcss';
import tailwind from 'tailwindcss';

const DIST = 'dist';
const NM = path.resolve('node_modules');
const TOOLS = [
  'for_healthy_children', 'obesity-survey-app', 'gogoexercise', 'game/eatoutside',
  'game/211plate', 'game/diet-guide', 'game/sugar', 'game/calories', 'game/foodrun',
  'game/exercise-snack', 'game/abs', 'game/abs-adult', 'game/breathing', 'game/i-want-tall',
  'game/breakfast',
];
// 程式裡用變數組出來的 class（例如 bg-${color}-500），掃描不到，要先列出
const COLORS = 'blue|indigo|green|red|orange|amber|yellow|emerald|teal|cyan|sky|violet|purple|pink|rose';
const SAFELIST = [
  { pattern: new RegExp(`^(bg|text|border)-(${COLORS})-(100|200|500|600|800)$`), variants: ['hover'] },
];

const hash = (s) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 10);

async function emit(name, ext, body) {
  const file = `vendor/${name}-${hash(body)}.${ext}`;
  await fs.mkdir(path.join(DIST, 'vendor'), { recursive: true });
  await fs.writeFile(path.join(DIST, file), body);
  return `/${file}`;
}

async function css(html, name) {
  const dynamic = /-\$\{/.test(html);
  const out = await postcss([
    tailwind({ content: [{ raw: html, extension: 'html' }], safelist: dynamic ? SAFELIST : [] }),
  ]).process('@tailwind base;@tailwind components;@tailwind utilities;', { from: undefined });
  return emit(name, 'css', out.css);
}

async function js(code, name, lucideOld) {
  const isModule = /^\s*import\s/m.test(code);
  const src = isModule ? code : `import React from 'react';import * as RD from 'react-dom';import * as RC from 'react-dom/client';const ReactDOM={...RD,...RC};\n${code}`;
  const r = await build({
    stdin: { contents: src, loader: 'jsx', resolveDir: process.cwd() },
    bundle: true, minify: true, write: false, format: 'iife', charset: 'utf8', target: 'es2020',
    define: { 'process.env.NODE_ENV': '"production"' },
    alias: lucideOld ? { 'lucide-react': 'lucide-react-292' } : {},
    logLevel: 'silent',
  });
  return emit(name, 'js', r.outputFiles[0].text);
}

async function fontAwesome(ver) {
  const dir = path.join(NM, ver === '6.0.0' ? 'fa600' : 'fa640');
  const to = `vendor/fa-${ver}`;
  await fs.cp(path.join(dir, 'webfonts'), path.join(DIST, to, 'webfonts'), { recursive: true });
  await fs.mkdir(path.join(DIST, to, 'css'), { recursive: true });
  await fs.copyFile(path.join(dir, 'css/all.min.css'), path.join(DIST, to, 'css/all.min.css'));
  return `/${to}/css/all.min.css`;
}

async function localize(tool) {
  const file = path.join(DIST, tool, 'index.html');
  let html = await fs.readFile(file, 'utf8');
  const name = tool.split('/').pop();
  const original = html;

  if (html.includes('https://cdn.tailwindcss.com')) {
    const href = await css(original, name);
    html = html.replace(/<script[^>]*src="https:\/\/cdn\.tailwindcss\.com"[^>]*><\/script>/, '');
    html = html.replace('</head>', () => `<link rel="stylesheet" href="${href}">\n</head>`);
  }

  const babel = html.match(/<script type="text\/babel"[^>]*>([\s\S]*?)<\/script>/);
  if (babel) {
    const src = await js(babel[1], name, html.includes('lucide-react@0.292.0'));
    html = html.replace(babel[0], () => `<script defer src="${src}"></script>`);
    html = html.replace(/<script type="importmap">[\s\S]*?<\/script>/, '');
    html = html.replace(/<script[^>]*src="https:\/\/unpkg\.com\/(@babel\/standalone|react|react-dom)[@/][^"]*"[^>]*><\/script>/g, '');
  }

  if (/unpkg\.com\/lucide@/.test(html)) {
    const body = await fs.readFile(path.join(NM, 'lucide/dist/umd/lucide.min.js'));
    html = html.replace(/https:\/\/unpkg\.com\/lucide@[^"]*/g, await emit('lucide', 'js', body));
  }
  for (const m of html.matchAll(/https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/font-awesome\/(6\.[04]\.0)\/(css|js)\/all\.min\.(css|js)/g)) {
    const local = m[2] === 'css'
      ? await fontAwesome(m[1])
      : await emit('fontawesome', 'js', await fs.readFile(path.join(NM, 'fa640/js/all.min.js')));
    html = html.replaceAll(m[0], local);
  }
  await fs.writeFile(file, html);
}

let failed = 0;
for (const tool of TOOLS) {
  try {
    await localize(tool);
    console.log(`[tools] ${tool} ok`);
  } catch (e) {
    failed++;
    console.warn(`::warning::[tools] ${tool} 維持使用外部程式：${e.message}`);
  }
}
console.log(`[tools] 完成 ${TOOLS.length - failed}/${TOOLS.length}`);
