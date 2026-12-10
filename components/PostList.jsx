'use client';
import { useState } from 'react';
import Link from 'next/link';

// 記事の一覧。更新の新しい順に並べ、年月ごとに区切って表示する。
// 検索窓でタイトル・説明・本文・タグから絞り込める。
export default function PostList({ posts, base = '/blog/', showSearch = true }) {
  const [q, setQ] = useState('');
  const s = q.trim().toLowerCase();
  const matched = s
    ? posts.filter((p) => `${p.title} ${p.description} ${p.body} ${(p.tags || []).join(' ')}`.toLowerCase().includes(s))
    : posts;

  // 年月でまとめる（並び順はもとのまま＝更新の新しい順）
  const groups = [];
  for (const p of matched) {
    const d = p.updated || p.date || '';
    const key = d ? `${d.slice(0, 4)}年${Number(d.slice(5, 7))}月` : 'その他';
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.items.push(p);
    else groups.push({ key, items: [p] });
  }

  return (
    <div className="postlist">
      {showSearch && (
        <input
          type="search"
          className="fsearch"
          placeholder="記事を探す（タイトル・本文）"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      )}
      {s && <p className="muted">{matched.length}件見つかりました</p>}

      {matched.length === 0 ? (
        <p className="empty">該当する記事がありません</p>
      ) : (
        groups.map((g) => (
          <section key={g.key} className="post-group">
            <h2 className="post-group-head">{g.key}</h2>
            <ul className="posts">
              {g.items.map((p) => (
                <li key={p.slug}>
                  <Link href={`${base}${p.slug}/`}>
                    <span className="post-title">{p.title}</span>
                    <span className="post-dates">
                      {p.updated && p.updated !== p.date ? (
                        <>
                          <time dateTime={p.updated}>{p.updated} 更新</time>
                          <span className="post-orig">（初出 {p.date}）</span>
                        </>
                      ) : (
                        p.date && <time dateTime={p.date}>{p.date}</time>
                      )}
                    </span>
                    {p.description && <span className="post-desc">{p.description}</span>}
                    {p.tags?.length > 0 && (
                      <span className="post-tagline">{p.tags.map((t) => `#${t}`).join('　')}</span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
