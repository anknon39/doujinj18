import Link from 'next/link';
import Banner from '../../components/Banner';
import FilterableGrid from '../../components/FilterableGrid';
import TagChips from '../../components/TagChips';
import DmmWidget from '../../components/DmmWidget';
import { visibleGenres, site } from '../../config/site.mjs';
import { WebSiteJsonLd, ItemListJsonLd } from '../../components/JsonLd';
import { allBooks, booksByGenre, lite, allTags, bannerBooks } from '../../lib/books';

export const metadata = {
  title: '売れ筋ランキング',
  description: `${site.description} 毎日更新。ハッシュタグ別のランキングから探せます。`,
  alternates: { canonical: './' },
};

export default function Books() {
  return (
    <>
      <WebSiteJsonLd />
      <ItemListJsonLd name="売れ筋の作品" books={allBooks} path="/works/" />

      {/* 最初に作品を見せる。説明文より先に中身が目に入るようにする */}
      <Banner items={bannerBooks()} />

      <section className="hero compact">
        <h1>{site.name}</h1>
        <p>{site.description}</p>
      </section>

      <FilterableGrid books={lite(allBooks)} limit={0} placeholder="タイトル・作者・レーベルで探す" searchOnly />

      {visibleGenres.map((g) => {
        const list = booksByGenre(g.id);
        if (!list.length) return null;
        return (
          <section key={g.id} id={g.id}>
            <h2>{g.label} 売れ筋</h2>
            <FilterableGrid books={lite(list)} limit={12} ranked placeholder={`${g.label}の中から探す`} />
          </section>
        );
      })}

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
