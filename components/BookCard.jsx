import Link from 'next/link';
import Stars from './Stars';

// 商品カード。book は lib/books.js の lite() が返す形
export default function BookCard({ book, rank }) {
  return (
    <Link href={`/works/${book.isbn}/`} className="card">
      <div className="cover">
        {rank && <span className={`rank${rank <= 3 ? ` rank-${rank}` : ''}`}>{rank}</span>}
        {book.image ? <img src={book.image} alt={book.title} width="300" height="450" loading="lazy" /> : <div className="noimg">NO IMAGE</div>}
      </div>
      <div className="card-body">
        {(book.isNew || book.label) && (
          <p className="card-labels">
            {book.isNew && <span className="label-new">新着</span>}
            {book.label && <span>{book.label}</span>}
          </p>
        )}
        <h3 className="card-title">{book.title}</h3>
        <p className="card-author">{book.author}</p>
        <div className="card-foot">
          {book.reviews > 0 && <Stars value={book.rating} count={book.reviews} />}
          <p className="card-price">{book.price ? `¥${book.price.toLocaleString()}` : <span className="noprice">価格はFANZAで確認</span>}</p>
        </div>
      </div>
    </Link>
  );
}
