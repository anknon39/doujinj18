'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import './banner.css';

// トップのスライドバナー。横スクロール（スワイプ対応）＋ 自動送り ＋ 前後ボタン ＋ ドット。
export default function Banner({ items, interval = 3000 }) {
  const track = useRef(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const go = (i) => {
    const el = track.current;
    if (!el) return;
    const n = (i + items.length) % items.length;
    el.scrollTo({ left: n * el.clientWidth, behavior: 'smooth' });
  };

  // スクロール位置から現在のスライドを求める
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const onScroll = () => setIndex(Math.round(el.scrollLeft / el.clientWidth));
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, []);

  // 自動送り（ホバー中・動きを減らす設定の時は止める）
  useEffect(() => {
    if (paused || items.length < 2) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => go(index + 1), interval);
    return () => clearInterval(t);
  }, [index, paused, items.length, interval]);

  if (!items.length) return null;

  return (
    <section
      className="banner"
      aria-roledescription="carousel"
      aria-label="おすすめの作品"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(index + 1);
        if (e.key === 'ArrowLeft') go(index - 1);
      }}
    >
      <div className="banner-track" ref={track} tabIndex={0}>
        {items.map(({ book, badge, kind }) => (
          <Link key={book.isbn} href={`/works/${book.isbn}/`} className={`slide slide-${kind}`}>
            {book.image && <img className="slide-bg" src={book.image} alt="" aria-hidden="true" width="300" height="450" />}
            <div className="slide-inner">
              <div className="slide-cover">
                {book.image ? <img src={book.image} alt={book.title} width="300" height="450" /> : <div className="noimg">NO IMAGE</div>}
              </div>
              <div className="slide-text">
                <span className="slide-badge">{badge}</span>
                <p className="slide-title">{book.title}</p>
                <p className="slide-author">{book.author}</p>
                {book.caption && <p className="slide-caption">{book.caption}…</p>}
                <span className="slide-cta">詳しく見る{book.price ? `　¥${book.price.toLocaleString()}` : ''}</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
      {items.length > 1 && (
        <>
          <button type="button" className="banner-btn prev" aria-label="前へ" onClick={() => go(index - 1)}>‹</button>
          <button type="button" className="banner-btn next" aria-label="次へ" onClick={() => go(index + 1)}>›</button>
          <div className="banner-dots">
            {items.map((it, i) => (
              <button
                key={it.book.isbn}
                type="button"
                aria-label={`${i + 1}枚目`}
                className={i === index ? 'on' : ''}
                onClick={() => go(i)}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
