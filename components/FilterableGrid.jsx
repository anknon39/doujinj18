'use client';
import { useEffect, useId, useMemo, useState } from 'react';
import Link from 'next/link';
import BookCard from './BookCard';
import { KIND_TITLE, KINDS, PRICES, RATINGS, SORTS, EMPTY, fromParams, applyFilters } from './shop-filters';

// これより少ない一覧には、絞り込みを出しても意味がない
const MIN_FOR_FILTERS = 8;

function Options({ title, name, value, options, onChange }) {
  return (
    <fieldset>
      <legend>{title}</legend>
      {[{ id: '', label: 'すべて' }, ...options].map((o) => (
        <label key={o.id}>
          <input type="radio" name={name} checked={value === o.id} onChange={() => onChange(o.id)} />
          {o.label}
        </label>
      ))}
    </fieldset>
  );
}

// 絞り込みと並べ替えつきの商品一覧。
// limit    : 条件なしの時に出す数（0 は全部）
// pageSize : 指定すると、その数ずつ「もっと見る」で足していく
// fromUrl  : ?q= などURLの条件を最初に読む（検索ページ用）
// filters  : false にすると並べ替えだけ出す（1ページに一覧を何本も並べるとき用）
// tags     : 検索語に合うタグへのリンクを出すための一覧（検索ページ用）
export default function FilterableGrid({ books, limit, ranked = false, placeholder, pageSize = 0, fromUrl = false, tags, filters = true }) {
  const uid = useId(); // 1ページに一覧が複数あっても、選択が混ざらないようにする
  const [f, setF] = useState(EMPTY);
  const [ready, setReady] = useState(!fromUrl);
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(pageSize);

  useEffect(() => {
    if (!fromUrl) return;
    setF(fromParams(window.location.search));
    setReady(true);
  }, [fromUrl]);

  const set = (key, value) => {
    setF((cur) => ({ ...cur, [key]: value }));
    setShown(pageSize);
  };

  const q = f.q.trim().toLowerCase();
  const active = Boolean(f.kind || q || f.price || f.rating);
  const result = useMemo(() => applyFilters(books, f), [books, f]);
  const rankOf = useMemo(() => new Map(books.map((b, i) => [b.isbn, i + 1])), [books]);
  const max = pageSize ? shown : !active && f.sort === 'rank' && limit ? limit : result.length;
  // 実際に作品がある種類だけを選択肢に出す
  const kinds = useMemo(() => KINDS.filter((k) => books.some((b) => b.kinds.includes(k.id))), [books]);
  const showRank = ranked && !active && f.sort === 'rank';
  const visible = result.slice(0, max);
  const tagHits = q && tags ? tags.filter((t) => t.name.toLowerCase().includes(q)).slice(0, 8) : [];

  const grid = visible.length === 0 ? (
    <p className="empty">該当する作品がありません。条件をゆるめると見つかるかもしれません。</p>
  ) : (
    <div className="grid">
      {visible.map((b) => (
        <BookCard key={b.isbn} book={b} rank={showRank ? rankOf.get(b.isbn) : undefined} />
      ))}
    </div>
  );

  if (!ready) return <p className="muted">読み込み中です。</p>;
  if (!fromUrl && books.length < MIN_FOR_FILTERS) return grid;

  return (
    <div className={filters ? 'shop' : undefined} data-isbns={books.map((b) => b.isbn).join(',')} data-limit={limit || 0} data-ranked={ranked ? 1 : 0}>
      {filters && (
        <div className="filters">
          <button type="button" className="filters-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
            絞り込み{active ? '（適用中）' : ''}
          </button>
          <div className={`filters-body${open ? ' open' : ''}`}>
            <input
              type="search"
              className="fsearch"
              aria-label={placeholder || 'この中から探す'}
              placeholder={placeholder || 'この中から探す'}
              value={f.q}
              onChange={(e) => set('q', e.target.value)}
            />
            {kinds.length > 1 && <Options title={KIND_TITLE} name={`${uid}kind`} value={f.kind} options={kinds} onChange={(v) => set('kind', v)} />}
            <Options title="価格" name={`${uid}price`} value={f.price} options={PRICES} onChange={(v) => set('price', v)} />
            <Options title="評価" name={`${uid}rating`} value={f.rating} options={RATINGS} onChange={(v) => set('rating', v)} />
            {active && (
              <button type="button" className="filters-clear" onClick={() => { setF({ ...EMPTY, sort: f.sort }); setShown(pageSize); }}>
                条件をクリア
              </button>
            )}
          </div>
        </div>
      )}
      <div className="shop-main">
        <div className="toolbar">
          <p aria-live="polite"><b>{result.length.toLocaleString('ja-JP')}</b>点{visible.length < result.length && `（${visible.length}点を表示中）`}</p>
          <label>
            並べ替え
            <select value={f.sort} onChange={(e) => set('sort', e.target.value)}>
              {SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </label>
        </div>
        {tagHits.length > 0 && (
          <p className="taghits">
            タグで探す：{tagHits.map((t) => <Link key={t.id} href={`/works/tag/${t.id}/`}>#{t.name}（{t.count}）</Link>)}
          </p>
        )}
        {grid}
        {pageSize > 0 && visible.length < result.length && (
          <button type="button" className="more-btn" onClick={() => setShown(shown + pageSize)}>もっと見る</button>
        )}
      </div>
    </div>
  );
}
