import { site } from '../config/site.mjs';

// 検索エンジン向けの構造化データ。画面には何も出ない。

// ランキングや一覧ページ用。並び順つきの作品リストを伝える。
export function ItemListJsonLd({ name, books, path }) {
  if (!books?.length) return null;
  const data = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    numberOfItems: books.length,
    itemListElement: books.slice(0, 30).map((b, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      url: new URL(`${path}${b.isbn}/`, site.url).toString(),
      name: b.title,
    })),
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />;
}

// 作品の詳細ページ用。価格やレビューがあれば一緒に伝える。
export function BookJsonLd({ book, url }) {
  if (!book) return null;
  const data = {
    '@context': 'https://schema.org',
    // 同人は同人誌・ゲーム・音声が混ざるので Book ではなく Product を使う
    '@type': 'Product',
    name: book.title,
    url,
    ...(book.author ? { brand: { '@type': 'Brand', name: book.author } } : {}),
    ...(book.publisher ? { manufacturer: { '@type': 'Organization', name: book.publisher } } : {}),
    ...(book.image ? { image: book.image } : {}),
    ...(book.isbn ? { sku: String(book.isbn) } : {}),
    ...(book.salesDate ? { releaseDate: book.salesDate } : {}),
    ...(book.price
      ? {
          offers: {
            '@type': 'Offer',
            price: book.price,
            priceCurrency: 'JPY',
            availability: 'https://schema.org/InStock',
            ...(book.storeUrl ? { url: book.storeUrl } : {}),
          },
        }
      : {}),
    ...(book.reviewCount
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: book.reviewAverage,
            reviewCount: book.reviewCount,
          },
        }
      : {}),
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />;
}

// サイト全体の情報。トップページにだけ置く。
export function WebSiteJsonLd() {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: site.name,
    url: site.url,
    description: site.description,
    inLanguage: 'ja',
    ...(site.x?.url ? { sameAs: [site.x.url] } : {}),
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />;
}
