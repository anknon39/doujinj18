// FANZA動画（videoaフロア）の売れ筋から、動画広告レール用のデータを作る。
// 成人向けサイト専用。全年齢サイトでは絶対に実行しない。
//
//   node scripts/fetch-video-ads.mjs --config config/site.mjs --out data/video-ads.json
//
// 必要な環境変数は fetch-dmm.mjs と同じ（DMM_API_ID / DMM_AFFILIATE_ID / DMM_LINK_ID）。
//
// 【重要・公式外の処理について】
// APIが返す sampleMovieURL は「プレイヤーページ」のURLで、別ドメインのiframeになる。
// iframeの中身は外から操作できないため、ミュート自動再生もクリック先の差し替えもできない。
// そこで content_id から配信元の mp4 を直接組み立てている。これはAPIの仕様書には無い方法で、
// 命名規則が変われば動画は取得できなくなる。そのときは下の existing() が全件falseを返し、
// 候補が0件になるだけで、サイト側はパッケージ画像にフォールバックする（壊れない）。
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

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function call(path, params) {
  const qs = new URLSearchParams({ api_id: DMM_API_ID, affiliate_id: DMM_AFFILIATE_ID, output: 'json', ...params });
  const res = await fetch(`${BASE}/${path}?${qs}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`); // URLにIDが入るので出さない
  const json = await res.json();
  if (String(json.result?.status) !== '200') throw new Error(`API status ${json.result?.status}`);
  return json.result;
}

// content_id から配信元mp4の候補URLを組み立てる。
// 例: rbd00185 → https://cc3001.dmm.co.jp/litevideo/freepv/r/rbd/rbd00185/rbd00185_sm_w.mp4
// 末尾の種別は画質違い。レール広告は幅150pxなので、軽い順に試す。
const VARIANTS = ['_sm_w', '_dmb_w', '_mhb_w', '_sm_s', '_dm_w'];
function mp4Candidates(cid) {
  const head1 = cid.slice(0, 1);
  const head3 = cid.slice(0, 3);
  const dir = `https://cc3001.dmm.co.jp/litevideo/freepv/${head1}/${head3}/${cid}`;
  return VARIANTS.map((v) => `${dir}/${cid}${v}.mp4`);
}

// 実在チェック。HEADを拒む配信元もあるので、失敗したらRangeで先頭1バイトだけ取って確かめる。
async function existing(url) {
  const ok = (res) => res.ok && /video|octet-stream/.test(res.headers.get('content-type') || '');
  try {
    const head = await fetch(url, { method: 'HEAD', redirect: 'follow' });
    if (ok(head)) return true;
    if (head.status !== 405 && head.status !== 403) return false;
  } catch {}
  try {
    const res = await fetch(url, { headers: { Range: 'bytes=0-0' }, redirect: 'follow' });
    return res.status === 206 || ok(res);
  } catch {
    return false;
  }
}

const WANT = Number(arg('--limit')) || 24; // バナー候補として保存する件数
const SCAN = Number(arg('--scan')) || 200; // 売れ筋の上位何件まで見るか

const ads = [];
let scanned = 0;
let noSample = 0;
let noMp4 = 0;

outer: for (let offset = 1; scanned < SCAN; offset += 100) {
  const hits = Math.min(100, SCAN - scanned);
  let items = [];
  try {
    const r = await call('ItemList', {
      site: 'FANZA',
      service: 'digital',
      floor: 'videoa',
      sort: 'rank',
      hits: String(hits),
      offset: String(offset),
    });
    items = r.items || [];
  } catch (e) {
    console.error(`取得失敗 offset=${offset}: ${e.message}`);
    break;
  }
  if (!items.length) break;

  for (const it of items) {
    scanned += 1;
    const cid = it.content_id;
    // APIがサンプル動画を持たないと言っている作品は最初から外す
    if (!cid || !it.sampleMovieURL) {
      noSample += 1;
      continue;
    }
    let mp4 = null;
    for (const url of mp4Candidates(cid)) {
      if (await existing(url)) {
        mp4 = url;
        break;
      }
    }
    if (!mp4) {
      noMp4 += 1;
      continue;
    }
    ads.push({
      contentId: cid,
      title: it.title || '',
      url: toLinkUrl(it.affiliateURL || it.URL),
      // 動画が読めなかったときに出す静止画
      image: it.imageURL?.large || it.imageURL?.small || it.imageURL?.list || '',
      mp4,
    });
    console.log(`ok ${ads.length}/${WANT}  ${cid}`);
    if (ads.length >= WANT) break outer;
  }
  if (items.length < hits) break;
  await sleep(1000);
}

console.log(`走査${scanned}件 → 採用${ads.length}件（サンプル動画なし${noSample} / mp4見つからず${noMp4}）`);

if (!ads.length) {
  // 0件でも既存データは残す。上書きして広告を全部消してしまわないため。
  console.error('候補が0件でした。既存の data/video-ads.json は変更しません。');
  process.exit(0);
}

await writeFile(outPath, `${JSON.stringify({ updatedAt: new Date().toISOString(), ads }, null, 2)}\n`);
console.log(`${outPath} に ${ads.length}件 保存しました`);
