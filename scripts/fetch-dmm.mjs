// DMM Webサービス API（商品情報API v3 / ItemList）から同人作品の売れ筋を取得して JSON に保存する。
// サイトA（全年齢・DMM.com）とサイトB（成人向け・FANZA）の両方で使う共通スクリプト。
//
//   node scripts/fetch-dmm.mjs --config config/site.mjs --out data/books.json
//   node scripts/fetch-dmm.mjs --config adult-site/config/site.mjs --out adult-site/data/books.json
//   node scripts/fetch-dmm.mjs --floors --site FANZA   … 使えるサービス／フロアの一覧を表示
//
// 必要な環境変数：
//   DMM_API_ID        … APIキー
//   DMM_AFFILIATE_ID  … API呼び出し用（末尾 -990〜-999）。検索専用で、広告リンクには使えない
//   DMM_LINK_ID       … 広告リンク用（登録サイトごとのID。末尾 -001 など）。
//                       省略時は config の linkAffiliateId、それも無ければAPI用IDを使う
import { writeFile, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const BASE = process.env.DMM_API_BASE || 'https://api.dmm.com/affiliate/v3';
const args = process.argv.slice(2);
const arg = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};

// .env を簡易読み込み（ローカル実行用）
try {
  const env = await readFile(new URL('../.env', import.meta.url), 'utf8');
  for (const line of env.split('\n')) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
} catch {}

const { DMM_API_ID, DMM_AFFILIATE_ID, DMM_LINK_ID } = process.env;
if (!DMM_API_ID || !DMM_AFFILIATE_ID) {
  console.error('DMM_API_ID と DMM_AFFILIATE_ID を設定してください（.env.example 参照）');
  process.exit(1);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function call(path, params) {
  const qs = new URLSearchParams({ api_id: DMM_API_ID, affiliate_id: DMM_AFFILIATE_ID, output: 'json', ...params });
  const res = await fetch(`${BASE}/${path}?${qs}`);
  // URL には ID が含まれるので、エラー表示に URL は出さない。
  // ただし本文にはAPI側の理由が入っているので、IDを伏せたうえで出す。
  if (!res.ok) {
    let why = '';
    try {
      const body = await res.text();
      why = body
        .replace(new RegExp(DMM_API_ID, 'g'), '***')
        .replace(new RegExp(DMM_AFFILIATE_ID, 'g'), '***')
        .slice(0, 400);
    } catch {}
    throw new Error(`HTTP ${res.status}${why ? ` — ${why}` : ''}`);
  }
  const json = await res.json();
  // FloorList の応答には status が無い。status がある場合だけ中身を見る
  if (json.result?.status !== undefined && String(json.result.status) !== '200') {
    throw new Error(`API status ${json.result.status}: ${json.result.message || ''}`);
  }
  if (!json.result) throw new Error('応答に result がありません');
  return json.result;
}

// --floors：フロア一覧を表示して終了（config の service / floor を決めるとき用）
if (args.includes('--floors')) {
  const want = arg('--site');
  const r = await call('FloorList', {});
  for (const site of r.site || []) {
    if (want && site.name !== want && site.code !== want) continue;
    console.log(`== ${site.name}`);
    for (const s of site.service || []) {
      for (const f of s.floor || [])
        console.log(`service=${s.code}  floor=${f.code}  floor_id=${f.id}  (${s.name} / ${f.name})`);
    }
  }
  process.exit(0);
}

// --genre-search <floor_id>：そのフロアで使えるジャンル（article_id）の一覧を表示して終了
if (args.includes('--genre-search')) {
  const floorId = arg('--genre-search');
  const want = (arg('--find') || '').toLowerCase();
  // 1回500件までしか返らないので、全部出るまでoffsetを進める
  let offset = 1;
  let total = null;
  let shown = 0;
  while (true) {
    const r = await call('GenreSearch', { floor_id: floorId, hits: '500', offset: String(offset) });
    const list = r.genre || [];
    if (total === null) total = Number(r.total_count ?? list.length);
    for (const g of list) {
      if (want && !String(g.name).toLowerCase().includes(want)) continue;
      console.log(`genre_id=${g.genre_id}  ${g.name}`);
      shown++;
    }
    offset += list.length;
    if (!list.length || offset > total) break;
  }
  console.log(`--- ジャンル総数 ${total}件 / 表示 ${shown}件`);
  process.exit(0);
}

// --formats <floor>：そのフロア（＋--article）の作品形式の内訳を出す
if (args.includes('--formats')) {
  const floor = arg('--formats');
  const r = await call('ItemList', {
    site: 'FANZA', service: 'doujin', floor, sort: 'rank', hits: '100',
    ...(arg('--article') ? { article: 'genre', article_id: arg('--article') } : {}),
  });
  const c = {};
  for (const it of r.items || []) {
    const m = /\/digital\/([^/]+)\//.exec(it.imageURL?.large || it.imageURL?.list || '');
    const k = m ? m[1] : '(不明)';
    (c[k] = c[k] || []).push(it.title);
  }
  console.log(`総数 ${r.total_count} / 取得 ${(r.items || []).length}`);
  for (const [k, v] of Object.entries(c).sort((a, b) => b[1].length - a[1].length)) {
    console.log(`  ${k.padEnd(14)}${String(v.length).padStart(4)}件  例: ${v[0].slice(0, 40)}`);
  }
  process.exit(0);
}

// --dump-item <floor>：APIが返す生データを1件そのまま出す（使えるフィールドの確認用）
if (args.includes('--dump-item')) {
  const floor = arg('--dump-item');
  const r = await call('ItemList', {
    site: 'FANZA', service: 'doujin', floor, sort: 'rank', hits: '3',
    ...(arg('--article') ? { article: 'genre', article_id: arg('--article') } : {}),
  });
  for (const it of (r.items || []).slice(0, 2)) {
    console.log(JSON.stringify(it, null, 1));
    console.log('-----');
  }
  process.exit(0);
}

const configPath = resolve(arg('--config') || 'config/site.mjs');
const outPath = resolve(arg('--out') || 'data/books.json');
const { dmm } = await import(pathToFileURL(configPath).href);

// APIが返すリンクには検索用IDが入っているので、広告リンク用IDに差し替える。
// 検索用IDのままだと「この広告リンクは無効になっており、現在使用できません」になる。
const LINK_ID = DMM_LINK_ID || dmm.linkAffiliateId || '';
function toLinkUrl(url) {
  if (!url || !LINK_ID) return url;
  return url.replace(/([?&]af_id=)[^&]*/, `$1${encodeURIComponent(LINK_ID)}`);
}

if (!dmm?.genres?.length) {
  console.error(`${configPath} に dmm 設定（site と genres）がありません`);
  process.exit(1);
}

const pick = (list) => (Array.isArray(list) ? list.map((x) => x.name).filter(Boolean).join('/') : '');
const books = new Map();

for (const g of dmm.genres) {
  // APIは1回に最大100件しか返さない。それ以上ほしいときは offset でページを送る。
  const target = dmm.hitsPerGenre || 60;
  try {
    let got = 0;
    for (let offset = 1; got < target; offset += 100) {
      const hits = Math.min(100, target - got);
      const r = await call('ItemList', {
      site: dmm.site,
      service: g.service,
      floor: g.floor,
      sort: 'rank', // 売れ筋順
      hits: String(hits),
      offset: String(offset),
      ...(g.keyword ? { keyword: g.keyword } : {}),
      // ジャンル(article_id)で絞り込む場合。音声作品だけを集めるときなどに使う
      ...(g.articleId ? { article: g.article || 'genre', article_id: String(g.articleId) } : {}),
    });
      const items = r.items || [];
      if (offset === 1) console.log(`[${g.id}] FANZA側の総数 ${r.total_count ?? '不明'}件`);
      if (!items.length) break;
      items.forEach((it, i) => {
      const id = it.content_id;
      if (!id) return;
      const existing = books.get(id);
      if (existing) {
        if (!existing.genres.includes(g.id)) existing.genres.push(g.id);
        existing.rank[g.id] = offset + i;
        return;
      }
      const price = Number(String(it.prices?.price ?? '').replace(/[^\d]/g, '')) || null;
      books.set(id, {
        isbn: id, // ページのURLに使うID（DMMでは content_id）
        title: it.title,
        // 同人はサークル名が maker に入る。無ければ author（同人誌の作者）を使う
        author: pick(it.iteminfo?.maker) || pick(it.iteminfo?.author),
        publisher: pick(it.iteminfo?.manufacture) || pick(it.iteminfo?.label) || '',
        price,
        salesDate: (it.date || '').slice(0, 10).replace(/^(\d{4})-(\d{2})-(\d{2})$/, (_, y, m, d) => `${y}年${+m}月${+d}日`),
        caption: '',
        image: it.imageURL?.large || it.imageURL?.list || '',
        // 作品形式。画像の置き場所がそのまま形式になっている
        // （voice=音声 / comic=同人誌 / cg=CG集 / game=ゲーム）
        format: (/\/digital\/([^/]+)\//.exec(it.imageURL?.large || it.imageURL?.list || '') || [])[1] || '',
        storeUrl: toLinkUrl(it.affiliateURL || it.URL),
        store: dmm.storeName,
        reviewAverage: Number(it.review?.average) || 0,
        reviewCount: Number(it.review?.count) || 0,
        // 作品についているジャンルタグを #ハッシュタグ として保存
        tags: Array.isArray(it.iteminfo?.genre) ? it.iteminfo.genre.map((x) => x.name).filter(Boolean) : [],
        series: (it.iteminfo?.series || []).map((x) => ({ id: String(x.id), name: x.name })).find((x) => x.name) || null,
        genres: [g.id],
        rank: { [g.id]: offset + i },
      });
      });
      got += items.length;
      if (items.length < hits) break;
      await sleep(900);
    }
    console.log(`${g.label}: ${got}件`);
  } catch (e) {
    console.error(`${g.label} 失敗: ${e.message}`);
  }
  await sleep(1000);
}

// 一度載せた作品は、ランキングから外れても消さずに残す。
// 消すとページが404になり、検索から流入していた実績ごと失う。
// 残したものは archived を立て、一覧やランキングには出さない。
let previous = [];
try {
  previous = JSON.parse(await readFile(outPath, 'utf8')).books || [];
} catch {
  previous = [];
}

// data/revive.txt に content_id を並べると、その作品を取り直して復活させる
try {
  const ids = (await readFile(new URL('../data/revive.txt', import.meta.url), 'utf8'))
    .split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
  const have = new Set([...books.keys(), ...previous.map((b) => b.isbn)]);
  for (const cid of ids.filter((id) => !have.has(id))) {
    try {
      const r = await call('ItemList', { site: dmm.site, service: dmm.genres[0].service, floor: dmm.genres[0].floor, cid, hits: '1' });
      const it = (r.items || [])[0];
      if (!it) { console.log(`復活できず（FANZAに無い）: ${cid}`); continue; }
      previous.push({
        isbn: it.content_id,
        title: it.title,
        author: pick(it.iteminfo?.author),
        publisher: pick(it.iteminfo?.manufacture) || pick(it.iteminfo?.label) || '',
        price: Number(String(it.prices?.price ?? '').replace(/[^\d]/g, '')) || null,
        salesDate: (it.date || '').slice(0, 10).replace(/^(\d{4})-(\d{2})-(\d{2})$/, (_, y, m, d) => `${y}年${+m}月${+d}日`),
        caption: '',
        image: it.imageURL?.large || it.imageURL?.list || '',
        storeUrl: toLinkUrl(it.affiliateURL || it.URL),
        store: dmm.storeName,
        reviewAverage: Number(it.review?.average) || 0,
        reviewCount: Number(it.review?.count) || 0,
        tags: Array.isArray(it.iteminfo?.genre) ? it.iteminfo.genre.map((x) => x.name).filter(Boolean) : [],
        series: (it.iteminfo?.series || []).map((x) => ({ id: String(x.id), name: x.name })).find((x) => x.name) || null,
        genres: [],
        rank: {},
      });
      console.log(`復活: ${cid} ${it.title}`);
    } catch (e) {
      console.error(`復活に失敗 ${cid}: ${e.message}`);
    }
    await sleep(1000);
  }
} catch {}

if (books.size === 0) {
  console.error('1件も取得できなかったので保存しません');
  process.exit(1);
}

// ---- シリーズの他の巻を取りに行く ----
// 売れ筋の上位に入るのは1巻だけ、ということが多い。シリーズ別ランキングを
// 作るには、ランキングに入っていない巻も必要になる。
// article=series でシリーズIDを指定すると、その巻をまとめて取れる。
//
// 毎回すべてのシリーズを引くとAPIの呼び出しが多くなりすぎるので、
// 1回の実行で引く数に上限を設け、一度調べたシリーズは期限が切れるまで
// 再利用する。取ってきた巻は sibling を立て、一覧とランキングには出さず
// ページとシリーズ別ランキングにだけ使う。
const SERIES_LOOKUPS_PER_RUN = 120;
const SERIES_CACHE_DAYS = 14;
const seriesCachePath = new URL('../data/series.json', import.meta.url);

let seriesCache = {};
try {
  seriesCache = JSON.parse(await readFile(seriesCachePath, 'utf8'));
} catch {
  seriesCache = {};
}

const seriesOf = new Map(); // seriesId -> そのシリーズに属する取得済み作品のジャンル
for (const b of books.values()) {
  if (b.series?.id) seriesOf.set(b.series.id, b.genres?.[0] || dmm.genres[0].id);
}

const staleBefore = Date.now() - SERIES_CACHE_DAYS * 86400000;
const toLookUp = [...seriesOf.keys()].filter((id) => {
  const c = seriesCache[id];
  return !c || !c.fetchedAt || Date.parse(c.fetchedAt) < staleBefore;
});

const siblings = new Map();
let looked = 0;
for (const id of toLookUp.slice(0, SERIES_LOOKUPS_PER_RUN)) {
  const g = dmm.genres.find((x) => x.id === seriesOf.get(id)) || dmm.genres[0];
  try {
    const r = await call('ItemList', {
      site: dmm.site, service: g.service, floor: g.floor,
      article: 'series', article_id: id, hits: '100',
    });
    seriesCache[id] = { fetchedAt: new Date().toISOString(), count: r.total_count ?? (r.items || []).length };
    for (const it of r.items || []) {
      const cid = it.content_id;
      if (!cid || books.has(cid) || siblings.has(cid)) continue;
      siblings.set(cid, {
        isbn: cid,
        title: it.title,
        author: pick(it.iteminfo?.author),
        publisher: pick(it.iteminfo?.manufacture) || pick(it.iteminfo?.label) || '',
        price: Number(String(it.prices?.price ?? '').replace(/[^\d]/g, '')) || null,
        salesDate: (it.date || '').slice(0, 10).replace(/^(\d{4})-(\d{2})-(\d{2})$/, (_, y, m, d) => `${y}年${+m}月${+d}日`),
        caption: '',
        image: it.imageURL?.large || it.imageURL?.list || '',
        storeUrl: toLinkUrl(it.affiliateURL || it.URL),
        store: dmm.storeName,
        reviewAverage: Number(it.review?.average) || 0,
        reviewCount: Number(it.review?.count) || 0,
        tags: Array.isArray(it.iteminfo?.genre) ? it.iteminfo.genre.map((x) => x.name).filter(Boolean) : [],
        series: (it.iteminfo?.series || []).map((x) => ({ id: String(x.id), name: x.name })).find((x) => x.name) || null,
        genres: [g.id],
        rank: {},
        sibling: true,
      });
    }
    looked++;
  } catch (e) {
    console.error(`シリーズ ${id} の取得に失敗: ${e.message}`);
  }
  await sleep(900);
}
console.log(`シリーズ照会: ${looked}件（未照会の残り ${Math.max(0, toLookUp.length - looked)}件）/ 他の巻 ${siblings.size}冊`);
await writeFile(seriesCachePath, JSON.stringify(seriesCache, null, 1));

// 残す作品もリンクのIDを貼り直す。広告用IDを後から設定したとき、
// 引き継いだ作品だけ古いIDのままになり、リンクが無効になるため。
const carried = previous
  .filter((b) => !books.has(b.isbn) && !siblings.has(b.isbn))
  .map((b) => ({
    ...(b.sibling ? b : { ...b, archived: true, rank: {} }),
    storeUrl: toLinkUrl(b.storeUrl),
  }));

const out = {
  updatedAt: new Date().toISOString(),
  sample: false,
  source: 'dmm',
  books: [...books.values(), ...siblings.values(), ...carried],
};
await writeFile(outPath, JSON.stringify(out, null, 1));
console.log(`保存: ${books.size}点 → ${outPath}`);
