import Link from 'next/link';
import FilterableGrid from '../../../components/FilterableGrid';
import TagChips from '../../../components/TagChips';
import Breadcrumb from '../../../components/Breadcrumb';
import '../../../components/tagindex.css';
import { ItemListJsonLd } from '../../../components/JsonLd';
import { newBooks, newBooksByTag, newBooksByGenre, lite, NEW_DAYS } from '../../../lib/books';

// カードで見せるタグの数。残りはタグ名だけ並べる
const FEATURED = 18;
const TOP_N = 3;

export function generateMetadata() {
  const list = newBooks();
  const names = list.slice(0, 3).map((b) => b.title).join('、');
  return {
    title: '新着ランキング',
    description:
      `うすほん書架の直近${NEW_DAYS}日に発売された${list.length}点を、売れ筋順に並べた新着ランキング。` +
      `タグ別・ジャンル別にも分けています。${names ? `${names} など。` : ''}`,
    alternates: { canonical: './' },
  };
}

export default function NewPage() {
  const list = newBooks();
  const byTag = newBooksByTag();
  const featured = byTag.slice(0, FEATURED);
  const rest = byTag.slice(FEATURED).map((t) => ({ id: t.id, name: t.name, count: t.books.length }));
  const byGenre = newBooksByGenre();

  return (
    <>
      <section>
        <Breadcrumb items={[{ name: '新着ランキング' }]} />
        <ItemListJsonLd name="新着ランキング" books={list} path="/works/" />
        <h1>新着ランキング</h1>
        <p className="muted">
          直近{NEW_DAYS}日に発売された{list.length}点を、売れ筋順に並べています。
          発売日が新しい作品はレビューがまだ少ないので、★の数は参考程度に見てください。
        </p>
        {list.length > 0 ? (
          <FilterableGrid books={lite(list)} ranked placeholder="新着の中から探す" />
        ) : (
          <p className="muted">直近{NEW_DAYS}日に発売された作品が、売れ筋の取得範囲に入っていません。</p>
        )}
      </section>

      {byGenre.length > 1 && (
        <section>
          <h2>ジャンル別の新着</h2>
          <p className="muted">ジャンルごとに、新着を売れ筋順で出しています。</p>
          <ul className="tagrank">
            {byGenre.map((x) => (
              <li key={x.genre.id} className="tagrank-card">
                <div className="head">
                  <Link href={`/works/genre/${x.genre.id}/`} className="name">{x.genre.label}</Link>
                  <span className="num">新着{x.books.length}点</span>
                </div>
                <p className="label">このジャンルの新着上位</p>
                <ul className="tagrank-top">
                  {x.books.slice(0, TOP_N).map((b, i) => (
                    <li key={b.isbn}>
                      <Link href={`/works/${b.isbn}/`}>
                        <span className="cover">
                          {b.image ? <img src={b.image} alt="" loading="lazy" /> : <span className="noimg">NO IMAGE</span>}
                          <span className="rank">{i + 1}</span>
                        </span>
                        <span className="t">{b.title}</span>
                        <span className="price">{b.price.toLocaleString('ja-JP')}円</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link href={`/works/genre/${x.genre.id}/`} className="more">{x.genre.label} を新着以外も見る →</Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {featured.length > 0 && (
        <section>
          <h2>タグ別の新着</h2>
          <p className="muted">
            新着が{TOP_N}点以上あるタグを、作品数の多い順に出しています。
            これに満たないタグは、順位として意味がないので載せていません。
          </p>
          <ul className="tagrank">
            {featured.map((t) => (
              <li key={t.id} className="tagrank-card">
                <div className="head">
                  <Link href={`/works/tag/${t.id}/`} className="name">#{t.name}</Link>
                  <span className="num">新着{t.books.length}点</span>
                </div>
                <p className="label">このタグの新着上位</p>
                <ul className="tagrank-top">
                  {t.books.slice(0, TOP_N).map((b, i) => (
                    <li key={b.isbn}>
                      <Link href={`/works/${b.isbn}/`}>
                        <span className="cover">
                          {b.image ? <img src={b.image} alt="" loading="lazy" /> : <span className="noimg">NO IMAGE</span>}
                          <span className="rank">{i + 1}</span>
                        </span>
                        <span className="t">{b.title}</span>
                        <span className="price">{b.price.toLocaleString('ja-JP')}円</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link href={`/works/tag/${t.id}/`} className="more">#{t.name} を新着以外も見る →</Link>
              </li>
            ))}
          </ul>
          {rest.length > 0 && (
            <>
              <h3>そのほかのタグ</h3>
              <p className="muted">数字は新着の作品数です。</p>
              <TagChips tags={rest} />
            </>
          )}
        </section>
      )}

      <section>
        <p className="muted">
          発売日はFANZAの配信開始日です。売れ筋の取得範囲に入っていない新作は出てきません。{' '}
          <Link href="/works/tag/">タグ別ランキング（新着以外も含む）→</Link>
        </p>
      </section>
    </>
  );
}
