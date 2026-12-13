// 全年齢サイトと成人向けサイトを絶対に相互リンクさせないためのチェック。
// ビルド後の出力を走査し、相手側のドメインが1つでも混ざっていたら失敗させる。
// 規約（Amazonアソシエイト・AdSense等）と、検索エンジンからの紐づけを防ぐため。
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ADULT = ['book-affiliate-18.pages.dev', 'doujinj18.pages.dev', 'asmrpick.pages.dev'];
const ALLAGES = ['book-affiliate.pages.dev'];

const side = process.argv[2]; // 'adult' または 'allages'
if (!['adult', 'allages'].includes(side)) {
  console.error('使い方: node scripts/check-separation.mjs <adult|allages>');
  process.exit(2);
}
// 自分と反対側のドメインが出てきたらアウト
const banned = side === 'adult' ? ALLAGES : ADULT;

const root = 'out';
const hits = [];
function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) { walk(p); continue; }
    if (!/\.(html|txt|xml|json|js|css)$/.test(name)) continue;
    const text = readFileSync(p, 'utf8');
    for (const d of banned) if (text.includes(d)) hits.push(`${p} → ${d}`);
  }
}
walk(root);

if (hits.length) {
  console.error('\n✖ 全年齢サイトと成人向けサイトのリンクが混ざっています。');
  console.error('  この2種類は絶対に相互リンクしません（規約・検索エンジンからの紐づけ防止）。\n');
  hits.slice(0, 20).forEach((h) => console.error('  ' + h));
  if (hits.length > 20) console.error(`  ...他 ${hits.length - 20} 件`);
  process.exit(1);
}
console.log(`✓ 分離チェックOK（${side} 側に ${banned.join(', ')} は出ていません）`);
