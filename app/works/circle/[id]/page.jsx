import Link from 'next/link';
import { notFound } from 'next/navigation';
import Banner from '../../../../components/Banner';
import FilterableGrid from '../../../../components/FilterableGrid';
import Breadcrumb from '../../../../components/Breadcrumb';
import { ItemListJsonLd } from '../../../../components/JsonLd';
import { pagedCircles, getCircle, lite } from '../../../../lib/books';

export function generateStaticParams() {
  const ids = pagedCircles().map((c) => ({ id: c.id }));
  return ids.length ? ids : [{ id: 'none' }];
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const c = getCircle(id);
  if (!c) return { title: 'サークル別ランキング' };
  const names = c.books.slice(0, 3).map((b) => b.title).join('、');
  return {
    title: `${c.name} の作品一覧`,
    description: `FANZA同人の売れ筋から ${c.name} の${c.count}点を掲載。最高${c.best}位。${names ? `${names} など。` : ''}`,
    alternates: { canonical: './' },
  };
}

export default async function CirclePage({ params }) {
  const { id } = await params;
  const circle = getCircle(id);
  if (!circle) notFound();

  const banner = circle.books.slice(0, 5).map((b) => ({
    book: { isbn: b.isbn, title: b.title, author: b.author, price: b.price, image: b.image, caption: (b.caption || '').slice(0, 90) },
    badge: `${circle.name}`,
    kind: 'rank',
  }));

  return (
    <>
      <Banner items={banner} />
      <section>
        <Breadcrumb items={[{ name: 'サークル別ランキング', href: '/works/circle/' }, { name: circle.name }]} />
        <ItemListJsonLd name={`${circle.name} の作品一覧`} books={circle.books} path="/works/" />
        <h1>{circle.name}</h1>
        <p className="muted">
          売れ筋上位に入っている{circle.count}点です。このサークルの最高順位は{circle.best}位
          {circle.rating > 0 && `、レビューの平均は★${circle.rating.toFixed(2)}（${circle.reviews}件）`}です。
          {circle.notable && ' FANZAで「注目サークル」に挙がっています。'}
          {circle.fresh && ' FANZAで「新規サークル」に挙がっています。'}
        </p>
        <FilterableGrid books={lite(circle.books)} ranked placeholder={`${circle.name}の中から探す`} />
      </section>
      <section>
        <p className="muted">
          <Link href="/works/circle/">サークル別ランキングの一覧 →</Link>{' '}
          <Link href="/works/">売れ筋ランキング →</Link>
        </p>
      </section>
    </>
  );
}
