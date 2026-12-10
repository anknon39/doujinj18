import fs from 'node:fs';
import path from 'node:path';
import Link from 'next/link';
import Breadcrumb from '../../../../components/Breadcrumb';
import EditorLink from '../../../../components/EditorLink';
import { site, paths } from '../../../../config/site.mjs';
import { allPosts, getPost } from '../../../../lib/posts';

// 記事用のOGP画像（scripts/make-og.mjs で作って public/og/ にコミットしてある）。
// 無い記事は既定の画像にする。
function ogImage(slug) {
  const file = fs.existsSync(path.join(process.cwd(), 'public', 'og', `${slug}.png`)) ? `${slug}.png` : 'default.png';
  return { url: new URL(`/og/${file}`, site.url).toString(), width: 1200, height: 630 };
}

export function generateStaticParams() {
  const list = allPosts();
  // 記事が1本もないと静的書き出しが止まるので、ダミーを1つ返す
  return list.length ? list.map((p) => ({ slug: p.slug })) : [{ slug: 'none' }];
}

export function generateMetadata({ params }) {
  const p = getPost(params.slug);
  if (!p) return { title: '記事' };
  const images = [ogImage(p.slug)];
  return {
    title: p.title,
    description: p.description,
    alternates: { canonical: './' },
    openGraph: {
      type: 'article',
      title: p.title,
      description: p.description,
      publishedTime: p.date || undefined,
      modifiedTime: p.updated || p.date || undefined,
      images,
    },
    twitter: { card: 'summary_large_image', title: p.title, description: p.description, images },
  };
}

export default function Post({ params }) {
  const p = getPost(params.slug);
  if (!p) {
    return (
      <section>
        <h1>記事が見つかりません</h1>
        <p>
          <Link href={paths.blog}>ブログ一覧へ</Link>
        </p>
      </section>
    );
  }

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: p.title,
    description: p.description,
    inLanguage: 'ja',
    url: new URL(`${paths.blog}${p.slug}/`, site.url).toString(),
    ...(p.date ? { datePublished: p.date } : {}),
    ...(p.updated || p.date ? { dateModified: p.updated || p.date } : {}),
    author: { '@type': 'Person', name: site.author || 'and' },
    publisher: { '@type': 'Organization', name: site.name },
    mainEntityOfPage: new URL(`${paths.blog}${p.slug}/`, site.url).toString(),
    ...(p.tags?.length ? { keywords: p.tags.join(', ') } : {}),
  };

  return (
    <>
      <Breadcrumb items={[{ name: 'ブログ', href: paths.blog }, { name: p.title }]} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <article className="post prose">
        <h1>{p.title}</h1>
        <p className="post-meta">
          {p.date && <time dateTime={p.date}>{p.date}</time>}
          {p.updated && p.updated !== p.date && <span>{p.updated} 更新</span>}
          {p.tags?.length > 0 && <span className="post-tags">{p.tags.map((t) => `#${t}`).join('　')}</span>}
        </p>
        <div dangerouslySetInnerHTML={{ __html: p.html }} />
        <p className="post-note">
          この記事には広告（アフィリエイトリンク）が含まれます。価格などは掲載時点の情報です。
        </p>
        <p>
          <Link href={paths.blog}>← ブログ一覧へ</Link>
        </p>
        <EditorLink base={paths.blog} slug={p.slug} label="この記事を編集" />
      </article>
    </>
  );
}
