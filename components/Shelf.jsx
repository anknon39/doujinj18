import Link from 'next/link';
import BookCard from './BookCard';

export function ShelfHead({ title, href, more = 'すべて見る' }) {
  return (
    <div className="shelf-head">
      <h2>{title}</h2>
      <Link href={href}>{more}</Link>
    </div>
  );
}

// 横に流して見る商品の棚
export default function Shelf({ id, title, note, href, books }) {
  if (!books.length) return null;
  return (
    <section id={id}>
      <ShelfHead title={title} href={href} />
      {note && <p className="muted">{note}</p>}
      <div className="shelf" tabIndex={0} role="group" aria-label={title}>
        {books.map((b) => <BookCard key={b.isbn} book={b} />)}
      </div>
    </section>
  );
}
