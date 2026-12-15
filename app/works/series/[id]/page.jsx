import Link from 'next/link';
import { notFound } from 'next/navigation';
import FilterableGrid from '../../../../components/FilterableGrid';
import Breadcrumb from '../../../../components/Breadcrumb';
import { ItemListJsonLd } from '../../../../components/JsonLd';
import { allSeries, getSeries, lite } from '../../../../lib/books';

export function generateStaticParams() {
  const ids = allSeries().map((s) => ({ id: s.id }));
  return ids.length ? ids : [{ id: 'none' }];
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const s = getSeries(id);
  if (!s) return { title: 'シリーズ別ランキング' };
  const names = s.books.slice(0, 3).map((b) => b.title).join('、');
  return {
    title: `${s.name} の作品一覧`,
    description: `${s.name} の${s.count}点を売れ筋順に掲載。最高${s.best}位。${names ? `${names} など。` : ''}`,
    alternates: { canonical: './' },
  };
}

export default async function SeriesPage({ params }) {
  const { id } = await params;
  const series = getSeries(id);
  if (!series) notFound();

  return (
    <>
      <section>
        <Breadcrumb items={[{ name: 'シリーズ別ランキング', href: '/works/series/' }, { name: series.name }]} />
        <ItemListJsonLd name={`${series.name} の作品一覧`} books={series.books} path="/works/" />
        <h1>{series.name}</h1>
        <p className="muted">
          {series.count}点を売れ筋順に並べています。このシリーズの最高順位は{series.best}位
          {series.rating > 0 && `、レビューの平均は★${series.rating.toFixed(2)}（${series.reviews}件）`}です。
        </p>
        <FilterableGrid books={lite(series.books)} ranked placeholder={`${series.name}の中から探す`} />
      </section>
      <section>
        <p className="muted">
          <Link href="/works/series/">シリーズ別ランキングの一覧 →</Link>{' '}
          <Link href="/works/">総合の売れ筋ランキング →</Link>
        </p>
      </section>
    </>
  );
}
