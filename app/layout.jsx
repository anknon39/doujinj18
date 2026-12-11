import './globals.css';
import { site } from '../config/site.mjs';

// サイト共通のOGP画像（scripts/make-og.mjs 製）。
// 作品ページだけは各ページ側で表紙画像に差し替えている。
const ogDefault = [{ url: new URL('/og/default.png', site.url).toString(), width: 1200, height: 630 }];

export const metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.name, template: `%s | ${site.name}` },
  description: site.description,
  alternates: { canonical: './' },
  openGraph: { type: 'website', siteName: site.name, locale: 'ja_JP', url: './', images: ogDefault },
  twitter: { card: 'summary_large_image', site: site.x.handle, creator: site.x.handle, images: ogDefault },
  // 成人向けサイトであることを示す（フィルタリングソフト・検索エンジン向け）
  other: { rating: 'adult', RATING: 'RTA-5042-1996-1400-1577-RTA' },
  // 検索結果には出す。成人向けの判定は上の rating メタで行う
  robots: { index: true, follow: true },
  ...(site.googleVerification ? { verification: { google: site.googleVerification } } : {}),
};

export default function RootLayout({ children }) {
  return (
    <html lang="ja">
      <body>
        {children}
        {site.analyticsToken ? (
          // Cloudflare Web Analytics（Cookieを使わず、個人を追跡しない）
          <script
            type="module"
            src="https://static.cloudflareinsights.com/beacon.min.js"
            data-cf-beacon={JSON.stringify({ token: site.analyticsToken })}
          />
        ) : null}
      </body>
    </html>
  );
}
