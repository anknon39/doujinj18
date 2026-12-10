'use client';
import { useEffect, useState } from 'react';

// 記事を書く画面へのボタン。
// GitHubトークンが保存されているブラウザ（＝運営者本人）でだけ表示する。
// 読みに来た人の画面には出ない。
export default function EditorLink({ base, slug, label = '記事を書く', configHref }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    try {
      setShow(!!localStorage.getItem('gh_token_v1'));
    } catch {}
  }, []);

  if (!show) return null;

  const href = `${base}editor/${slug ? `?slug=${encodeURIComponent(slug)}` : ''}`;
  return (
    <p className="editor-link">
      <a href={href}>{label}</a>
      {configHref ? <a href={configHref}>設定</a> : null}
    </p>
  );
}
