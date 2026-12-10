import Link from 'next/link';

export default function BookCard({ book, rank }) {
  return (
    <Link href={`/works/${book.isbn}/`} className="card">
      <div className="cover">
        {rank && <span className="rank">{rank}</span>}
        {book.image ? <img src={book.image} alt={book.title} width="300" height="450" loading="lazy" /> : <div className="noimg">NO IMAGE</div>}
      </div>
      <div className="card-body">
        <h3 className="card-title">{book.title}</h3>
        <p className="card-author">{book.author}</p>
        <p className="card-price">{book.price ? `¥${book.price.toLocaleString()}` : ' '}</p>
      </div>
    </Link>
  );
}
