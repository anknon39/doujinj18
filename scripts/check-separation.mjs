// 全年齢サイトと成人向けサイトを絶対に相互リンクさせないためのチェック。
// ビルド後の出力を走査し、相手側のドメインが1つでも混ざっていたら失敗させる。
// 規約（Amazonアソシエイト・AdSense等）と、検索エンジンからの紐づけを防ぐため。
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ADULT = ['book-affiliate-18.pages.dev', 'doujinj18.pages.dev', 'asmrpick.pages.dev'];
// 絶対に成人向けと結び付けない全年齢サイト。
// 本棚セレクト（mangadmmSelect・全年齢）はここに入れない。年齢確認で「18歳未満」を
// 選んだ人の行き先として、成人向けサイトから一方向にリンクする決まりのため。
// 本棚セレクト側は allages で検査し、成人向けへ戻る導線が無いことを保証する。
const ALLAGES = ['book-affiliate.pages.dev'];
// FANZAの成人向け動画広告の素材。全年齢サイトに1つでも混ざったら失敗させる。
// 全年齢の本棚セレクトは年齢確認で「18歳未満」を選んだ人の行き先なので、ここに
// 成人向けの広告が出ることは絶対に避ける。DMMブックス（全年齢）のリンクは
// 正規の導線なので、動画広告だけを特定できる文字列に限って禁止する。
const ADULT_ADS = ['cc3001.dmm.co.jp/litevideo', '/digital/videoa/', 'litevideo/freepv'];

const side = process.argv[2]; // 'adult' または 'allages'
if (!['adult', 'allages'].includes(side)) {
  console.error('使い方: node scripts/check-separation.mjs <adult|allages>');
  process.exit(2);
}
// 自分と反対側のドメインが出てきたらアウト
const banned = side === 'adult' ? ALLAGES : [...ADULT, ...ADULT_ADS];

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
