import Link from 'next/link';
import './tags.css';
import { tagId } from '../lib/books';

// #ハッシュタグ のリンク一覧。tags は文字列の配列、または { id, name, count } の配列
export default function TagChips({ tags, center = false, base = '/works/tag' }) {
  if (!tags?.length) return null;
  return (
    <ul className={`tagchips${center ? ' center' : ''}`}>
      {tags.map((t) => {
        const name = typeof t === 'string' ? t : t.name;
        const id = typeof t === 'string' ? tagId(t) : t.id;
        return (
          <li key={id}>
            <Link href={`${base}/${id}/`} className="tagchip">
              #{name}
              {typeof t !== 'string' && <span className="count">{t.count}</span>}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
