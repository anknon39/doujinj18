import Link from 'next/link';
import { notFound } from 'next/navigation';
import Banner from '../../../../components/Banner';
import FilterableGrid from '../../../../components/FilterableGrid';
import TagChips from '../../../../components/TagChips';
import Breadcrumb from '../../../../components/Breadcrumb';
import { ItemListJsonLd } from '../../../../components/JsonLd';
import { allTags, allTagsUnion, getTag, booksByTag, lite, getGenre } from '../../../../lib/books';
import { visibleGenres } from '../../../../config/site.mjs';

export function generateStaticParams() {
  const tags = allTagsUnion();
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
  // ジャンルごとに分けて、それぞれの中で順位を付ける
  const sections = visibleGenres
    .map((g) => ({ genre: g, books: booksByTag(tag.name, g.id) }))
    .filter((x) => x.books.length);
  // AI生成は別立て（一覧には混ぜない）
  const aiList = booksByTag(tag.name, undefined, { ai: true });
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
        <p className="muted">
          このタグが付いた作品：{list.length}点
          {sections.length > 1 && `（${sections.map((x) => `${x.genre.label} ${x.books.length}点`).join(' / ')}）`}
        </p>
      </section>
      {sections.map((x) => (
        <section key={x.genre.id} id={x.genre.id}>
          <h2>
            {x.genre.label} ・ #{tag.name}
          </h2>
          <p className="muted">{x.books.length}点を{x.genre.label}の売れ筋順に並べています。</p>
          <FilterableGrid
            books={lite(x.books)}
            ranked
            placeholder={`${x.genre.label}の #${tag.name} から探す`}
          />
        </section>
      ))}
      {aiList.length > 0 && (
        <section id="ai">
          <h2>AI生成 ・ #{tag.name}</h2>
          <p className="muted">
            FANZAで「AI生成」ジャンルに入っている作品です。上の一覧には混ぜず、ここにまとめています。{aiList.length}点。
            <Link href="/works/ai/"> AI生成の売れ筋をすべて見る →</Link>
          </p>
          <FilterableGrid books={lite(aiList)} ranked placeholder={`AI生成の #${tag.name} から探す`} />
        </section>
      )}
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
