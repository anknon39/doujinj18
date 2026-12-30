// 絞り込みと並べ替えの条件。URLの値（?price=p1 など）としても使う。
export const PRICES = [
  { id: 'p1', label: '〜500円', test: (p) => p <= 500 },
  { id: 'p2', label: '501〜1,000円', test: (p) => p > 500 && p <= 1000 },
  { id: 'p3', label: '1,001〜1,500円', test: (p) => p > 1000 && p <= 1500 },
  { id: 'p4', label: '1,501円〜', test: (p) => p > 1500 },
];
// 作品形式。id は lib/books.js の bookFormat() が返す値
export const KIND_TITLE = '種類';
export const KINDS = [
  { id: 'comic', label: '漫画・同人誌' },
  { id: 'game', label: 'ゲーム' },
  { id: 'cg', label: 'CG集' },
  { id: 'voice', label: '音声' },
];
export const RATINGS = [
  { id: '4.5', label: '★4.5以上' },
  { id: '4', label: '★4.0以上' },
];
export const SORTS = [
  { id: 'rank', label: '売れ筋順' },
  { id: 'new', label: '配信日が新しい順' },
  { id: 'cheap', label: '価格が安い順' },
  { id: 'high', label: '価格が高い順' },
  { id: 'rating', label: '評価が高い順' },
  { id: 'reviews', label: 'レビューが多い順' },
];

export const EMPTY = { q: '', kind: '', price: '', rating: '', sort: 'rank' };

const pick = (v, ids, d = '') => (ids.includes(v) ? v : d);

// URLの ?q=… などを条件に直す。知らない値は無視する
export function fromParams(search) {
  const p = new URLSearchParams(search);
  return {
    q: p.get('q') || '',
    kind: pick(p.get('kind'), KINDS.map((x) => x.id)),
    price: pick(p.get('price'), PRICES.map((x) => x.id)),
    rating: pick(p.get('rating'), RATINGS.map((x) => x.id)),
    sort: pick(p.get('sort'), SORTS.map((x) => x.id), 'rank'),
  };
}

// 価格が取れていない作品は、価格順ではどちら向きでも最後に置く
const byPrice = (dir) => (a, b) => (!a.price || !b.price ? (b.price ? 1 : 0) - (a.price ? 1 : 0) : dir * (a.price - b.price));
const COMPARE = {
  new: (a, b) => b.date - a.date,
  cheap: byPrice(1),
  high: byPrice(-1),
  rating: (a, b) => b.rating - a.rating || b.reviews - a.reviews,
  reviews: (a, b) => b.reviews - a.reviews,
};

export function applyFilters(books, f) {
  const words = f.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const price = PRICES.find((x) => x.id === f.price);
  const out = books.filter((b) => {
    const text = `${b.title} ${b.author} ${b.publisher}`.toLowerCase();
    return (
      words.every((w) => text.includes(w)) &&
      (!f.kind || b.kinds.includes(f.kind)) &&
      (!price || (b.price && price.test(b.price))) &&
      (!f.rating || b.rating >= Number(f.rating))
    );
  });
  return COMPARE[f.sort] ? out.sort(COMPARE[f.sort]) : out;
}
