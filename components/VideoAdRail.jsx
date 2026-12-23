'use client';

import { useEffect, useState } from 'react';
import adData from '../data/video-ads.json';
import { isVerified } from './AgeGate';
import './video-ad.css';

// FANZA動画の広告。素材はパッケージ画像。
// - 広い画面（1440px以上）：画面の左右端にレールで2枠（VideoAdRail）
// - それ以外（スマホ・一般的なノートPC）：本文の末尾に1枠（VideoAdInline）
//   左右に余白が無いので、同じ見た目は置けない。追従バーは本文を隠してページの
//   評価も下げるため使わない。
// 共通の挙動：
// - 表示のたびにランダムで選ぶ（静的サイトなのでビルド時に決めると全員同じものになる）
// - クリックするとアフィリエイトリンクで販売ページへ飛ぶ
// - 年齢確認が済むまでは出さない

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
    if (!isVerified()) return;
    setPicks(pickRandom(all, Math.min(count, all.length)));
    // データはビルド時に固定なので初回のみ
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return picks;
}

function AdUnit({ ad, className }) {
  return (
    <aside className={className} aria-label="広告">
      <span className="vad-label">広告</span>
      <a
        className="vad-link"
        href={ad.url}
        target="_blank"
        rel="nofollow sponsored noopener"
        title={ad.title}
      >
        <img className="vad-media" src={ad.image} alt="" loading="lazy" decoding="async" />
      </a>
      <span className="vad-title">{ad.title}</span>
    </aside>
  );
}

// 左右端のレール（1440px以上の画面のみ。CSS側で出し分ける）
export default function VideoAdRail() {
  const picks = useAdPicks(2);
  if (!picks.length) return null;

  return (
    <>
      {picks[0] ? <AdUnit ad={picks[0]} className="vad vad-left" /> : null}
      {picks[1] ? <AdUnit ad={picks[1]} className="vad vad-right" /> : null}
    </>
  );
}

// 本文末尾の1枠（1440px未満の画面のみ。CSS側で出し分ける）
export function VideoAdInline() {
  const picks = useAdPicks(1);
  if (!picks.length) return null;

  return <AdUnit ad={picks[0]} className="vad-inline" />;
}
