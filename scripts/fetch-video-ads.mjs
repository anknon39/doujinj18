// FANZA動画（videoaフロア）の売れ筋から、動画広告レール用のデータを作る。
// 成人向けサイト専用。全年齢サイトでは絶対に実行しない。
//
//   node scripts/fetch-video-ads.mjs --config config/site.mjs --out data/video-ads.json
//
// 必要な環境変数は fetch-dmm.mjs と同じ（DMM_API_ID / DMM_AFFILIATE_ID / DMM_LINK_ID）。
//
// サンプル動画（mp4）は使わない。APIが返す sampleMovieURL はプレイヤーページのURLで、
// mp4の実体は content_id から組み立てられなかった（200件走査して0件）。
// 代わりにパッケージ画像を広告素材として使う。画像はAPIが直接返すので公式の範囲内。
import { writeFile, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const BASE = process.env.DMM_API_BASE || 'https://api.dmm.com/affiliate/v3';
const args = process.argv.slice(2);
const arg = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};

try {
  const env = await readFile(new URL('../.env', import.meta.url), 'utf8');
  for (const line of env.split('\n')) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
} catch {}

const { DMM_API_ID, DMM_AFFILIATE_ID, DMM_LINK_ID } = process.env;
if (!DMM_API_ID || !DMM_AFFILIATE_ID) {
  console.error('DMM_API_ID と DMM_AFFILIATE_ID を設定してください');
  process.exit(1);
}

const configPath = resolve(arg('--config') || 'config/site.mjs');
const outPath = resolve(arg('--out') || 'data/video-ads.json');
const { dmm, site } = await import(pathToFileURL(configPath).href);

// 全年齢サイトでの誤実行を止める。FANZAの広告を全年齢サイトに出すことは絶対にしない。
if (site?.adult !== true) {
  console.error(`${configPath} は成人向けサイトではありません（site.adult が true でない）。中止します。`);
  process.exit(1);
}

// 広告リンク用IDが無いまま作ると、API検索用ID（末尾 -990〜-999）がリンクに入り、
// 「この広告リンクは無効になっており、現在使用できません」になる。媒体の承認待ちの
// サイトではここで止める（ASMRピックは承認後に config の linkAffiliateId を入れる）。
const LINK_ID = DMM_LINK_ID || dmm?.linkAffiliateId;
if (!LINK_ID || /-99\d$/.test(LINK_ID)) {
  console.error('広告リンク用のアフィリエイトIDが未設定です（媒体の承認待ち）。動画広告は作りません。');
  process.exit(0);
}
const toLinkUrl = (url) => (!url || !LINK_ID ? url : url.replace(/([?&]af_id=)[^&]*/, `$1${encodeURIComponent(LINK_ID)}`));


async function call(path, params) {
  const qs = new URLSearchParams({ api_id: DMM_API_ID, affiliate_id: DMM_AFFILIATE_ID, output: 'json', ...params });
  const res = await fetch(`${BASE}/${path}?${qs}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`); // URLにIDが入るので出さない
  const json = await res.json();
  if (String(json.result?.status) !== '200') throw new Error(`API status ${json.result?.status}`);
  return json.result;
}

const WANT = Number(arg('--limit')) || 30; // バナー候補として保存する件数

// 売れ筋の上位から、パッケージ画像のある作品を集める。1ページ100件で足りる。
let items = [];
try {
  const r = await call('ItemList', {
    site: 'FANZA',
    service: 'digital',
    floor: 'videoa',
    sort: 'rank',
    hits: '100',
    offset: '1',
  });
  items = r.items || [];
} catch (e) {
  console.error(`取得失敗: ${e.message}`);
  process.exit(1);
}

const ads = [];
let noImage = 0;

for (const it of items) {
  const image = it.imageURL?.large || it.imageURL?.small || it.imageURL?.list || '';
  if (!it.content_id || !image) {
    noImage += 1;
    continue;
  }
  ads.push({
    contentId: it.content_id,
    title: it.title || '',
    url: toLinkUrl(it.affiliateURL || it.URL),
    image,
  });
  if (ads.length >= WANT) break;
}

console.log(`取得${items.length}件 → 採用${ads.length}件（画像なし${noImage}）`);

if (!ads.length) {
  // 0件でも既存データは残す。上書きして広告を全部消してしまわないため。
  console.error('候補が0件でした。既存の data/video-ads.json は変更しません。');
  process.exit(0);
}

await writeFile(outPath, `${JSON.stringify({ updatedAt: new Date().toISOString(), ads }, null, 2)}\n`);
console.log(`${outPath} に ${ads.length}件 保存しました`);
