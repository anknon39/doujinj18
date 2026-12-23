'use client';

import { useEffect, useRef, useState } from 'react';
import { isVerified } from './AgeGate';
import './dmm-widget.css';

// DMMアフィリエイトのウィジェット（管理画面で作った広告枠）。
// 中身は widget-view.dmm.co.jp のスクリプトが描画するので、何が出るかはDMM側の設定で決まる。
//
// 成人向けサイト専用。全年齢サイトには絶対に置かない。
// （全年齢の本棚セレクトは年齢確認で「18歳未満」を選んだ人の行き先のため）
//
// - 年齢確認が済むまでは読み込まない
// - 本文の描画が終わってからスクリプトを読む（LCPを遅らせない）
// - スクリプトは1ページにつき1回だけ読む

const SCRIPT_SRC = 'https://widget-view.dmm.co.jp/js/placement.js';

export default function DmmWidget({ id }) {
  const [show, setShow] = useState(false);
  const box = useRef(null);

  useEffect(() => {
    if (!id) return;
    const start = () => setShow(true);
    if (isVerified()) {
      start();
      return;
    }
    // 確認ボタンが押されたら読み込む。これが無いと確認直後のページでは出ない
    window.addEventListener('age-verified', start);
    return () => window.removeEventListener('age-verified', start);
  }, [id]);

  useEffect(() => {
    // <ins> が置かれてからスクリプトを読む。順番が逆だと枠を見つけられない
    if (!show || !box.current) return;
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 1200));
    const handle = idle(() => {
      if (document.querySelector(`script.dmm-widget-scripts[data-id="${id}"]`)) return;
      const s = document.createElement('script');
      s.src = SCRIPT_SRC;
      s.className = 'dmm-widget-scripts';
      s.dataset.id = id;
      s.async = true;
      document.body.appendChild(s);
    });
    return () => (window.cancelIdleCallback || clearTimeout)(handle);
  }, [show, id]);

  if (!show) return null;

  return (
    <aside className="dmmw" aria-label="広告" ref={box}>
      <span className="dmmw-label">広告</span>
      <ins className="dmm-widget-placement" data-id={id} style={{ background: 'transparent' }} />
    </aside>
  );
}
