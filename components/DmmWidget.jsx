'use client';

import { useEffect, useRef, useState } from 'react';
import { isVerified } from './AgeGate';
import './dmm-widget.css';

// DMMアフィリエイトのウィジェット（管理画面で作った広告枠）。
// 中身は widget-view.dmm.co.jp のスクリプトが iframe を差し込んで描画する。
//
// 成人向けサイト専用。全年齢サイトには絶対に置かない。
// （全年齢の本棚セレクトは年齢確認で「18歳未満」を選んだ人の行き先のため）
//
// 【重要】<script> は必ず <ins> の直後に置くこと。
// DMMのスクリプトは自分の直前の <ins> を探して描画する作りになっている。
// document.body の末尾に入れると、枠が見つからず空のままになる（実機で確認済み）。
//
// - 年齢確認が済むまでは読み込まない
// - 本文の描画が終わってからスクリプトを読む（LCPを遅らせない）
// - iframe は固定幅で出てくるので、入らない画面では縮小して収める

const SCRIPT_SRC = 'https://widget-view.dmm.co.jp/js/placement.js';

// 1ページに複数の枠を置くときの注意。
// DMMのスクリプトは「DOM内で最後の .dmm-widget-scripts」を見て描画先を決めるらしく、
// 2本同時に置くと片方しか描画されない（実機で確認）。
// そこで順番待ちの列を作り、前のスクリプトタグを消してから次を読み込む。
let queue = Promise.resolve();

function loadWidget(insEl, id) {
  queue = queue.then(
    () =>
      new Promise((done) => {
        if (!insEl.isConnected) return done();
        // 先に置かれたスクリプトタグを片付ける（描画済みの iframe はそのまま残る）
        document.querySelectorAll('script.dmm-widget-scripts').forEach((s) => s.remove());
        const s = document.createElement('script');
        s.src = SCRIPT_SRC;
        s.className = 'dmm-widget-scripts';
        s.dataset.id = id;
        s.async = true;
        insEl.after(s);
        // iframe が入ったら次へ。出ない場合も 8 秒で諦めて列を進める
        const t0 = Date.now();
        const tick = setInterval(() => {
          if (insEl.querySelector('iframe') || Date.now() - t0 > 8000) {
            clearInterval(tick);
            done();
          }
        }, 150);
      }),
  );
  return queue;
}

export default function DmmWidget({ id, rail = false }) {
  const [show, setShow] = useState(false);
  const [box, setBox] = useState(null); // iframe の実寸 {w, h}
  const [scale, setScale] = useState(1);
  const wrap = useRef(null);
  const ins = useRef(null);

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
    if (!show || !ins.current) return;
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 1200));
    const handle = idle(() => {
      if (ins.current) loadWidget(ins.current, id);
    });
    return () => (window.cancelIdleCallback || clearTimeout)(handle);
  }, [show, id]);

  // iframe が入ったら実寸を読み、画面に入らなければ縮小する
  useEffect(() => {
    if (!show || !ins.current) return;
    const el = ins.current;

    const measure = () => {
      const f = el.querySelector('iframe');
      if (!f) return false;
      const w = Number(f.getAttribute('width')) || f.offsetWidth;
      const h = Number(f.getAttribute('height')) || f.offsetHeight;
      if (!w || !h) return false;
      setBox({ w, h });
      return true;
    };

    const mo = new MutationObserver(() => {
      if (measure()) mo.disconnect();
    });
    mo.observe(el, { childList: true, subtree: true });
    measure();
    return () => mo.disconnect();
  }, [show]);

  useEffect(() => {
    if (!box || !wrap.current) return;
    const fit = () => {
      const avail = wrap.current?.clientWidth || 0;
      setScale(avail && avail < box.w ? avail / box.w : 1);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(wrap.current);
    return () => ro.disconnect();
  }, [box]);

  if (!show) return null;

  return (
    <aside className={rail ? 'dmmw dmmw-rail' : 'dmmw'} aria-label="広告">
      <span className="dmmw-label">広告</span>
      <div
        className="dmmw-frame"
        ref={wrap}
        // 縮小したぶん高さも縮める。読み込み前は 90px を仮押さえ
        style={{ height: box ? `${box.h * scale}px` : '90px' }}
      >
        <ins
          ref={ins}
          className="dmm-widget-placement"
          data-id={id}
          style={{ background: 'transparent', transform: scale < 1 ? `scale(${scale})` : undefined }}
        />
      </div>
    </aside>
  );
}
