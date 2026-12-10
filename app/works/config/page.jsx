import Link from 'next/link';
import ConfigEditor from '../../../components/ConfigEditor';
import '../../../components/config.css';
import { paths } from '../../../config/site.mjs';

// サイトの設定を変える画面。検索には出さない（リンクも貼らない）。
export const metadata = {
  title: '設定',
  robots: { index: false, follow: false },
};

export default function ConfigPage() {
  return (
    <section>
      <h1>設定</h1>
      <p className="muted">
        アフィリエイトIDやフロアコードを、GitHubを開かずにここから変えられます。
        保存するとリポジトリの <code>config/settings.mjs</code> が書き換わり、2〜3分でサイトに反映されます。
      </p>
      <ConfigEditor />
      <p className="muted" style={{ marginTop: 20 }}>
        <Link href={paths.blog}>ブログに戻る</Link>
      </p>
    </section>
  );
}
