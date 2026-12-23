'use client';
import { useEffect, useState } from 'react';

const KEY = 'age_verified_v1';
const DAYS = 30; // 確認を覚えておく日数

export function isVerified() {
  try {
    const t = Number(localStorage.getItem(KEY));
    return t > 0 && Date.now() - t < DAYS * 24 * 60 * 60 * 1000;
  } catch {
    try {
      return sessionStorage.getItem(KEY) === '1';
    } catch {
      return false;
    }
  }
}

function remember() {
  try {
    localStorage.setItem(KEY, String(Date.now()));
  } catch {
    try {
      sessionStorage.setItem(KEY, '1');
    } catch {}
  }
}

// 入口ページ（/）の年齢確認ボタン
export default function AgeGate({ exitUrl }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // すでに確認済みならそのまま一覧へ
    if (isVerified()) window.location.replace('/works/');
    else setReady(true);
  }, []);

  if (!ready) return <div className="gate-buttons" aria-busy="true" />;

  return (
    <div className="gate-buttons">
      <button
        type="button"
        className="gate-yes"
        onClick={() => {
          remember();
          window.location.href = '/works/';
        }}
      >
        はい（18歳以上）
      </button>
      <a className="gate-no" href={exitUrl}>
        いいえ（退出する）
      </a>
    </div>
  );
}

// /works/ 以下の年齢確認。ページの中身はそのまま出したうえで、
// 未確認のうちは画面全体を覆う確認パネルを重ねる。
// （中身をHTMLに残すので検索エンジンは読めるが、人には確認を必ず見せる）
export function AgeOverlay({ exitUrl, siteName }) {
  const [ok, setOk] = useState(false);

  useEffect(() => {
    if (isVerified()) setOk(true);
  }, []);

  useEffect(() => {
    document.body.classList.toggle('age-locked', !ok);
    return () => document.body.classList.remove('age-locked');
  }, [ok]);

  if (ok) return null;

  return (
    <div className="age-overlay" role="dialog" aria-modal="true" aria-labelledby="age-overlay-title">
      <div className="gate-box">
        <p className="gate-mark">18</p>
        <h2 id="age-overlay-title">{siteName}</h2>
        <p className="gate-lead">
          このサイトには、18歳未満の方には不適切な成人向けの内容（作品の表紙画像・紹介）が含まれます。
        </p>
        <p>あなたは18歳以上ですか？</p>
        <div className="gate-buttons">
          <button
            type="button"
            className="gate-yes"
            onClick={() => {
              remember();
              setOk(true);
              // 確認済みになったことを同じページの他の部品（広告など）に知らせる。
              // これが無いと、確認した直後のページでは広告が出ない。
              window.dispatchEvent(new Event('age-verified'));
            }}
          >
            はい（18歳以上）
          </button>
          <a className="gate-no" href={exitUrl}>
            いいえ（退出する）
          </a>
        </div>
        <p className="gate-note">
          18歳未満の方の閲覧は固くお断りします。<br />
          当サイトはアフィリエイト広告（DMMアフィリエイト）を利用しています。作品の購入は FANZA で行われます。
        </p>
      </div>
    </div>
  );
}
