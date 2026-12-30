// 評価の星。塗りの幅で小数点以下も表す。
export default function Stars({ value, count }) {
  return (
    <span className="stars">
      <span className="stars-icon" aria-hidden="true">
        ★★★★★<span style={{ width: `${(value / 5) * 100}%` }}>★★★★★</span>
      </span>
      <span className="sr-only">5点中</span>
      <span className="stars-num">{value.toFixed(1)}</span>
      <span className="stars-count">（{count.toLocaleString('ja-JP')}件）</span>
    </span>
  );
}
