import Link from 'next/link';
import { site } from '../config/site.mjs';

// パンくずリスト。画面に出すと同時に、検索エンジン向けの BreadcrumbList も書き出す。
// items: [{ name, href }] （最後の要素は現在地なので href を省く）
export default function Breadcrumb({ items }) {
  const trail = [{ name: 'ホーム', href: '/works/' }, ...items];
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      ...(it.href ? { item: new URL(it.href, site.url).toString() } : {}),
    })),
  };

  return (
    <>
      <nav className="breadcrumb" aria-label="パンくずリスト">
        <ol>
          {trail.map((it, i) => (
            <li key={i}>
              {it.href ? <Link href={it.href}>{it.name}</Link> : <span aria-current="page">{it.name}</span>}
            </li>
          ))}
        </ol>
      </nav>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </>
  );
}
