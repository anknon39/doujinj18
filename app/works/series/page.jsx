import Link from 'next/link';
import Breadcrumb from '../../../components/Breadcrumb';
import '../../../components/tagindex.css';
import { allSeries, allBooks, SERIES_LIMIT } from '../../../lib/books';

const FEATURED = 18;
const TOP_N = 3;

export function generateMetadata() {
  const list = allSeries();
  const names = list.slice(0, 3).map((s) => s.name).join('、');
  return {
    title: 'シリーズ別ランキング',
    description:
      `FANZA同人の作品を、続きもののシリーズごとに売れ筋ランキングでまとめた一覧。` +
      `${list.length}シリーズを、各シリーズの一番良い順位の順に並べています。${names ? `${names} など。` : ''}`,
    alternates: { canonical: './' },
    // 対象のシリーズが無い間は検索結果に出さない
    robots: list.length === 0 ? { index: false, follow: true } : undefined,
  };
}

export default function SeriesIndexPage() {
  const list = allSeries();
  const featured = list.slice(0, FEATURED);
  const rest = list.slice(FEATURED);
  const covered = list.reduce((n, s) => n + s.count, 0);
  const capped = list.length >= SERIES_LIMIT;

  if (list.length === 0) {
    return (
      <section>
        <Breadcrumb items={[{ name: 'シリーズ別ランキング' }]} />
        <h1>シリーズ別ランキング</h1>
        <p className="muted">
          いまのところ、売れ筋の取得範囲に<b>同じシリーズの点が2点以上そろっているもの</b>がありません。
          そろうとここに並びます。
        </p>
      </section>
    );
  }

  return (
    <section>
      <Breadcrumb items={[{ name: 'シリーズ別ランキング' }]} />
      <h1>シリーズ別ランキング</h1>
      <p className="muted">
        続きもののシリーズごとに、そのシリーズが取った<b>一番良い順位</b>の順に並べています。
        同じ順位なら点数の多い方が上です。売れ筋に入っている{allBooks.length}点と、
        そこから見つかったランキング外の巻を合わせて、{list.length}シリーズ・{covered}点を載せています
        （1点しかないシリーズは、作品そのものと同じ内容になるので載せていません）。
        {capped && <><br />シリーズ数は上位{SERIES_LIMIT}シリーズまでにしています。</>}
      </p>

      <h2>売れ筋の強いシリーズ</h2>
      <ul className="tagrank">
        {featured.map((s, i) => (
          <li key={s.id} className="tagrank-card">
            <div className="head">
              <Link href={`/works/series/${s.id}/`} className="name">{i + 1}. {s.name}</Link>
              <span className="num">{s.count}点</span>
            </div>
            <p className="label">
              最高{s.best}位
              {s.rating > 0 && ` ・ ★${s.rating.toFixed(2)}`}
            </p>
            <ul className="tagrank-top">
              {s.books.slice(0, TOP_N).map((b) => (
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
            <Link href={`/works/series/${s.id}/`} className="more">{s.name} の{s.count}点をすべて見る →</Link>
          </li>
        ))}
      </ul>

      {rest.length > 0 && (
        <>
          <h2>そのほかのシリーズ</h2>
          <p className="muted">数字は点数です。</p>
          <p className="muted" style={{ lineHeight: 2 }}>
            {rest.map((s, i) => (
              <span key={s.id}>
                {i > 0 && ' / '}
                <Link href={`/works/series/${s.id}/`}>{s.name}</Link>（{s.count}）
              </span>
            ))}
          </p>
        </>
      )}
    </section>
  );
}
