// 記事ごとのOGP画像（X/SNSのカードに出る1200x630の画像）を作る。
//
//   npm run og
//
// content/posts/*.md を読んで public/og/<slug>.png を書き出す。
// 表紙画像は使わない（記事の内容と関係なく、成人向け画像をカードに出さないため）。
// 文字だけの画像なので、著作権の心配なく使える。
//
// rsvg-convert が必要。Cloudflare のビルド環境には無いので、
// ビルド時ではなくローカルで実行し、出来たPNGをコミットする。

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import matter from 'gray-matter';
import { site } from '../config/site.mjs';

const POSTS = path.join(process.cwd(), 'content', 'posts');
const OUT = path.join(process.cwd(), 'public', 'og');

const W = 1200;
const H = 630;
const PAD = 80;
const TITLE_SIZE = 56;
const LINE_H = 84;
const MAX_LINES = 4;
// 1行に入れる幅。全角を2、半角を1として数える。
// 実際の字幅はフォントサイズちょうどではなく少し広いので、0.92を掛けて余裕を持たせる
const LINE_BUDGET = Math.floor(((W - PAD * 2) / TITLE_SIZE) * 2 * 0.92);

const isWide = (c) => /[ᄀ-ᅟ⺀-꓏가-힣豈-﫿︰-﹯＀-｠￠-￦]/.test(c);
const widthOf = (s) => [...s].reduce((n, c) => n + (isWide(c) ? 2 : 1), 0);

// 行頭に来てはいけない文字（句読点・閉じ括弧・小書き文字）
const NO_LINE_START = '、。，．・：；！？」』）】〉》”’ゝゞヽヾーぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮ';

// 行数を変えずに、各行の長さをできるだけ揃える。
// そのまま折り返すと最後の行に1文字だけ残ることがあるので、
// 必要な行数を先に決めてから、その行数で均等になる幅で折り返す。
function wrap(text) {
  const rough = wrapAt(text, LINE_BUDGET);
  if (rough.length <= 1) return rough;
  const even = Math.ceil(widthOf(text) / rough.length) + 2;
  const balanced = wrapAt(text, Math.min(LINE_BUDGET, even));
  // 均等割りで行数が増えてしまったら、元の折り返しを使う
  return balanced.length === rough.length ? balanced : rough;
}

function wrapAt(text, budget) {
  const lines = [];
  let line = '';
  for (const ch of text) {
    if (widthOf(line) + widthOf(ch) > budget && line) {
      // 行頭禁則：次の行の先頭に来られない文字は、今の行に残す
      if (NO_LINE_START.includes(ch)) {
        line += ch;
        lines.push(line);
        line = '';
        continue;
      }
      lines.push(line);
      line = '';
    }
    line += ch;
  }
  if (line) lines.push(line);
  if (lines.length > MAX_LINES) {
    const kept = lines.slice(0, MAX_LINES);
    kept[MAX_LINES - 1] = kept[MAX_LINES - 1].replace(/.$/, '…');
    return kept;
  }
  return lines;
}

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));

function svg({ title, footer }) {
  const lines = wrap(title);
  // タイトルブロックを縦方向の中央に置く
  const blockH = lines.length * LINE_H;
  const top = (H - blockH) / 2 + LINE_H * 0.72;
  const tspans = lines
    .map((l, i) => `<tspan x="${PAD}" y="${(top + i * LINE_H).toFixed(1)}">${esc(l)}</tspan>`)
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#1d1722"/>
      <stop offset="1" stop-color="#120f16"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <rect x="0" y="0" width="14" height="${H}" fill="#e0457b"/>
  <circle cx="${W - 150}" cy="${H - 120}" r="260" fill="#e0457b" opacity="0.06"/>
  <g font-family="Noto Sans CJK JP, Noto Sans JP, sans-serif">
    <text x="${PAD}" y="${PAD + 14}" font-size="26" font-weight="700" fill="#e0457b" letter-spacing="1">${esc(site.name)}</text>
    <text font-size="${TITLE_SIZE}" font-weight="700" fill="#f1eaf2">${tspans}</text>
    <text x="${PAD}" y="${H - PAD + 4}" font-size="24" fill="#a99db0">${esc(footer)}</text>
  </g>
</svg>`;
}

function build(slug, data) {
  const title = data.title || slug;
  // 既定の文言。記事ごとに変えたいときは front matter に ogFooter を書く。
  const footer = data.ogFooter || 'FANZA同人の売れ筋データから';
  const svgPath = path.join(OUT, `${slug}.svg`);
  const pngPath = path.join(OUT, `${slug}.png`);
  fs.writeFileSync(svgPath, svg({ title, footer }));
  execFileSync('rsvg-convert', ['-w', String(W), '-h', String(H), '-o', pngPath, svgPath]);
  fs.unlinkSync(svgPath);
  return pngPath;
}

fs.mkdirSync(OUT, { recursive: true });

// 記事ごと
let n = 0;
if (fs.existsSync(POSTS)) {
  for (const file of fs.readdirSync(POSTS).filter((f) => f.endsWith('.md'))) {
    const slug = file.replace(/\.md$/, '');
    if (slug.startsWith('_')) continue;
    const { data } = matter(fs.readFileSync(path.join(POSTS, file), 'utf8'));
    if (data.draft) continue;
    const out = build(slug, data);
    console.log(`${slug}.png  ${(fs.statSync(out).size / 1024).toFixed(0)}KB  「${data.title}」`);
    n++;
  }
}

// 記事以外のページ用の既定画像
build('default', { title: site.name, ogFooter: 'FANZA同人の売れ筋をタグ別ランキングでまとめたガイド' });
console.log(`default.png も作成。記事ぶん ${n}件。`);
