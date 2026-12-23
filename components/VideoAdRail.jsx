'use client';

import { useEffect, useState } from 'react';
import adData from '../data/video-ads.json';
import { isVerified } from './AgeGate';
import './video-ad.css';

// 画面の左右端に出すFANZA動画の広告レール。素材はパッケージ画像。
// - 表示のたびにランダムで選ぶ（静的サイトなのでビルド時に決めると全員同じものになる）
// - クリックするとアフィリエイトリンクで販売ページへ飛ぶ
// - 年齢確認が済むまでは出さない
// - 幅が足りない画面では CSS 側で非表示（本文1100pxの左右に150px＋余白が要る）

const RAIL_COUNT = 2;

function pickRandom(list, n) {
  const pool = [...list];
  const out = [];
  while (pool.length && out.length < n) {
    out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  }
  return out;
}

function AdUnit({ ad, side }) {
  return (
    <aside className={`vad vad-${side}`} aria-label="広告">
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

export default function VideoAdRail() {
  const all = adData?.ads || [];
  const [picks, setPicks] = useState([]);

  useEffect(() => {
    if (!all.length) return;
    // 年齢確認が済むまでは出さない。確認パネルの裏で成人向けの画像を読み込ませない
    if (!isVerified()) return;
    setPicks(pickRandom(all, Math.min(RAIL_COUNT, all.length)));
    // データはビルド時に固定なので初回のみ
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!picks.length) return null;

  return (
    <>
      {picks[0] ? <AdUnit ad={picks[0]} side="left" /> : null}
      {picks[1] ? <AdUnit ad={picks[1]} side="right" /> : null}
    </>
  );
}
