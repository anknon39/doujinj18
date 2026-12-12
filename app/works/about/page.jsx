import { site } from '../../../config/site.mjs';

export const metadata = { title: '広告表記・運営者情報' };

export default function About() {
  // 運営者はXアカウント。未設定のときはサイト名で代替する
  const owner = site.x.handle || site.name;
  return (
    <section className="prose">
      <h1>広告表記・運営者情報</h1>
      <h2>年齢制限について</h2>
      <p>{site.name}は18歳以上の方を対象としたサイトです。18歳未満の方の閲覧は固くお断りします。</p>
      <h2>広告について</h2>
      <p>
        {site.name}は、DMMアフィリエイトに参加しています。当サイトのリンクから作品を購入されると、運営者が紹介料を受け取ることがあります。
        購入手続きはすべてリンク先の FANZA で行われ、当サイトでは作品を販売していません。
      </p>
      <h2>掲載情報について</h2>
      <p>作品の情報・画像は FANZA Webサービスから取得しています。価格などは取得時点の情報で、変わっている場合があります。</p>
      <h2>運営者</h2>
      <p>運営者名：{owner}<br />
        {site.x.url ? (
          <>X（旧Twitter）：<a href={site.x.url} target="_blank" rel="me noopener">{site.x.handle}</a><br /></>
        ) : null}
        お問い合わせ：<a href="https://forms.gle/HK8FjqzrJSn55tkc9" target="_blank" rel="noopener">お問い合わせフォーム</a></p>
    </section>
  );
}
