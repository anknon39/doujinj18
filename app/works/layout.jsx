import Link from 'next/link';
import { AgeOverlay } from '../../components/AgeGate';
import DmmWidget from '../../components/DmmWidget';
import HeaderSearch from '../../components/HeaderSearch';
import '../../components/shop.css';
import { site, visibleGenres, sisters } from '../../config/site.mjs';
import { updatedAt, isSample, builtAt } from '../../lib/books';
import { preReleaseBooks, allSeries } from '../../lib/books';

// /works/ 以下は未確認のうちは年齢確認パネルで覆う（中身はHTMLに残す）
export default function BooksLayout({ children }) {
  return (
    <>
      <div className="pr-bar">
        18歳以上の方向けのページです。当サイトはアフィリエイト広告（DMMアフィリエイト）を利用しています。作品の購入は FANZA で行われます。
      </div>
      <header className="header">
        <div className="header-main">
          <Link href="/works/" className="logo">{site.name}</Link>
          <HeaderSearch />
        </div>
        <nav className="nav" aria-label="売り場">
          {visibleGenres.map((g) => (
            <Link key={g.id} href={`/works/#${g.id}`}>{g.label} 売れ筋</Link>
          ))}
          <Link href="/works/circle/">サークル別</Link>
          <Link href="/works/new/">新着</Link>
          {preReleaseBooks().length > 0 && (
            <Link href="/works/pre-release/">先行配信</Link>
          )}
          {allSeries().length > 0 && (
            <Link href="/works/series/">シリーズ別</Link>
          )}
          <Link href="/works/tag/">タグ別ランキング</Link>
          <Link href="/works/blog/">ブログ</Link>
        </nav>
      </header>
      <main className="main">
        {children}
        <DmmWidget id={site.widgetId} rail />
      </main>
      <footer className="footer">
        <p className="footer-links">
          <Link href="/works/about/">広告表記・運営者情報</Link>
          <Link href="/works/privacy/">プライバシーポリシー</Link>
          <a href="https://forms.gle/HK8FjqzrJSn55tkc9" target="_blank" rel="noopener">お問い合わせ</a>
          {site.x.url ? (
            <a href={site.x.url} target="_blank" rel="me noopener">X（{site.x.handle}）</a>
          ) : null}
          {sisters.map((s) => (
            <a key={s.url} href={s.url}>姉妹サイト：{s.name}（{s.description}）</a>
          ))}
        </p>
        <p>価格は取得時点の情報です。最新情報は FANZA でご確認ください。{!isSample && `（データ更新: ${new Date(updatedAt).toLocaleDateString('ja-JP', { timeZone: 'Asia/Tokyo' })}）`}
        </p>
        <p>最終更新: {new Date(builtAt).toLocaleDateString('ja-JP', { timeZone: 'Asia/Tokyo' })}</p>
        <p>
          Powered by <a href="https://affiliate.dmm.com/api/" target="_blank" rel="noopener">FANZA Webサービス</a>
        </p>
      </footer>
      <AgeOverlay exitUrl={site.exitUrl} siteName={site.name} />
    </>
  );
}
