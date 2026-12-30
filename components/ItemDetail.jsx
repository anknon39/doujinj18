import Stars from './Stars';

// 作品ページの商品情報。表紙・作品情報・購入先を並べ、スマホでは購入ボタンを画面下にも出す。
// specs は [見出し, 値] の配列。値の無い行は出さない。children にはタグを入れる。
export default function ItemDetail({ book: b, label, specs, children }) {
  const store = b.store || 'FANZA同人';
  const price = b.price ? `¥${b.price.toLocaleString()}` : null;
  const rows = [...specs, ['販売ストア', store]].filter(([, v]) => v);

  return (
    <>
      <article className="detail">
        <div className="detail-cover">
          {b.image ? <img src={b.image} alt={b.title} width="300" height="450" /> : <div className="noimg big">NO IMAGE</div>}
        </div>
        <div className="detail-body">
          {label && <p className="tags"><span className="tag">{label}</span></p>}
          <h1>{b.title}</h1>
          {b.author && <p className="detail-author">{b.author}</p>}
          {b.reviewCount > 0 ? (
            <p className="detail-rating"><Stars value={b.reviewAverage} count={b.reviewCount} /></p>
          ) : (
            <p className="muted">レビューはまだありません</p>
          )}
          <table className="specs">
            <tbody>
              {rows.map(([k, v]) => (
                <tr key={k}><th scope="row">{k}</th><td>{v}</td></tr>
              ))}
            </tbody>
          </table>
          {children}
        </div>
        <aside className="buybox" aria-label="購入先">
          <p className="detail-price">{price || <span className="noprice">価格は FANZA で確認</span>}</p>
          {price && <p className="muted">取得時点の価格です。最新の価格はリンク先でご確認ください。</p>}
          <a href={b.storeUrl} target="_blank" rel="sponsored noopener" className="btn fanza">{store}で見る</a>
          <p className="pr-note">※ 上のボタンはアフィリエイトリンク（広告）です。購入手続きは FANZA で行われます。</p>
        </aside>
      </article>
      <div className="buybar">
        <span className="buybar-price">{price || '価格は FANZA で確認'}<small>広告</small></span>
        <a href={b.storeUrl} target="_blank" rel="sponsored noopener" className="btn fanza">{store}で見る</a>
      </div>
    </>
  );
}
