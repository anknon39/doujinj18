'use client';

import { useEffect, useState } from 'react';
import BookCard from './BookCard';

// 同じタグの作品を、ページを開くたびに違う順番で見せる。
// 最初の描画はサーバー側と同じ並び（売れ筋順）にしておき、
// 表示後に並べ替える。こうしないと表示内容がサーバーとずれてしまう。
export default function RelatedWorks({ books, show = 12, pinned = 0 }) {
  const [list, setList] = useState(() => books.slice(0, show));

  useEffect(() => {
    const head = books.slice(0, pinned);
    const a = books.slice(pinned);
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    setList([...head, ...a].slice(0, show));
  }, [books, show, pinned]);

  if (!list.length) return null;
  return (
    <div className="grid">
      {list.map((b) => (
        <BookCard key={b.isbn} book={b} />
      ))}
    </div>
  );
}
