import FilterableGrid from '../../../components/FilterableGrid';
import Breadcrumb from '../../../components/Breadcrumb';
import { allTags, booksByGenre, lite } from '../../../lib/books';
import { visibleGenres } from '../../../config/site.mjs';

// 中身はランキングと同じ作品なので、検索結果には出さない
export const metadata = {
  title: '作品を探す',
  description: '掲載中の作品を、種類・価格・評価で絞り込んで探せます。',
  alternates: { canonical: './' },
  robots: { index: false, follow: true },
};

export default function SearchPage() {
  return (
    <section>
      <Breadcrumb items={[{ name: '作品を探す' }]} />
      <h1>作品を探す</h1>
      <FilterableGrid
        books={lite(booksByGenre(visibleGenres[0].id))}
        tags={allTags().map(({ id, name, count }) => ({ id, name, count }))}
        ranked
        fromUrl
        pageSize={40}
        placeholder="タイトル・サークル名"
      />
    </section>
  );
}
