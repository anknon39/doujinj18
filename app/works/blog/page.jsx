import Breadcrumb from '../../../components/Breadcrumb';
import PostList from '../../../components/PostList';
import EditorLink from '../../../components/EditorLink';
import { site, paths } from '../../../config/site.mjs';
import { allPosts, litePosts } from '../../../lib/posts';

export const metadata = {
  title: 'ブログ',
  description: `${site.name}の読書メモ。読んだ成人コミックの感想、作家ごとのまとめ、テーマ別の特集を書いています。`,
  alternates: { canonical: './' },
};

export default function BlogIndex() {
  const posts = allPosts();

  return (
    <section>
      <Breadcrumb items={[{ name: 'ブログ' }]} />
      <h1>ブログ</h1>
      <EditorLink base={paths.blog} configHref="/works/config/" />
      <p className="muted">読んだ成人コミックの感想や、テーマ別のまとめを書いています。</p>

      {posts.length === 0 ? (
        <p className="empty">まだ記事がありません。</p>
      ) : (
        <PostList posts={litePosts(posts)} base={paths.blog} />
      )}
    </section>
  );
}
