import Link from 'next/link';
import { KIND_TITLE, KINDS, PRICES, RATINGS } from './shop-filters';

// トップの左側。押すと、その条件で絞り込んだ検索ページへ移る
export default function ShopSidebar({ tags }) {
  const to = (k, v) => `/works/search/?${k}=${encodeURIComponent(v)}`;
  return (
    <nav className="side" aria-label="条件から探す">
      <h2>{KIND_TITLE}</h2>
      <ul>{KINDS.map((k) => <li key={k.id}><Link href={to('kind', k.id)}>{k.label}</Link></li>)}</ul>
      <h2>価格</h2>
      <ul>{PRICES.map((p) => <li key={p.id}><Link href={to('price', p.id)}>{p.label}</Link></li>)}</ul>
      <h2>評価</h2>
      <ul>{RATINGS.map((r) => <li key={r.id}><Link href={to('rating', r.id)}>{r.label}</Link></li>)}</ul>
      <h2>タグ</h2>
      <ul>
        {tags.map((t) => (
          <li key={t.id}><Link href={`/works/tag/${t.id}/`}>{t.name}<span>{t.count}</span></Link></li>
        ))}
        <li><Link href="/works/tag/" className="side-more">すべてのタグ</Link></li>
      </ul>
    </nav>
  );
}
