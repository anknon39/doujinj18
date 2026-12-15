import { preReleaseBooks, allSeries } from '../lib/books';
import { site } from '../config/site.mjs';
import { pageBooks, allTags, updatedAt, pagedCircles } from '../lib/books';
import { allPosts } from '../lib/posts';

// /sitemap.xml を書き出す（Google にページ一覧を伝える）
export const dynamic = 'force-static';

export default function sitemap() {
  const u = (path) => new URL(path, site.url).toString();
  const lastModified = new Date(updatedAt);
  return [
    // 入口ページ(/)は noindex なので載せない
    { url: u('/works/'), lastModified, changeFrequency: 'daily', priority: 1 },

    { url: u('/works/circle/'), lastModified, changeFrequency: 'daily', priority: 0.8 },
    ...pagedCircles().map((c) => ({ url: u(`/works/circle/${c.id}/`), lastModified, changeFrequency: 'weekly', priority: 0.6 })),
    { url: u('/works/new/'), lastModified, changeFrequency: 'daily', priority: 0.8 },
    ...(preReleaseBooks().length > 0
      ? [{ url: u('/works/pre-release/'), lastModified, changeFrequency: 'daily', priority: 0.7 }]
      : []),
    ...(allSeries().length > 0
      ? [{ url: u('/works/series/'), lastModified, changeFrequency: 'daily', priority: 0.7 },
         ...allSeries().map((x) => ({ url: u(`/works/series/${x.id}/`), lastModified, changeFrequency: 'weekly', priority: 0.6 }))]
      : []),
    { url: u('/works/tag/'), lastModified, changeFrequency: 'daily', priority: 0.8 },
    ...allTags().map((t) => ({ url: u(`/works/tag/${t.id}/`), lastModified, changeFrequency: 'daily', priority: 0.6 })),
    ...pageBooks.map((b) => ({ url: u(`/works/${b.isbn}/`), lastModified, changeFrequency: 'weekly', priority: 0.5 })),
    ...(allPosts().length ? [{ url: u('/works/blog/'), lastModified, changeFrequency: 'weekly', priority: 0.8 }] : []),
    ...allPosts().map((p) => ({ url: u(`/works/blog/${p.slug}/`), lastModified: p.date ? new Date(p.date) : lastModified, changeFrequency: 'monthly', priority: 0.7 })),
    { url: u('/works/about/'), changeFrequency: 'monthly', priority: 0.2 },
    { url: u('/works/privacy/'), changeFrequency: 'monthly', priority: 0.2 },
  ];
}
