import Link from 'next/link';
import Breadcrumb from '../../../components/Breadcrumb';
import '../../../components/tagindex.css';
import { allCircles, pagedCircles, allBooks } from '../../../lib/books';

const TOP_N = 3;

export const metadata = {
  title: 'サークル別ランキング',
  description:
    'FANZA同人の売れ筋を、サークル別にまとめた一覧。各サークルが取った一番良い順位の順に並べ、新規サークルも示しています。',
  alternates: { canonical: './' },
};

export default function CircleIndexPage() {
  const all = allCircles();
  const paged = pagedCircles();
  const singles = all.filter((c) => c.count === 1);
  const fresh = all.filter((c) => c.fresh || c.notable);

  return (
    <section>
      <Breadcrumb items={[{ name: 'サークル別ランキング' }]} />
      <h1>サークル別ランキング</h1>
      <p className="muted">
        サークルごとに、そのサークルが取った<b>一番良い順位</b>の順に並べています。同じ順位なら作品数の多い方が上です。
        売れ筋上位{allBooks.length}点は{all.length}サークルに分かれており、
        そのうち複数の作品が入っているのは{paged.length}サークルだけです。
      </p>

      {fresh.length > 0 && (
        <>
          <h2>注目・新規サークル</h2>
          <p className="muted">FANZAで「注目サークル」「新規サークル」に挙がっているサークルです。</p>
          <p className="muted" style={{ lineHeight: 2 }}>
            {fresh.map((c, i) => (
              <span key={c.id}>
                {i > 0 && ' / '}
                {c.count >= 2 ? (
                  <Link href={`/works/circle/${c.id}/`}>{c.name}</Link>
                ) : (
                  <Link href={`/works/${c.books[0].isbn}/`}>{c.name}</Link>
                )}
                （{c.notable ? '注目' : '新規'}・{c.count}点）
              </span>
            ))}
          </p>
        </>
      )}

      <h2>複数の作品が入っているサークル</h2>
      <ul className="tagrank">
        {paged.map((c, i) => (
          <li key={c.id} className="tagrank-card">
            <div className="head">
              <Link href={`/works/circle/${c.id}/`} className="name">{i + 1}. {c.name}</Link>
              <span className="num">{c.count}点</span>
            </div>
            <p className="label">
              最高{c.best}位
              {c.rating > 0 && ` ・ ★${c.rating.toFixed(2)}`}
              {c.notable && ' ・ 注目サークル'}
              {c.fresh && ' ・ 新規サークル'}
            </p>
            <ul className="tagrank-top">
              {c.books.slice(0, TOP_N).map((b) => (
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
            <Link href={`/works/circle/${c.id}/`} className="more">{c.name} の{c.count}点をすべて見る →</Link>
          </li>
        ))}
      </ul>

      {singles.length > 0 && (
        <>
          <h2>1作品が入っているサークル</h2>
          <p className="muted">
            {singles.length}サークル。作品が1点だけなので、サークルのページは作らず作品へ直接リンクしています。
          </p>
          <p className="muted" style={{ lineHeight: 2 }}>
            {singles.map((c, i) => (
              <span key={c.id}>
                {i > 0 && ' / '}
                <Link href={`/works/${c.books[0].isbn}/`}>{c.name}</Link>
              </span>
            ))}
          </p>
        </>
      )}
    </section>
  );
}
