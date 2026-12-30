import Link from 'next/link';
import Banner from '../../components/Banner';
import BookCard from '../../components/BookCard';
import Shelf, { ShelfHead } from '../../components/Shelf';
import ShopSidebar from '../../components/ShopSidebar';
import { KINDS } from '../../components/shop-filters';
import TagChips from '../../components/TagChips';
import DmmWidget from '../../components/DmmWidget';
import { visibleGenres, site } from '../../config/site.mjs';
import { WebSiteJsonLd, ItemListJsonLd } from '../../components/JsonLd';
import { allBooks, booksByGenre, lite, allTags, bannerBooks, bookFormat, newBooks, preReleaseBooks } from '../../lib/books';

export const metadata = {
  title: '売れ筋ランキング',
  description: `${site.description} 毎日更新。ハッシュタグ別のランキングから探せます。`,
  alternates: { canonical: './' },
};

// ランキングはPCで5列×3段、横に流す棚は1つ12点まで
const RANK_TOP = 15;
const SHELF = 12;
// これより少ない種類は棚にしない
const MIN_SHELF = 5;

export default function Books() {
  const ranking = booksByGenre(visibleGenres[0].id);
  return (
    <>
      <WebSiteJsonLd />
      <ItemListJsonLd name="売れ筋の作品" books={allBooks} path="/works/" />

      {/* 最初に作品を見せる。説明文より先に中身が目に入るようにする */}
      <Banner items={bannerBooks()} />

      <div className="shop">
        <ShopSidebar tags={allTags().slice(0, 16)} />
        <div className="shop-main">
          <section className="hero compact">
            <h1>{site.name}</h1>
            <p>{site.description}</p>
          </section>

          <section id={visibleGenres[0].id}>
            <ShelfHead title="同人 売れ筋ランキング" href="/works/search/" more={`全${ranking.length}点を見る`} />
            <div className="grid">
              {lite(ranking.slice(0, RANK_TOP)).map((b, i) => <BookCard key={b.isbn} book={b} rank={i + 1} />)}
            </div>
          </section>

          {KINDS.map((k) => ({ ...k, books: ranking.filter((b) => bookFormat(b) === k.id) }))
            .filter((k) => k.books.length >= MIN_SHELF)
            .map((k) => (
              <Shelf
                key={k.id}
                title={`${k.label} 売れ筋`}
                href={`/works/search/?kind=${k.id}`}
                books={lite(k.books.slice(0, SHELF))}
              />
            ))}
          <Shelf title="新着の売れ筋" href="/works/new/" books={lite(newBooks().slice(0, SHELF))} />
          <Shelf title="先行配信" href="/works/pre-release/" books={lite(preReleaseBooks().slice(0, SHELF))} />
        </div>
      </div>

      <DmmWidget id="6e22580d364c81f6e6df9694194d5fae" />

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
