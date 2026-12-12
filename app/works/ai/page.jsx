import Link from 'next/link';
import Banner from '../../../components/Banner';
import FilterableGrid from '../../../components/FilterableGrid';
import TagChips from '../../../components/TagChips';
import Breadcrumb from '../../../components/Breadcrumb';
import { ItemListJsonLd } from '../../../components/JsonLd';
import { aiBooks, humanBooks, lite, allTags } from '../../../lib/books';

const ranked = () => [...aiBooks].sort((a, b) => (a.rank?.ai ?? 999) - (b.rank?.ai ?? 999));

export function generateMetadata() {
  const list = ranked();
  const names = list.slice(0, 3).map((b) => b.title).join('、');
  return {
    title: 'AI生成の売れ筋ランキング',
    description:
      `FANZA同人で「AI生成」ジャンルに入っている作品${list.length}点を売れ筋順に掲載。` +
      `AI生成ではない作品は別のページに分けています。${names ? `${names} など。` : ''}`,
    alternates: { canonical: './' },
  };
}

export default function AiPage() {
  const list = ranked();
  const tags = allTags(undefined, { ai: true }).slice(0, 30);
  const banner = list.slice(0, 5).map((b, i) => ({
    book: { isbn: b.isbn, title: b.title, author: b.author, price: b.price, image: b.image, caption: (b.caption || '').slice(0, 90) },
    badge: `AI生成 売れ筋${i + 1}位`,
    kind: 'rank',
  }));

  return (
    <>
      <Banner items={banner} />
      <section>
        <Breadcrumb items={[{ name: 'AI生成' }]} />
        <ItemListJsonLd name="AI生成の売れ筋ランキング" books={list} path="/works/" />
        <h1>AI生成の売れ筋ランキング</h1>
        <p className="muted">
          FANZAで「AI生成」ジャンルに入っている作品だけを集めたページです。現在{list.length}点。
          AI生成ではない作品は <Link href="/works/non-ai/">AI生成を除く売れ筋ランキング</Link> にあります。
          このサイトのトップページ・タグ別ランキング・検索には、AI生成の作品は出てきません。
        </p>
        {list.length ? (
          <FilterableGrid books={lite(list)} ranked placeholder="AI生成の中から探す" />
        ) : (
          <p className="muted">
            現在このジャンルから取得できた作品がありません。データ更新のあとに入ってきます。
          </p>
        )}
      </section>

      {tags.length > 0 && (
        <section>
          <h2>AI生成に多いタグ</h2>
          <p className="muted">タグのページでは、AI生成の作品は一番下にまとめています。</p>
          <TagChips tags={tags} />
        </section>
      )}

      <section>
        <p className="muted">
          AI生成かどうかはFANZA側のジャンル指定に従っています。ジャンルが付いていない作品の中にAI生成が含まれる可能性、
          その逆の可能性のどちらも否定はできません。あくまでFANZAの分類をそのまま使った切り分けです。
          AI生成ではない作品{humanBooks.length}点は <Link href="/works/non-ai/">こちら</Link>。
        </p>
      </section>
    </>
  );
}
