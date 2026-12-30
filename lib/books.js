import data from '../data/books.json';
import { genres, visibleGenres } from '../config/site.mjs';

export const updatedAt = data.updatedAt;
export const isSample = data.sample;

// サイトを公開（ビルド）した日時。ビルドのたびに新しくなるので、
// 記事を書いたりデータを更新したりすれば自動で進む。
export const builtAt = new Date().toISOString();

// 設定に残っているジャンルのidだけを使う。
// ジャンルを外したとき、次のデータ更新を待たずに一覧から消えるようにする。
const configuredIds = new Set(genres.map((g) => g.id));

// 作品の内容と関係ないタグ。一覧にも作品ページにも出さない。
// 販売形式・配信形態・イベント名は、内容で探す手がかりにならないため。
// 「注目サークル」「新規サークル」はサークル別ランキング側で扱う
const DROP_TAGS = new Set(['デモ・体験版あり', '専売', '独占配信', '注目サークル', '新規サークル', '男性向け', '成人向け', '独占販売', '先行販売']);
// コミケ109（2026冬）のようなイベント名は年ごとに増えるので、名前の並びで判定する
const EVENT_TAG = /^(コミケ|コミティア|例大祭|サンクリ|エアコミケ)/;
const dropTag = (t) => DROP_TAGS.has(t) || EVENT_TAG.test(t);
const stripTags = (b) => ({ ...b, tags: (b.tags || []).filter((t) => !dropTag(t)) });

// 「先行販売」はタグから落とすが、専用ページで使うので落とす前に拾っておく
const PRE_RELEASE_TAG = '先行販売';
const preReleaseIsbn = new Set(
  data.books.filter((b) => (b.tags || []).includes(PRE_RELEASE_TAG)).map((b) => b.isbn)
);

// サークルの状態を表すタグは落とす前に拾っておく（サークル別ランキングで使う）
const circleFlags = new Map();
for (const b of data.books) {
  const name = (b.author || '').trim();
  if (!name) continue;
  const f = circleFlags.get(name) || { notable: false, fresh: false };
  for (const t of b.tags || []) {
    if (t === '注目サークル') f.notable = true;
    if (t === '新規サークル') f.fresh = true;
  }
  circleFlags.set(name, f);
}

// 取得したすべての作品。ランキング圏外に落ちたものも含む。
const rawBooks = data.books
  .filter((b) => (b.genres || []).some((g) => configuredIds.has(g)))
  .map(stripTags);

// 一度載せた作品のページは、ランキングから外れても残す。消すと検索から
// 流入していたページが404になり、積み上げた評価を自分で捨てることになる。
// 一覧やランキングには出さず、ページだけを維持する。
export const archivedBooks = rawBooks.filter((b) => b.archived);
// sibling は、ランキングに入っていないがシリーズの他の巻として取ってきた作品。
// 一覧とランキングには出さず、作品ページとシリーズ別ランキングにだけ使う。
export const allBooks = rawBooks.filter((b) => !b.archived && !b.sibling);
export const pageBooks = rawBooks;

export function getGenre(id) {
  return genres.find((g) => g.id === id);
}

export function booksByGenre(genreId) {
  return allBooks
    .filter((b) => b.genres.includes(genreId))
    .sort((a, b) => (a.rank?.[genreId] ?? 999) - (b.rank?.[genreId] ?? 999));
}

export function getBook(id) {
  return pageBooks.find((b) => b.isbn === id);
}

// 検索窓（ブラウザ側）に渡す軽量版
export function lite(list) {
  return list.map((b) => {
    const date = parseDate(b.salesDate);
    const age = (Date.parse(updatedAt) - date) / 86400000;
    return {
      isbn: b.isbn, title: b.title, author: b.author, publisher: b.publisher, price: b.price, image: b.image,
      rating: b.reviewCount > 0 ? b.reviewAverage : 0,
      reviews: b.reviewCount || 0,
      date,
      isNew: date > 0 && age >= 0 && age <= NEW_DAYS,
      kinds: [bookFormat(b)],
      label: FORMAT_LABEL[bookFormat(b)] || '',
    };
  });
}

// 作品形式。シリーズの他の巻には format が無いので、その場合は画像のURLから読む
export function bookFormat(b) {
  return b.format || (/\/digital\/([^/]+)\//.exec(b.image || '') || [])[1] || '';
}
const FORMAT_LABEL = { comic: '同人誌', game: 'ゲーム', cg: 'CG集', voice: '音声' };

// ---- ハッシュタグ ----
// タグ名からURL用の短いIDを作る（日本語をURLに入れないため）
export function tagId(name) {
  let x = 0x811c9dc5;
  for (let i = 0; i < name.length; i++) {
    x ^= name.charCodeAt(i);
    x = Math.imul(x, 0x01000193) >>> 0;
  }
  return 't' + x.toString(36);
}

// 本の総合順位（どのジャンルでも一番良い順位）
const bestRank = (b) => Math.min(...Object.values(b.rank || {}), 9999);

// すべてのタグ（付いている本が多い順）
// genreId を渡すと、そのジャンルの作品に付いたタグだけを数える
export function allTags(genreId) {
  const map = new Map();
  const list = genreId ? allBooks.filter((b) => (b.genres || []).includes(genreId)) : allBooks;
  for (const b of list) {
    for (const name of b.tags || []) {
      const t = map.get(name) || { id: tagId(name), name, count: 0 };
      t.count++;
      map.set(name, t);
    }
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'ja'));
}

export function getTag(id) {
  return allTags().find((t) => t.id === id);
}

// ジャンルごとに分けたタグ一覧。[{ genre, tags }] を返す
export function tagsByGenre() {
  return visibleGenres
    .map((g) => ({ genre: g, tags: allTags(g.id) }))
    .filter((x) => x.tags.length);
}

// そのタグが付いた本を、売れ筋順（総合順位 → レビュー数）で
export function booksByTag(name, genreId) {
  const list = genreId ? allBooks.filter((b) => (b.genres || []).includes(genreId)) : allBooks;
  return list
    .filter((b) => (b.tags || []).includes(name))
    .sort((a, b) => {
      if (genreId) return (a.rank?.[genreId] ?? 999) - (b.rank?.[genreId] ?? 999);
      return bestRank(a) - bestRank(b) || (b.reviewCount || 0) - (a.reviewCount || 0);
    });
}

// 配信日の新しい順
function parseDate(d) {
  const t = Date.parse(String(d || '').replace(/[年月]/g, '-').replace('日', ''));
  return Number.isNaN(t) ? 0 : t;
}
export function newReleases(limit = 12) {
  return [...allBooks].sort((a, b) => parseDate(b.salesDate) - parseDate(a.salesDate)).slice(0, limit);
}
// トップのバナーに出す作品。各ジャンルの1位と新着を交互に並べる。
export function bannerBooks({ perGenre = 1, newCount = 4, max = 8 } = {}) {
  const ranked = [];
  for (const g of visibleGenres) {
    booksByGenre(g.id)
      .slice(0, perGenre)
      .forEach((b, i) => ranked.push({ book: b, badge: `${g.label} 売れ筋${i + 1}位`, kind: 'rank' }));
  }
  const fresh = newReleases(newCount).map((b) => ({ book: b, badge: `新着 ${b.salesDate}`, kind: 'new' }));
  const out = [];
  const seen = new Set();
  for (let i = 0; out.length < max && (i < ranked.length || i < fresh.length); i++) {
    for (const item of [ranked[i], fresh[i]]) {
      if (item && !seen.has(item.book.isbn) && out.length < max) {
        seen.add(item.book.isbn);
        out.push({
          ...item,
          book: {
            isbn: item.book.isbn, title: item.book.title, author: item.book.author,
            price: item.book.price, image: item.book.image,
            caption: (item.book.caption || '').slice(0, 90),
          },
        });
      }
    }
  }
  return out;
}

// 同じタグが付いた作品を集める。共通タグが多い順 → 売れ筋順で候補を返す。
// （実際に出す順番はページ側でランダムに並べ替える）
// 同じシリーズの作品。タグが重ならなくても関連作品の先頭に出す。
// 続きものは、タグの一致より「同じ話の続き」であることの方が読者には重要。
export function seriesMates(book) {
  const id = book?.series?.id;
  if (!id) return [];
  return pageBooks
    .filter((b) => b.isbn !== book.isbn && b.series?.id === id)
    .sort((a, b) => bestRank(a) - bestRank(b));
}

export function relatedBooks(book, limit = 30) {
  const tags = new Set(book.tags || []);
  if (!tags.size) return [];
  // シリーズの作品は別枠で先頭に出すので、ここでは重複して出さない
  const mates = new Set(seriesMates(book).map((b) => b.isbn));
  return allBooks
    .filter((b) => b.isbn !== book.isbn && !mates.has(b.isbn))
    .map((b) => {
      const shared = (b.tags || []).filter((t) => tags.has(t)).length;
      // 同じジャンル（同人／ASMR）の作品を少し優先する
      const sameGenre = (b.genres || []).some((g) => (book.genres || []).includes(g)) ? 1 : 0;
      return { book: b, shared, sameGenre };
    })
    .filter((x) => x.shared > 0)
    .sort(
      (a, b) =>
        b.shared - a.shared ||
        b.sameGenre - a.sameGenre ||
        bestRank(a.book) - bestRank(b.book)
    )
    .slice(0, limit)
    .map((x) => x.book);
}

// サークル名からページのid（タグと同じ作り方）
export function circleId(name) {
  return 'c' + tagId(name).slice(1);
}

// サークル別ランキング。
// 並びはそのサークルが取った一番良い順位。同じなら作品数、さらにレビュー数で決める。
// このサイトは1作品だけのサークルが大半なので、個別ページは2作品以上にだけ作り、
// 1作品のサークルは一覧からその作品へ直接リンクする（中身の薄いページを作らないため）。
export function allCircles() {
  const m = new Map();
  for (const b of allBooks) {
    const name = (b.author || '').trim();
    if (!name) continue;
    if (!m.has(name)) m.set(name, []);
    m.get(name).push(b);
  }
  return [...m.entries()]
    .map(([name, books]) => {
      const sorted = [...books].sort((a, b) => bestRank(a) - bestRank(b));
      const rated = books.filter((b) => b.reviewCount > 0);
      const f = circleFlags.get(name) || {};
      return {
        id: circleId(name),
        name,
        books: sorted,
        count: books.length,
        best: bestRank(sorted[0]),
        reviews: books.reduce((s, b) => s + (b.reviewCount || 0), 0),
        rating: rated.length ? rated.reduce((s, b) => s + b.reviewAverage, 0) / rated.length : 0,
        notable: !!f.notable,
        fresh: !!f.fresh,
      };
    })
    .sort((a, b) => a.best - b.best || b.count - a.count || b.reviews - a.reviews);
}

// 個別ページを作るサークル（2作品以上）
export function pagedCircles() {
  return allCircles().filter((c) => c.count >= 2);
}

export function getCircle(id) {
  return pagedCircles().find((c) => c.id === id);
}

// ---- 新着の作品 ----
// 発売からこの日数以内を「新着」として扱う。
// 7日だと数点しか集まらずジャンル・タグで分けられないため30日にしている。
export const NEW_DAYS = 30;

// 新着の作品を売れ筋順に返す
export function newBooks(days = NEW_DAYS) {
  const now = Date.now();
  return allBooks
    .filter((b) => {
      const d = parseDate(b.salesDate);
      if (!d || isNaN(d)) return false;
      const age = (now - d) / 86400000;
      return age >= 0 && age <= days;
    })
    .sort((a, b) => bestRank(a) - bestRank(b) || (b.reviewCount || 0) - (a.reviewCount || 0));
}

// 新着をタグ別にまとめる。作品が少ないタグは順位として意味がないので minCount で切る。
export function newBooksByTag({ days = NEW_DAYS, minCount = 3 } = {}) {
  const list = newBooks(days);
  const m = new Map();
  for (const b of list) {
    for (const name of b.tags || []) {
      if (!m.has(name)) m.set(name, { id: tagId(name), name, books: [] });
      m.get(name).books.push(b);
    }
  }
  return [...m.values()]
    .filter((t) => t.books.length >= minCount)
    .sort((a, b) => b.books.length - a.books.length || bestRank(a.books[0]) - bestRank(b.books[0]));
}

// 新着をジャンル別にまとめる（ジャンルが1つだけのサイトでは使わない）
export function newBooksByGenre({ days = NEW_DAYS } = {}) {
  const list = newBooks(days);
  return visibleGenres
    .map((g) => ({ genre: g, books: list.filter((b) => (b.genres || []).includes(g.id)) }))
    .filter((x) => x.books.length > 0);
}

// 先行配信として載せる期間。FANZAは配信が他店に広がってもこのタグを
// 外さないことがあるため、発売からの経過日数で切る。
export const PRE_RELEASE_DAYS = 14;

export function preReleaseBooks(days = PRE_RELEASE_DAYS) {
  const limit = Date.now() - days * 86400000;
  return allBooks
    .filter((b) => preReleaseIsbn.has(b.isbn))
    .filter((b) => {
      const t = parseDate(b.salesDate);
      return t > 0 && t >= limit;
    })
    .sort((a, b) => bestRank(a) - bestRank(b) || (b.reviewCount || 0) - (a.reviewCount || 0));
}

// ---- シリーズ別ランキング ----
// DMMの series 情報を使う。1作しかないシリーズは、作品そのものと同じで
// 一覧にしても意味がないので、2作以上あるものだけを扱う。
// ランキングに出すのは上位50シリーズまで。
// 下位まで並べても中身が薄くなり、ページとして読む価値が落ちる。
export const SERIES_LIMIT = 50;

export function allSeries({ minWorks = 2, limit = SERIES_LIMIT } = {}) {
  const m = new Map();
  // ランキング外の巻も含める。1点だけがランキングに入っているシリーズでも、
  // シリーズとしては複数点あるため。
  for (const b of pageBooks) {
    const s = b.series;
    if (!s || !s.id || !s.name) continue;
    if (!m.has(s.id)) m.set(s.id, { name: s.name, books: [] });
    m.get(s.id).books.push(b);
  }
  return [...m.entries()]
    .filter(([, v]) => v.books.length >= minWorks)
    .map(([id, v]) => {
      const sorted = [...v.books].sort((a, b) => bestRank(a) - bestRank(b));
      const rated = v.books.filter((b) => b.reviewCount > 0);
      return {
        id,
        name: v.name,
        books: sorted,
        count: v.books.length,
        best: bestRank(sorted[0]),
        reviews: v.books.reduce((s, b) => s + (b.reviewCount || 0), 0),
        rating: rated.length ? rated.reduce((s, b) => s + b.reviewAverage, 0) / rated.length : 0,
      };
    })
    .sort((a, b) => a.best - b.best || b.count - a.count || b.reviews - a.reviews)
    .slice(0, limit);
}

export function getSeries(id) {
  return allSeries().find((s) => s.id === id);
}
