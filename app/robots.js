import { site } from '../config/site.mjs';

// /robots.txt を書き出す（検索エンジンに巡回を許可し、サイトマップの場所を伝える）
export const dynamic = 'force-static';

export default function robots() {
  return {
    rules: [{ userAgent: '*', allow: '/' }],
    sitemap: new URL('/sitemap.xml', site.url).toString(),
  };
}
