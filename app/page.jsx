import AgeGate from '../components/AgeGate';
import { site } from '../config/site.mjs';

// このページは年齢確認ボタンだけで中身が薄いので、検索対象から外す。
// 検索の入口は /works/ 側に任せる。
export const metadata = {
  robots: { index: false, follow: true },
  alternates: { canonical: '/works/' },
};

// 入口：年齢確認ページ。ここで「はい」を選んだ人だけが /works/ に進める。
export default function Gate() {
  return (
    <main className="gate">
      <div className="gate-box">
        <p className="gate-mark">18</p>
        <h1>{site.name}</h1>
        <p className="gate-lead">このサイトには、18歳未満の方には不適切な成人向けの内容（作品の表紙画像・紹介）が含まれます。</p>
        <p>あなたは18歳以上ですか？</p>
        <AgeGate exitUrl={site.exitUrl} />
        <p className="gate-note">
          18歳未満の方の閲覧は固くお断りします。<br />
          当サイトはアフィリエイト広告（DMMアフィリエイト）を利用しています。作品の購入は FANZA で行われます。
        </p>
      </div>
    </main>
  );
}
