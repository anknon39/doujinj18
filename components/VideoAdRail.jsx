'use client';

import { useEffect, useState } from 'react';
import adData from '../data/video-ads.json';
import { isVerified } from './AgeGate';
import './video-ad.css';

// FANZA動画の広告。素材はパッケージ画像。
// - 広い画面（1440px以上）：画面の左右端に、上から下まで使うレール。1本につき3枠を縦に並べる
// - それ以外（スマホ・一般的なノートPC）：本文の末尾に1枠
//   左右に余白が無いので同じ見た目は置けない。追従バーは本文を隠してページの評価も
//   下げるため使わない。
// 共通の挙動：
// - 表示のたびにランダムで選ぶ（静的サイトなのでビルド時に決めると全員同じものになる）
// - クリックするとアフィリエイトリンクで販売ページへ飛ぶ
// - 年齢確認が済むまでは出さない

const RAIL_UNITS = 3; // レール1本あたりの枠数

function pickRandom(list, n) {
  const pool = [...list];
  const out = [];
  while (pool.length && out.length < n) {
    out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  }
  return out;
}

function useAdPicks(count) {
  const all = adData?.ads || [];
  const [picks, setPicks] = useState([]);

  useEffect(() => {
    if (!all.length) return;

    // 年齢確認が済むまでは出さない。確認パネルの裏で成人向けの画像を読み込ませない
    const show = () => setPicks(pickRandom(all, Math.min(count, all.length)));
    if (isVerified()) {
      show();
      return;
    }
    // まだのときは、確認ボタンが押された合図を待つ。
    // これが無いと、確認した直後のページでは広告が出ないままになる。
    window.addEventListener('age-verified', show);
    return () => window.removeEventListener('age-verified', show);
    // データはビルド時に固定なので初回のみ
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return picks;
}

function AdUnit({ ad }) {
  return (
    <a
      className="vad-unit"
      href={ad.url}
      target="_blank"
      rel="nofollow sponsored noopener"
      title={ad.title}
    >
      <img className="vad-media" src={ad.image} alt="" loading="lazy" decoding="async" />
      <span className="vad-title">{ad.title}</span>
    </a>
  );
}

// 左右端のレール（1440px以上の画面のみ。CSS側で出し分ける）
export default function VideoAdRail() {
  const picks = useAdPicks(RAIL_UNITS * 2);
  if (!picks.length) return null;

  const left = picks.slice(0, RAIL_UNITS);
  const right = picks.slice(RAIL_UNITS);

  return (
    <>
      <aside className="vad vad-left" aria-label="広告">
        <span className="vad-label">広告</span>
        {left.map((ad) => (
          <AdUnit key={ad.contentId} ad={ad} />
        ))}
      </aside>
      <aside className="vad vad-right" aria-label="広告">
        <span className="vad-label">広告</span>
        {right.map((ad) => (
          <AdUnit key={ad.contentId} ad={ad} />
        ))}
      </aside>
    </>
  );
}

// 本文末尾の1枠（1440px未満の画面のみ。CSS側で出し分ける）
export function VideoAdInline() {
  const picks = useAdPicks(1);
  if (!picks.length) return null;

  return (
    <aside className="vad-inline" aria-label="広告">
      <span className="vad-label">広告</span>
      <AdUnit ad={picks[0]} />
    </aside>
  );
}

// ページ上部に横並びで出す枠（タグ別ランキングなど）。
// レールと違って画面幅で消さない。広い画面ではレールと併せて出る。
export function VideoAdTop({ count = 2 }) {
  const picks = useAdPicks(count);
  if (!picks.length) return null;

  return (
    <aside className="vad-top" aria-label="広告">
      <span className="vad-label">広告</span>
      <div className="vad-top-grid">
        {picks.map((ad) => (
          <AdUnit key={ad.contentId} ad={ad} />
        ))}
      </div>
    </aside>
  );
}
