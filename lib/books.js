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

// 取得したすべての作品
// 作品の内容と関係ないタグ。一覧にも作品ページにも出さない。
// 販売形式・配信形態・イベント名は、内容で探す手がかりにならないため。
const DROP_TAGS = new Set(['デモ・体験版あり', '専売', '独占配信']);
// コミケ109（2026冬）のようなイベント名は年ごとに増えるので、名前の並びで判定する
const EVENT_TAG = /^(コミケ|コミティア|例大祭|サンクリ|エアコミケ)/;
const dropTag = (t) => DROP_TAGS.has(t) || EVENT_TAG.test(t);
const stripTags = (b) => ({ ...b, tags: (b.tags || []).filter((t) => !dropTag(t)) });

export const allBooks = data.books
  .filter((b) => (b.genres || []).some((g) => configuredIds.has(g)))
  .map(stripTags);

export function getGenre(id) {
  return genres.find((g) => g.id === id);
}

export function booksByGenre(genreId) {
  return allBooks
    .filter((b) => b.genres.includes(genreId))
    .sort((a, b) => (a.rank?.[genreId] ?? 999) - (b.rank?.[genreId] ?? 999));
}

export function getBook(id) {
  return allBooks.find((b) => b.isbn === id);
}

// 検索窓（ブラウザ側）に渡す軽量版
export function lite(list) {
  return list.map(({ isbn, title, author, publisher, price, image }) => ({ isbn, title, author, publisher, price, image }));
}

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
export function relatedBooks(book, limit = 30) {
  const tags = new Set(book.tags || []);
  if (!tags.size) return [];
  return allBooks
    .filter((b) => b.isbn !== book.isbn)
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
