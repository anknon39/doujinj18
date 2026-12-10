import Link from 'next/link';
import TagChips from '../../../components/TagChips';
import Breadcrumb from '../../../components/Breadcrumb';
import '../../../components/tagindex.css';
import { allTags, booksByTag } from '../../../lib/books';

// 上位いくつのタグをカードで見せるか
const FEATURED = 18;
// カード内に出す作品数
const TOP_N = 3;

// カードに出す作品を選ぶ。総合1位の作品はタグが20個以上付いていて、
// 素直に売れ筋順で出すと全カードの先頭が同じ作品になってしまう。
// そこで一覧ページでは、一度出した作品を他のカードに出さない。
// （この並びはタグ内の順位ではなくなるので「注目作」として出す。
//   正確な順位は各タグのページ側で 1位から最後まで付けている）
function pickFeatured(tags) {
  const used = new Set();
  return tags.map((t) => {
    const list = booksByTag(t.name);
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
    'FANZAブックスの成人コミックを、巨乳・中出し・単行本などのタグ別に売れ筋ランキングでまとめた一覧。全166タグを作品数順に掲載し、タグごとに1位から順位を付けています。',
  alternates: { canonical: './' },
};

export default function TagIndexPage() {
  const tags = allTags();
  const featured = pickFeatured(tags.slice(0, FEATURED));
  const rest = tags.slice(FEATURED);

  return (
    <section>
      <Breadcrumb items={[{ name: 'タグ別ランキング' }]} />
      <h1>タグ別ランキング</h1>
      <p className="muted">
        タグ名を押すと、そのタグが付いた作品を売れ筋順の1位から全部見られます。タグは全{tags.length}種類。
      </p>

      {featured.length > 0 && (
        <>
          <h2>作品数の多いタグ</h2>
          <p className="muted">各タグのページで、1位から順位を付けて並べています。</p>
          <ul className="tagrank">
            {featured.map((t) => (
              <li key={t.id} className="tagrank-card">
                <div className="head">
                  <Link href={`/works/tag/${t.id}/`} className="name">#{t.name}</Link>
                  <span className="num">{t.count}点</span>
                </div>
                <p className="label">このタグの注目作</p>
                <ul>
                  {t.top.map((b) => (
                    <li key={b.isbn}>
                      <Link href={`/works/${b.isbn}/`}>{b.title}</Link>
                      <br />
                      <span className="price">{b.price.toLocaleString('ja-JP')}円</span>
                    </li>
                  ))}
                </ul>
                <Link href={`/works/tag/${t.id}/`} className="more">#{t.name} の{t.count}点をすべて見る →</Link>
              </li>
            ))}
          </ul>
        </>
      )}

      {rest.length > 0 && (
        <>
          <h2>すべてのタグ</h2>
          <p className="muted">数字はそのタグが付いた作品数です。</p>
          <TagChips tags={rest} />
        </>
      )}
    </section>
  );
}
