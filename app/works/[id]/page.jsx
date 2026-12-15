import { notFound } from 'next/navigation';
import { pageBooks, getBook, getGenre, relatedBooks, seriesMates, lite } from '../../../lib/books';
import RelatedWorks from '../../../components/RelatedWorks';
import TagChips from '../../../components/TagChips';
import Breadcrumb from '../../../components/Breadcrumb';
import { BookJsonLd } from '../../../components/JsonLd';
import { site } from '../../../config/site.mjs';

export function generateStaticParams() {
  // 静的書き出しでは空だとエラーになるので、データが無い時はダミーを1つ置く
  return pageBooks.length ? pageBooks.map((b) => ({ id: b.isbn })) : [{ id: 'none' }];
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const b = getBook(id);
  if (!b) return {};
  const description = `${b.title}${b.author ? `／${b.author}` : ''}（${b.store}）`;
  // SNSにURLを貼ったとき、ストアが配信している公式の表紙がカードに表示される
  const images = b.image ? [b.image] : [];
  return {
    title: b.title,
    description,
    alternates: { canonical: './' },
    openGraph: { type: 'article', title: b.title, description, images },
    twitter: { card: images.length ? 'summary_large_image' : 'summary', title: b.title, description, images },
  };
}

export default async function BookPage({ params }) {
  const { id } = await params;
  const b = getBook(id);
  if (!b) notFound();
  const mates = lite(seriesMates(b));
  const related = [...mates, ...lite(relatedBooks(b))];

  return (
    <>
      <Breadcrumb items={[{ name: b.title }]} />
      <BookJsonLd book={b} url={new URL(`/works/${b.isbn}/`, site.url).toString()} />
    <article className="detail">
      <div className="detail-cover">
        {b.image ? <img src={b.image} alt={b.title} /> : <div className="noimg big">NO IMAGE</div>}
      </div>
      <div className="detail-body">
        <p className="tags">
          {b.genres.map((g) => (
            <span key={g} className="tag">{getGenre(g)?.label}</span>
          ))}
        </p>
        <h1>{b.title}</h1>
        <TagChips tags={b.tags} />
        <p>{b.author}{b.publisher ? ` ／ ${b.publisher}` : ''}</p>
        {b.salesDate && <p className="muted">配信日: {b.salesDate}</p>}
        {b.reviewCount > 0 && <p>レビュー ★{b.reviewAverage.toFixed(1)}（{b.reviewCount}件）</p>}
        <p className="detail-price">{b.price ? `¥${b.price.toLocaleString()}` : '価格は FANZA で確認'}<span className="muted">（取得時点）</span></p>
        <div className="buy">
          <a href={b.storeUrl} target="_blank" rel="sponsored noopener" className="btn fanza">
            {b.store || 'FANZAブックス'}で見る
          </a>
        </div>
        <p className="pr-note">※ 上のボタンはアフィリエイトリンク（広告）です。</p>
      </div>
    </article>
    {related.length > 0 && (
      <section>
        <h2>{mates.length > 0 ? '同じシリーズ・同じタグの作品' : '同じタグが付いた作品'}</h2>
        <p className="muted">
          {mates.length > 0 && <>同じシリーズの{mates.length}点を先に出しています。その後は</>}
          開くたびに並び順が変わります。画像を押すとその作品のページへ移動します。
        </p>
        <RelatedWorks books={related} pinned={mates.length} />
      </section>
    )}
    </>
  );
}
