// content/posts/ に置いた Markdown を記事として読み込む。
// ビルド時にだけ動くので、記事を増やしてもページの表示は重くならない。

import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { marked } from 'marked';
import { site, paths } from '../config/site.mjs';
import { allBooks } from './books';

const DIR = path.join(process.cwd(), 'content', 'posts');

// 記事本文に {{book:ISBN}} と書くと、その本のカードを差し込む。
// 画像・タイトル・価格・アフィリエイトリンクが揃った形で出る。
function renderBookCards(html) {
  return html.replace(/\{\{\s*book:\s*([A-Za-z0-9_-]+)\s*\}\}/g, (_, id) => {
    const b = allBooks.find((x) => String(x.isbn) === String(id));
    if (!b) return `<p class="embed-missing">（作品 ${id} が見つかりません）</p>`;
    const img = b.image
      ? `<img src="${b.image}" alt="" width="300" height="450" loading="lazy" />`
      : '<div class="noimg">NO IMAGE</div>';
    const price = b.price ? `<span class="embed-price">¥${Number(b.price).toLocaleString()}</span>` : '';
    return `<a class="embed-book" href="${sitePath('book', b.isbn)}">
      <span class="embed-cover">${img}</span>
      <span class="embed-body">
        <strong>${escapeHtml(b.title)}</strong>
        <span class="embed-author">${escapeHtml(b.author || '')}</span>
        ${price}
        <span class="embed-cta">詳しく見る</span>
      </span>
    </a>`;
  });
}

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function sitePath(kind, id) {
  const base = kind === 'book' ? paths.book : paths.tag;
  return `${base}${id}/`;
}

// 外部リンクは別タブで開き、広告リンクであることを示す rel を付ける。
// 自分のサイト内へのリンク（/ で始まるもの）はそのまま。
function fixLinks(html) {
  return html.replace(/<a href="([^"]+)"([^>]*)>/g, (m, href, rest) => {
    if (href.startsWith('/') || href.startsWith('#')) return `<a href="${href}"${rest}>`;
    return `<a href="${href}"${rest} target="_blank" rel="sponsored noopener">`;
  });
}

// frontmatter の日付は YAML が Date にしてしまうことがあるので YYYY-MM-DD に揃える
function ymd(v) {
  if (!v) return '';
  if (v instanceof Date && !Number.isNaN(v.getTime())) {
    const p = (n) => String(n).padStart(2, '0');
    return `${v.getUTCFullYear()}-${p(v.getUTCMonth() + 1)}-${p(v.getUTCDate())}`;
  }
  const m = String(v).match(/\d{4}-\d{2}-\d{2}/);
  return m ? m[0] : '';
}

function read(slug) {
  const raw = fs.readFileSync(path.join(DIR, `${slug}.md`), 'utf8');
  const { data, content } = matter(raw);
  const html = fixLinks(renderBookCards(marked.parse(content, { async: false })));
  // 検索と抜粋のために、タグを落とした素のテキストも持っておく
  const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  return {
    slug,
    title: data.title || slug,
    date: ymd(data.date),
    // 書き直したときは updated を入れる。一覧はこの日付の新しい順に並ぶ
    updated: ymd(data.updated),
    tags: Array.isArray(data.tags) ? data.tags : [],
    description: data.description || text.slice(0, 110),
    draft: data.draft === true,
    html,
    text,
  };
}

export function allPosts() {
  if (!fs.existsSync(DIR)) return [];
  return fs
    .readdirSync(DIR)
    .filter((f) => f.endsWith('.md'))
    .map((f) => read(f.replace(/\.md$/, '')))
    .filter((p) => !p.draft)
    .sort((a, b) => (b.updated || b.date).localeCompare(a.updated || a.date));
}

export function getPost(slug) {
  return allPosts().find((p) => p.slug === slug);
}

// 検索用に軽くしたもの（本文全文はブラウザに送らない）
export function litePosts(list = allPosts()) {
  return list.map((p) => ({
    slug: p.slug,
    title: p.title,
    date: p.date,
    updated: p.updated,
    description: p.description,
    tags: p.tags,
    // 検索対象の文字列。長すぎると重いので先頭だけ
    body: p.text.slice(0, 600),
  }));
}
