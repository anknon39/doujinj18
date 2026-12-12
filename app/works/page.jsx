import Link from 'next/link';
import Banner from '../../components/Banner';
import FilterableGrid from '../../components/FilterableGrid';
import TagChips from '../../components/TagChips';
import { visibleGenres, site } from '../../config/site.mjs';
import { WebSiteJsonLd, ItemListJsonLd } from '../../components/JsonLd';
import { humanBooks, aiBooks, booksByGenre, lite, allTags, bannerBooks } from '../../lib/books';

export const metadata = {
  title: '売れ筋ランキング',
  description: `${site.description} 毎日更新。ハッシュタグ別のランキングから探せます。`,
  alternates: { canonical: './' },
};

export default function Books() {
  return (
    <>
      <WebSiteJsonLd />
      <ItemListJsonLd name="売れ筋の作品" books={humanBooks} path="/works/" />

      {/* 最初に作品を見せる。説明文より先に中身が目に入るようにする */}
      <Banner items={bannerBooks()} />

      <section className="hero compact">
        <h1>{site.name}</h1>
        <p>{site.description}</p>
      </section>

      <FilterableGrid books={lite(humanBooks)} limit={0} placeholder="タイトル・作者・レーベルで探す" searchOnly />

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

      <section>
        <h2>AI生成で分ける</h2>
        <p className="muted">
          FANZAの「AI生成」ジャンルの作品は、このトップページ・タグ別ランキング・検索には出していません。
          見たい方・避けたい方のどちらも選べるよう、ページを分けています。
        </p>
        <p className="muted" style={{ marginTop: 8 }}>
          <Link href="/works/ai/">AI生成のみを見る（{aiBooks.length}点）→</Link>
        </p>
        <p className="muted" style={{ marginTop: 4 }}>
          <Link href="/works/non-ai/">AI生成を除いた一覧を見る（{humanBooks.length}点）→</Link>
        </p>
      </section>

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
