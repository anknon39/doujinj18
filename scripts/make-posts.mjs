// X（旧Twitter）用の投稿文を自動生成する。
// data/books.json から、新作・売れ筋・ハッシュタグまとめの下書きを作って data/posts.md に書き出す。
// 新作枠以外は、評価が高く配信から半年以上たった作品だけを対象にする（条件は下の MIN_* を参照）。
//
//   node scripts/make-posts.mjs                      … 既定の設定で生成
//   node scripts/make-posts.mjs --count 20           … 本数を変える
//   node scripts/make-posts.mjs --out data/posts.md  … 出力先を変える
//
// 画像について：
//   スクリーンショットは作らない。表紙画像は各ストアが配信している公式の画像URLをそのまま載せる。
//   アフィリエイト参加者に提供されている素材なので、これを使うのが正規の方法で、かつ画質も良い。
//   投稿はサイトのページURLを貼れば、X 側がそのページの OGP 画像（＝公式の表紙）をカードとして表示する。
//   自分で画像を添付する必要はない。

import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fallback;
};

const configPath = resolve(arg('--config', 'config/site.mjs'));
const dataPath = resolve(arg('--data', 'data/books.json'));
const outPath = resolve(arg('--out', 'data/posts.md'));
const count = Number(arg('--count', '12'));

const { site, genres, paths } = await import(pathToFileURL(configPath).href);
const data = JSON.parse(await readFile(dataPath, 'utf8'));
const POST_DROP_TAGS = new Set(['デモ・体験版あり', '専売', '独占配信', '注目サークル', '新規サークル', '男性向け', '成人向け', '独占販売', '先行販売']);
const EVENT_TAG = /^(コミケ|コミティア|例大祭|サンクリ|エアコミケ)/;
const books = (data.books || []).map((b) => ({
  ...b,
  // サイト側で落としているタグは投稿にも出さない（lib/books.js と同じ内容にすること）
  tags: (b.tags || []).filter((t) => !POST_DROP_TAGS.has(t) && !EVENT_TAG.test(t)),
}));


// ---- X に出す作品の条件 ----
// 評価が高く、配信から半年以上たっているものだけを投稿する。
// 出たばかりの作品や、評価が定まっていない作品は出さない。
const MIN_DAYS = 180;          // 配信から半年
const MIN_REVIEWS = 5;         // これ未満はレビューが少なすぎて評価を信用しない
const MIN_RATING = 4.0;        // 補正後の評価の下限
const MIN_RAW_RATING = 4.0;    // 素の評価の下限。補正だけだと低評価の作品が平均に引き上げられて通ってしまう

const parseDate = (s) => {
  const m = /(\d{4})年(\d{1,2})月(\d{1,2})日/.exec(s || '');
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
};
const daysSinceRelease = (b) => {
  const d = parseDate(b.salesDate);
  return d ? (Date.now() - d.getTime()) / 86400000 : -1;
};

// レビュー数が少ない作品が★5で上位に来ないよう、全体平均に寄せて補正する。
const C = 10;
const totalReviews = books.reduce((s, b) => s + (b.reviewCount || 0), 0);
const siteMean = totalReviews
  ? books.reduce((s, b) => s + (b.reviewAverage || 0) * (b.reviewCount || 0), 0) / totalReviews
  : 0;
const rating = (b) =>
  (C * siteMean + (b.reviewAverage || 0) * (b.reviewCount || 0)) / (C + (b.reviewCount || 0));

const postable = (b) =>
  !b.archived &&
  (b.reviewCount || 0) >= MIN_REVIEWS &&
  (b.reviewAverage || 0) >= MIN_RAW_RATING &&
  rating(b) >= MIN_RATING &&
  daysSinceRelease(b) >= MIN_DAYS;

const pool = books.filter(postable);

// ---- X の文字数（全角は2文字、URLは一律23文字として数える。上限280） ----
const LIMIT = 280;
const URL_COST = 23;
const weight = (text) =>
  [...text].reduce((n, ch) => {
    const c = ch.codePointAt(0);
    const wide =
      (c >= 0x1100 && c <= 0x11ff) || (c >= 0x2e80 && c <= 0xa4cf) ||
      (c >= 0xac00 && c <= 0xd7a3) || (c >= 0xf900 && c <= 0xfaff) ||
      (c >= 0xfe30 && c <= 0xfe4f) || (c >= 0xff00 && c <= 0xff60) ||
      (c >= 0xffe0 && c <= 0xffe6) || c > 0x1f000;
    return n + (wide ? 2 : 1);
  }, 0);
// 本文（URLを除く）＋URL1本ぶん
const postLength = (body, hasUrl) => weight(body) + (hasUrl ? URL_COST + 1 : 0);

// ---- ハッシュタグ ----
// X のハッシュタグに使えない記号を落とす。使えなくなったものは捨てる。
const toHashtag = (name) => {
  const s = String(name).replace(/[\s・/／,、。．.:：;；!！?？#＃&＆()（）\[\]「」『』【】"'’”\-–—+＋*＊%％@＠~〜|｜\\]/g, '');
  return s && !/^\d+$/.test(s) ? '#' + s : '';
};
const hashtags = (tags, max = 3) => [...new Set((tags || []).map(toHashtag).filter(Boolean))].slice(0, max).join(' ');

// lib/books.js の tagId と同じ計算（URL用の短いID）
const tagId = (name) => {
  let x = 0x811c9dc5;
  for (let i = 0; i < name.length; i++) {
    x ^= name.charCodeAt(i);
    x = Math.imul(x, 0x01000193) >>> 0;
  }
  return 't' + x.toString(36);
};

const base = site.url.replace(/\/$/, '');
const bookUrl = (b) => `${base}${paths.book}${b.isbn}/`;
const tagUrl = (name) => `${base}${paths.tag}${tagId(name)}/`;
const yen = (n) => (n ? `${Number(n).toLocaleString('ja-JP')}円` : '');
const bestRank = (b) => Math.min(...Object.values(b.rank || {}), 9999);

// 本文が長すぎるときはタイトルを削る
function fit(lines, url) {
  let body = lines.filter(Boolean).join('\n');
  if (postLength(body, true) <= LIMIT) return body;
  const over = postLength(body, true) - LIMIT;
  const first = lines.find((l) => l && l.includes('】')) || lines[0];
  const trimmed = [...first].slice(0, Math.max(10, [...first].length - Math.ceil(over / 2) - 1)).join('') + '…';
  return lines.map((l) => (l === first ? trimmed : l)).filter(Boolean).join('\n');
}

const posts = [];

// ---- 1. æ°ä½ï¼å£²ä¸ä¸ä½10ä½ããã©ã³ãã ï¼ ----
// ãã®æ ã ãã¯è©ä¾¡ã¨æ¥æ°ã®æ¡ä»¶ãéããªããå£²ãã¦ããä»ã®ä½åãåºãããã®æ ã
const NEW_PICKS = 2;
const topSellers = [...books]
  .filter((b) => !b.archived)
  .sort((a, b) => bestRank(a) - bestRank(b))
  .slice(0, 10);
const shuffled = topSellers
  .map((b) => ({ b, k: Math.random() }))
  .sort((x, y) => x.k - y.k)
  .map((x) => x.b);
// 順位はジャンルごとに付いているので、どのジャンルの順位かを添える。
// 添えないと、ジャンルが複数あるサイトで「1位」ばかり並んで意味が通らない。
const rankLabel = (b) => {
  const entries = Object.entries(b.rank || {});
  if (!entries.length) return '';
  const [id, n] = entries.sort((x, y) => x[1] - y[1])[0];
  const label = genres.length > 1 ? (genres.find((g) => g.id === id)?.label ?? '') : '';
  return `${label ? `${label} ` : ''}${n}位`;
};

for (const b of shuffled.slice(0, NEW_PICKS)) {
  const fresh = daysSinceRelease(b) >= 0 && daysSinceRelease(b) <= 90;
  const review = b.reviewCount ? `★${b.reviewAverage}（${b.reviewCount}件）` : '';
  const body = fit(
    [
      `【${fresh ? '新作' : '売れ筋'} ${rankLabel(b)}】${b.title}`,
      b.author ? `${b.author}` : '',
      [b.salesDate && `${b.salesDate} ${site.releaseWord || '発売'}`, yen(b.price), review]
        .filter(Boolean)
        .join('　'),
      hashtags(b.tags),
    ],
    true
  );
  posts.push({ kind: '新作', body, url: bookUrl(b), image: b.image, store: b.storeUrl });
}

// ---- 2. ã¸ã£ã³ã«å¥ã®å£²ãç­ ----
for (const g of genres) {
  const list = pool
    .filter((b) => (b.genres || []).includes(g.id))
    .sort((a, b) => (a.rank?.[g.id] ?? 999) - (b.rank?.[g.id] ?? 999))
    .slice(0, 3);
  for (const b of list) {
    const review = b.reviewCount ? `★${b.reviewAverage}（${b.reviewCount}件）` : '';
    const body = fit(
      [
        `【${g.label} 売れ筋${b.rank[g.id]}位】`,
        `${b.title}${b.author ? ` ／ ${b.author}` : ''}`,
        [yen(b.price), review].filter(Boolean).join('　'),
        hashtags(b.tags),
      ],
      true
    );
    posts.push({ kind: `${g.label} ランキング`, body, url: bookUrl(b), image: b.image, store: b.storeUrl });
  }
}

// ---- 3. ハッシュタグまとめ ----
const tagCounts = new Map();
for (const b of pool) for (const t of b.tags || []) tagCounts.set(t, (tagCounts.get(t) || 0) + 1);
const topTags = [...tagCounts.entries()].filter(([, n]) => n >= 3).sort((a, b) => b[1] - a[1]).slice(0, 4);
for (const [name, n] of topTags) {
  const top3 = pool
    .filter((b) => (b.tags || []).includes(name))
    .sort((a, b) => bestRank(a) - bestRank(b))
    .slice(0, 3);
  const body = fit(
    [
      `${toHashtag(name) || name} の人気作まとめ（${n}作品）`,
      ...top3.map((b, i) => `${i + 1}. ${b.title}`),
    ],
    true
  );
  posts.push({ kind: 'タグまとめ', body, url: tagUrl(name), image: top3[0]?.image, store: '' });
}

// ---- 書き出し ----
const today = new Date().toLocaleDateString('ja-JP', { timeZone: 'Asia/Tokyo' });
const picked = posts.slice(0, count);

const head = [
  `# 投稿ドラフト（${today} 時点 / ${picked.length}本）`,
  '',
  `対象: レビュー${MIN_REVIEWS}件以上・評価${MIN_RAW_RATING}以上（補正後${MIN_RATING}以上）・配信から${MIN_DAYS}日以上（${pool.length}件 / 全${books.length}件）`,
  `新作枠は上の条件を通さず、売上上位10位からランダムに${NEW_PICKS}本`,
  '',
  '`scripts/make-posts.mjs` が自動生成しています。手を入れてから投稿してください。',
  'そのまま投稿すると自動生成の文章が並ぶだけになるので、一言でも自分の感想を足すと伸びます。',
  '',
  '**画像について**：スクリーンショットは不要です。下のURLを貼れば X がページのカードを表示し、',
  'そこに公式の表紙画像が出ます。アフィリエイトプログラムが配信している画像なので、これが正規の使い方です。',
  '',
  ...(site.adult
    ? [
        '**成人向けの投稿について**：X の設定で「アカウントに含まれる可能性のあるコンテンツ」を',
        'センシティブに設定しておいてください。未設定のまま投稿すると凍結の対象になります。',
        '',
      ]
    : []),
  '---',
  '',
].join('\n');

const body = picked
  .map((p, i) => {
    const n = postLength(p.body, true);
    return [
      `## ${i + 1}. ${p.kind}　（${n} / ${LIMIT} 文字）`,
      '',
      '```',
      `${p.body}\n${p.url}`,
      '```',
      '',
      p.image ? `- 公式の表紙画像：${p.image}` : '',
      p.store ? `- ストアへの直リンク（サイトを経由させない場合）：${p.store}` : '',
      '',
    ]
      .filter(Boolean)
      .join('\n') + '\n';
  })
  .join('\n');

await writeFile(outPath, head + body + '\n');
console.log(`投稿ドラフト ${picked.length}本 → ${outPath}`);
