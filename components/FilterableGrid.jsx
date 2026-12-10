'use client';
import { useState } from 'react';
import BookCard from './BookCard';

// セクションごとの検索窓つき一覧。
// 何も入力していない時は先頭 limit 点（ランキング）を表示し、
// 入力するとそのセクション内の全作品からタイトル・著者・出版社で絞り込む。
export default function FilterableGrid({ books, limit, ranked = false, placeholder, searchOnly = false }) {
  const [q, setQ] = useState('');
  const s = q.trim().toLowerCase();
  const filtered = s
    ? books.filter((b) => `${b.title} ${b.author} ${b.publisher}`.toLowerCase().includes(s))
    : searchOnly ? [] : limit ? books.slice(0, limit) : books;

  return (
    <div className="fgrid" data-isbns={books.map((b) => b.isbn).join(',')} data-limit={limit || 0} data-ranked={ranked ? 1 : 0}>
      <input
        type="search"
        className="fsearch"
        placeholder={placeholder || 'この中から探す（タイトル・著者・出版社）'}
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      {s && <p className="muted">{filtered.length}件見つかりました</p>}
      {searchOnly && !s ? null : filtered.length === 0 ? (
        <p className="empty">該当する作品がありません</p>
      ) : (
        <div className="grid">
          {filtered.map((b) => (
            <BookCard
              key={b.isbn}
              book={b}
              rank={ranked && !s ? books.indexOf(b) + 1 : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
}
