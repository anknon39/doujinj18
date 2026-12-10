import Link from 'next/link';
import { notFound } from 'next/navigation';
import Banner from '../../../../components/Banner';
import FilterableGrid from '../../../../components/FilterableGrid';
import TagChips from '../../../../components/TagChips';
import Breadcrumb from '../../../../components/Breadcrumb';
import { ItemListJsonLd } from '../../../../components/JsonLd';
import { allTags, getTag, booksByTag, lite } from '../../../../lib/books';

export function generateStaticParams() {
  const tags = allTags();
  // 静的書き出しでは空だとエラーになるので、タグが無い時はダミーを1つ置く
  return tags.length ? tags.map((t) => ({ id: t.id })) : [{ id: 'none' }];
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const t = getTag(id);
  if (!t) return { title: 'ハッシュタグ' };
  const list = booksByTag(t.name);
  const names = list.slice(0, 3).map((b) => b.title).join('、');
  return {
    title: `#${t.name} の売れ筋ランキング`,
    description: `#${t.name} が付いた作品${list.length}点を人気順に掲載。${names ? `${names} など。` : ''}`,
    alternates: { canonical: './' },
  };
}

export default async function TagPage({ params }) {
  const { id } = await params;
  const tag = getTag(id);
  if (!tag) notFound();
  const list = booksByTag(tag.name);
  const banner = list.slice(0, 5).map((b, i) => ({
    book: { isbn: b.isbn, title: b.title, author: b.author, price: b.price, image: b.image, caption: (b.caption || '').slice(0, 90) },
    badge: `#${tag.name} ${i + 1}位`,
    kind: 'rank',
  }));
  const related = allTags().filter((t) => t.id !== tag.id).slice(0, 20);

  return (
    <>
      <Banner items={banner} />
      <section>
        <Breadcrumb items={[{ name: 'タグ別ランキング', href: '/works/tag/' }, { name: `#${tag.name}` }]} />
        <ItemListJsonLd name={`#${tag.name} の売れ筋ランキング`} books={list} path="/works/" />
        <h1>#{tag.name} の売れ筋ランキング</h1>
        <p className="muted">このタグが付いた作品：{list.length}点</p>
        <FilterableGrid books={lite(list)} ranked placeholder={`#${tag.name} の中から探す`} />
      </section>
      {related.length > 0 && (
        <section>
          <h2>ほかのハッシュタグ</h2>
          <TagChips tags={related} />
          <p className="muted" style={{ marginTop: 12 }}>
            <Link href="/works/tag/">タグ別ランキングの一覧をすべて見る →</Link>
          </p>
        </section>
      )}
    </>
  );
}
