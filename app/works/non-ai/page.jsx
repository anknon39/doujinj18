import Link from 'next/link';
import Banner from '../../../components/Banner';
import FilterableGrid from '../../../components/FilterableGrid';
import TagChips from '../../../components/TagChips';
import Breadcrumb from '../../../components/Breadcrumb';
import { ItemListJsonLd } from '../../../components/JsonLd';
import { visibleGenres } from '../../../config/site.mjs';
import { aiBooks, humanBooks, booksByGenre, lite, allTags } from '../../../lib/books';

export function generateMetadata() {
  const names = humanBooks.slice(0, 3).map((b) => b.title).join('、');
  return {
    title: 'AI生成を除く売れ筋ランキング',
    description:
      `FANZA同人の売れ筋から「AI生成」ジャンルの作品を除いた${humanBooks.length}点を掲載。` +
      `AI生成の作品は別のページに分けています。${names ? `${names} など。` : ''}`,
    alternates: { canonical: './' },
  };
}

export default function NonAiPage() {
  const sections = visibleGenres
    .map((g) => ({ genre: g, books: booksByGenre(g.id) }))
    .filter((x) => x.books.length);
  const banner = humanBooks.slice(0, 5).map((b, i) => ({
    book: { isbn: b.isbn, title: b.title, author: b.author, price: b.price, image: b.image, caption: (b.caption || '').slice(0, 90) },
    badge: `売れ筋${i + 1}位`,
    kind: 'rank',
  }));

  return (
    <>
      <Banner items={banner} />
      <section>
        <Breadcrumb items={[{ name: 'AI生成を除く' }]} />
        <ItemListJsonLd name="AI生成を除く売れ筋ランキング" books={humanBooks} path="/works/" />
        <h1>AI生成を除く売れ筋ランキング</h1>
        <p className="muted">
          FANZAで「AI生成」ジャンルに入っている作品を除いた{humanBooks.length}点です。
          AI生成の作品だけを見たい場合は <Link href="/works/ai/">AI生成の売れ筋ランキング</Link>（{aiBooks.length}点）へ。
        </p>
        <FilterableGrid books={lite(humanBooks)} limit={0} placeholder="タイトル・サークル名で探す" searchOnly />
      </section>

      {sections.map((x) => (
        <section key={x.genre.id} id={x.genre.id}>
          <h2>{x.genre.label} 売れ筋</h2>
          <p className="muted">{x.books.length}点を売れ筋順に並べています。</p>
          <FilterableGrid books={lite(x.books)} ranked placeholder={`${x.genre.label}の中から探す`} />
        </section>
      ))}

      {allTags().length > 0 && (
        <section>
          <h2>人気のハッシュタグ</h2>
          <TagChips tags={allTags().slice(0, 30)} />
          <p className="muted" style={{ marginTop: 12 }}>
            <Link href="/works/tag/">タグ別ランキングの一覧（全{allTags().length}タグ）→</Link>
          </p>
        </section>
      )}
    </>
  );
}
