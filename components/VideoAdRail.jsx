'use client';

import { useEffect, useState } from 'react';
import adData from '../data/video-ads.json';
import { isVerified } from './AgeGate';
import './video-ad.css';

// 画面の左右端に出すFANZA動画の広告レール。
// - 音は出さない（muted）。自動再生は muted のときだけブラウザが許可する
// - 表示のたびにランダムで選ぶ（静的サイトなのでビルド時に決めると全員同じものになる）
// - 動画の読み込みは描画が落ち着いてから。LCPを遅らせないため
// - mp4が読めなかったらパッケージ画像に差し替える（配信元のURL規則が変わっても崩れない）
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

function AdUnit({ ad, side, ready }) {
  const [failed, setFailed] = useState(false);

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
        {!failed && ready ? (
          <video
            className="vad-media"
            src={ad.mp4}
            poster={ad.image || undefined}
            muted
            loop
            autoPlay
            playsInline
            preload="none"
            // controls は付けない。再生バーがクリックを奪って販売ページへ飛ばなくなるため
            onError={() => setFailed(true)}
          />
        ) : ad.image ? (
          <img className="vad-media" src={ad.image} alt="" loading="lazy" decoding="async" />
        ) : null}
        {/* 動画の上に透明の面を重ねて、どこを押しても販売ページへ飛ぶようにする */}
        <span className="vad-hit" aria-hidden="true" />
      </a>
      <span className="vad-title">{ad.title}</span>
    </aside>
  );
}

export default function VideoAdRail() {
  const all = adData?.ads || [];
  const [picks, setPicks] = useState([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!all.length) return;
    // 年齢確認が済むまでは出さない。確認パネルの裏で成人向けの動画を読み込ませない
    if (!isVerified()) return;
    setPicks(pickRandom(all, Math.min(RAIL_COUNT, all.length)));
    // 「視差効果を減らす」設定の人には動画を流さず、パッケージ画像のままにする
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    // 本文の描画が終わってから動画を読み込む
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 1200));
    const id = idle(() => setReady(true));
    return () => (window.cancelIdleCallback || clearTimeout)(id);
    // データはビルド時に固定なので初回のみ
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!picks.length) return null;

  return (
    <>
      {picks[0] ? <AdUnit ad={picks[0]} side="left" ready={ready} /> : null}
      {picks[1] ? <AdUnit ad={picks[1]} side="right" ready={ready} /> : null}
    </>
  );
}
