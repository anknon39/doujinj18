import Link from 'next/link';
import PostEditor from '../../../../components/PostEditor';
import { repo, paths } from '../../../../config/site.mjs';

// 記事を書くための下書き画面。検索には出さない（リンクも貼らない）。
export const metadata = {
  title: '記事を書く',
  robots: { index: false, follow: false },
};

export default function EditorPage() {
  return (
    <section>
      <h1>記事を書く</h1>
      <p className="muted">
        ここで書いて、出来上がった内容を GitHub に貼り付けると公開されます。
        この画面で書いただけでは公開されません。
      </p>

      <PostEditor
        repo={repo}
        blogPath={paths.blog}
        booksPath={paths.book}
        bookIdLabel="作品ページ"
        bookIdSample="sample001"
      />

      <p>
        <Link href={paths.blog}>← ブログ一覧へ</Link>
      </p>
    </section>
  );
}
