import Link from 'next/link';
import TagChips from '../../../components/TagChips';
import Breadcrumb from '../../../components/Breadcrumb';
import { VideoAdTop } from '../../../components/VideoAdRail';
import '../../../components/tagindex.css';
import { allTags, booksByTag, tagsByGenre } from '../../../lib/books';
import { site } from '../../../config/site.mjs';

// ジャンルごとに、カードで見せるタグの数
const FEATURED = 12;
// カード内に出す作品数
const TOP_N = 3;

// カードに出す作品を選ぶ。売れ筋1位の作品はタグが20個以上付いていて、
// 素直に売れ筋順で出すと全カードの先頭が同じ作品になってしまう。
// そこで一覧ページでは、一度出した作品を他のカードに出さない。
// （この並びはタグ内の順位ではなくなるので「注目作」として出す。
//   正確な順位は各タグのページ側で 1位から最後まで付けている）
function pickFeatured(tags, genreId, used) {
  return tags.map((t) => {
    const list = booksByTag(t.name, genreId);
    const fresh = list.filter((b) => !used.has(b.isbn)).slice(0, TOP_N);
    // 全部すでに他のカードで出ている場合だけ、売れ筋の先頭を1件だけ出す
    const top = fresh.length ? fresh : list.slice(0, 1);
    for (const b of top) used.add(b.isbn);
    return { ...t, top };
  });
}

export const metadata = {
  title: 'タグ別ランキング',
  description:
    'FANZA同人の作品を、タグ別の売れ筋ランキングでまとめた一覧。同人とASMR・音声作品をそれぞれ分けて、タグごとに1位から順位を付けています。',
  alternates: { canonical: './' },
};

export default function TagIndexPage() {
  const groups = tagsByGenre();
  const total = allTags().length;
  const used = new Set();

  return (
    <section>
      <Breadcrumb items={[{ name: 'タグ別ランキング' }]} />
      <h1>タグ別ランキング</h1>
      <p className="muted">
        タグ名を押すと、そのタグが付いた作品を売れ筋順の1位から全部見られます。
        {groups.length > 1 && 'ジャンルごとに分けて並べています。'}
        タグは全{total}種類。
      </p>

      <VideoAdTop />

      {groups.map(({ genre, tags }) => {
        const featured = pickFeatured(tags.slice(0, FEATURED), genre.id, used);
        const rest = tags.slice(FEATURED);
        return (
          <div key={genre.id} id={genre.id}>
            <h2>{genre.label}のタグ</h2>
            <p className="muted">
              {tags.length}種類。各タグのページで、{genre.label}の売れ筋順に1位から並べています。
            </p>
            <ul className="tagrank">
              {featured.map((t) => (
                <li key={t.id} className="tagrank-card">
                  <div className="head">
                    <Link href={`/works/tag/${t.id}/#${genre.id}`} className="name">#{t.name}</Link>
                    <span className="num">{t.count}点</span>
                  </div>
                  <p className="label">このタグの注目作</p>
                  <ul className="tagrank-top">
                  {t.top.map((b) => (
                    <li key={b.isbn}>
                      <Link href={`/works/${b.isbn}/`}>
                        <span className="cover">
                          {b.image ? <img src={b.image} alt="" loading="lazy" /> : <span className="noimg">NO IMAGE</span>}
                        </span>
                        <span className="t">{b.title}</span>
                        <span className="price">{b.price.toLocaleString('ja-JP')}円</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                  <Link href={`/works/tag/${t.id}/#${genre.id}`} className="more">
                    #{t.name} の{t.count}点をすべて見る →
                  </Link>
                </li>
              ))}
            </ul>
            {rest.length > 0 && (
              <>
                <p className="muted" style={{ marginTop: 18 }}>
                  {genre.label}のその他のタグ（数字は作品数）
                </p>
                <TagChips tags={rest} />
              </>
            )}
          </div>
        );
      })}

      <p className="muted" style={{ marginTop: 24 }}>
        <Link href="/works/">{site.name}のトップへ</Link>
      </p>
    </section>
  );
}
