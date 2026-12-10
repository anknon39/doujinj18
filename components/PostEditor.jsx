'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { marked } from 'marked';

// 記事を書くための画面。
// 「公開する」を押すと、GitHub の API 経由で content/posts に直接ファイルを作る。
// そのために GitHub のアクセストークンが要る。トークンはこのブラウザの中にだけ
// 保存され、どこにも送信されない。トークンを持たない人は公開できないので、
// この画面が誰でも開ける状態でも、記事を書き換えられるのは本人だけ。

const KEY = 'post_draft_v1';
const TOKEN_KEY = 'gh_token_v1';

// UTF-8 の文字列を base64 に（GitHub API がその形式を要求する）
function toBase64(text) {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin);
}
function fromBase64(b64) {
  const bin = atob(b64.replace(/\s/g, ''));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}
const today = () => new Date().toLocaleDateString('sv-SE'); // YYYY-MM-DD

const SAMPLE = `## どんな話か

## 良かったところ

## こういう人に向く
`;

export default function PostEditor({ repo, booksPath, blogPath, bookIdLabel, bookIdSample }) {
  const [slug, setSlug] = useState('');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(today());
  const [tags, setTags] = useState('');
  const [description, setDescription] = useState('');
  const [updated, setUpdated] = useState('');
  const [draft, setDraft] = useState(true);
  const [body, setBody] = useState(SAMPLE);
  const [copied, setCopied] = useState('');
  const [afUrl, setAfUrl] = useState('');
  const [token, setToken] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [status, setStatus] = useState(null); // {type:'ok'|'err'|'busy', text}
  const area = useRef(null);

  // 書きかけを自動で保存する（このブラウザの中だけ）
  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (v) {
        setSlug(v.slug || ''); setTitle(v.title || ''); setDate(v.date || today());
        setTags(v.tags || ''); setDescription(v.description || ''); setUpdated(v.updated || '');
        setDraft(v.draft !== false); setBody(v.body || SAMPLE);
      }
    } catch {}
  }, []);

  // トークンは下書きとは別に保存する
  useEffect(() => {
    try { setToken(localStorage.getItem(TOKEN_KEY) || ''); } catch {}
  }, []);

  // 記事ページの「この記事を編集」から来たときは、その記事を開く
  const [wanted, setWanted] = useState('');
  const [files, setFiles] = useState(null); // 保存済みの一覧
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('slug');
    if (q) { setSlug(q); setWanted(q); }
  }, []);
  useEffect(() => {
    if (wanted && token && slug === wanted) { setWanted(''); load(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wanted, token, slug]);
  function saveToken(v) {
    setToken(v);
    try { v ? localStorage.setItem(TOKEN_KEY, v) : localStorage.removeItem(TOKEN_KEY); } catch {}
  }

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        localStorage.setItem(KEY, JSON.stringify({ slug, title, date, updated, tags, description, draft, body }));
      } catch {}
    }, 400);
    return () => clearTimeout(t);
  }, [slug, title, date, updated, tags, description, draft, body]);

  // 出来上がりの .md
  const markdown = useMemo(() => {
    const fm = ['---', `title: ${title || '（タイトル未入力）'}`, `date: ${date}`];
    if (updated) fm.push(`updated: ${updated}`);
    if (tags.trim()) fm.push(`tags: [${tags.split(/[,、\s]+/).filter(Boolean).join(', ')}]`);
    if (description.trim()) fm.push(`description: ${description.trim()}`);
    if (draft) fm.push('draft: true');
    fm.push('---', '');
    return fm.join('\n') + body.replace(/\s*$/, '') + '\n';
  }, [title, date, updated, tags, description, draft, body]);

  // プレビュー。{{book:...}} は実際のカードに置き換わるので、ここでは枠だけ出す
  const preview = useMemo(() => {
    const withCards = body.replace(/\{\{\s*book:\s*([A-Za-z0-9_-]+)\s*\}\}/g,
      (_, id) => `<div class="embed-placeholder">作品カード（${id}）がここに入ります</div>`);
    try {
      return marked.parse(withCards, { async: false });
    } catch {
      return '<p>プレビューを作れませんでした</p>';
    }
  }, [body]);

  // 選択範囲を挟む／カーソル位置に差し込む
  function wrap(before, after = '', placeholder = '') {
    const el = area.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e } = el;
    const selected = body.slice(s, e) || placeholder;
    const next = body.slice(0, s) + before + selected + after + body.slice(e);
    setBody(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(s + before.length, s + before.length + selected.length);
    });
  }

  async function copy(text, what) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      setTimeout(() => setCopied(''), 1800);
    } catch {
      setCopied('失敗');
      setTimeout(() => setCopied(''), 1800);
    }
  }

  const filePath = () => `content/posts/${slug.trim()}.md`;
  const api = (path) => `https://api.github.com/repos/${repo}/contents/${path}`;

  async function gh(url, init = {}) {
    const res = await fetch(url, {
      ...init,
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token.trim()}`,
        'X-GitHub-Api-Version': '2022-11-28',
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...init.headers,
      },
    });
    return res;
  }

  function explain(res, data) {
    if (res.status === 401) return 'トークンが正しくないか、期限切れです。作り直してください。';
    if (res.status === 403) return 'トークンの権限が足りません。Contents を Read and write にしてください。';
    if (res.status === 404) return 'リポジトリが見つかりません。トークンがこのリポジトリを選んでいるか確認してください。';
    if (res.status === 409) return 'リポジトリ側が更新されています。もう一度「読み込む」を押してからやり直してください。';
    if (res.status === 422) return 'ファイル名が使えないか、内容に問題があります。';
    return data?.message ? `エラー: ${data.message}` : `エラー（${res.status}）`;
  }

  // 公開済みの記事を読み込んで、続きから直す
  async function load() {
    if (!slug.trim()) return setStatus({ type: 'err', text: 'ファイル名を入れてください' });
    if (!token.trim()) return setStatus({ type: 'err', text: 'GitHubトークンを入れてください' });
    setStatus({ type: 'busy', text: '読み込んでいます…' });
    try {
      const res = await gh(api(filePath()));
      const data = await res.json().catch(() => null);
      if (res.status === 404) {
        return setStatus({ type: 'err', text: `「${slug.trim()}.md」はまだありません（通信は成功しています）` });
      }
      if (!res.ok) return setStatus({ type: 'err', text: explain(res, data) });
      const text = fromBase64(data.content || '');
      const m = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
      if (!m) {
        setBody(text);
        return setStatus({ type: 'ok', text: '読み込みました（先頭の設定は見つかりませんでした）' });
      }
      const fm = Object.fromEntries(
        m[1].split('\n').map((l) => {
          const i = l.indexOf(':');
          return i < 0 ? ['', ''] : [l.slice(0, i).trim(), l.slice(i + 1).trim()];
        })
      );
      if (fm.title) setTitle(fm.title);
      if (fm.date) setDate(fm.date);
      setUpdated(fm.updated || '');
      setTags((fm.tags || '').replace(/^\[|\]$/g, ''));
      setDescription(fm.description || '');
      setDraft(String(fm.draft) === 'true');
      setBody(m[2]);
      setStatus({ type: 'ok', text: '読み込みました' });
    } catch {
      setStatus({ type: 'err', text: '通信に失敗しました' });
    }
  }

  // 保存済み（下書きを含む）の一覧を取り出す
  async function listFiles() {
    if (!token.trim()) return setStatus({ type: 'err', text: 'GitHubトークンを入れてください' });
    setStatus({ type: 'busy', text: '一覧を読み込んでいます…' });
    try {
      const res = await gh(api('content/posts'));
      const data = await res.json().catch(() => null);
      if (!res.ok) return setStatus({ type: 'err', text: explain(res, data) });
      const mds = (Array.isArray(data) ? data : []).filter((f) => f.name.endsWith('.md')).slice(0, 40);
      const items = await Promise.all(
        mds.map(async (f) => {
          const base = { slug: f.name.replace(/\.md$/, ''), title: '', draft: false, date: '' };
          try {
            const r = await gh(api(`content/posts/${encodeURIComponent(f.name)}`));
            if (!r.ok) return base;
            const txt = fromBase64((await r.json()).content || '');
            const fm = (txt.match(/^---\n([\s\S]*?)\n---/) || [])[1] || '';
            const get = (k) => (fm.match(new RegExp(`^${k}:\\s*(.*)$`, 'm')) || [])[1] || '';
            return { ...base, title: get('title'), date: get('date'), draft: get('draft') === 'true' };
          } catch {
            return base;
          }
        })
      );
      items.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      setFiles(items);
      setStatus({ type: 'ok', text: `${items.length}件` });
    } catch {
      setStatus({ type: 'err', text: '通信に失敗しました' });
    }
  }

  // 新しく書き始める（手元の入力を空にするだけ。GitHub側は触らない）
  function newPost() {
    if (!window.confirm('今の入力を消して、新しく書き始めますか？')) return;
    setSlug(''); setTitle(''); setDate(today()); setUpdated('');
    setTags(''); setDescription(''); setDraft(true); setBody(SAMPLE);
    setStatus(null);
  }

  // 公開（＝GitHubにファイルを作る／上書きする）
  async function publish() {
    if (!slug.trim()) return setStatus({ type: 'err', text: 'ファイル名を入れてください' });
    if (!title.trim()) return setStatus({ type: 'err', text: 'タイトルを入れてください' });
    if (!token.trim()) return setStatus({ type: 'err', text: 'GitHubトークンを入れてください' });
    setStatus({ type: 'busy', text: '保存しています…' });
    try {
      // 既にあるファイルなら sha が要る
      let sha;
      const cur = await gh(api(filePath()));
      if (cur.ok) sha = (await cur.json()).sha;
      else if (cur.status !== 404) {
        const d = await cur.json().catch(() => null);
        return setStatus({ type: 'err', text: explain(cur, d) });
      }

      const res = await gh(api(filePath()), {
        method: 'PUT',
        body: JSON.stringify({
          message: `${sha ? '記事を更新' : '記事を追加'}: ${title.trim()}`,
          content: toBase64(markdown),
          ...(sha ? { sha } : {}),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) return setStatus({ type: 'err', text: explain(res, data) });

      setStatus({
        type: 'ok',
        text: draft
          ? '保存しました。下書きのままなのでサイトには出ません。'
          : '公開しました。2〜3分でサイトに反映されます。',
      });
    } catch {
      setStatus({ type: 'err', text: '通信に失敗しました' });
    }
  }

  function download() {
    const name = (slug.trim() || 'post') + '.md';
    const url = URL.createObjectURL(new Blob([markdown], { type: 'text/markdown' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  }

  const newFileUrl = `https://github.com/${repo}/new/main/content/posts`;
  // 内容を流し込んだ状態でGitHubの新規ファイル画面を開くURL。
  // トークンを使わずに、プレビューを見ながら書いた結果をそのまま持ち込める。
  const prefillUrl = `https://github.com/${repo}/new/main?filename=${encodeURIComponent(
    `content/posts/${slug.trim() || 'post'}.md`
  )}&value=${encodeURIComponent(markdown)}`;
  const tooLongForUrl = prefillUrl.length > 7000;
  const charCount = body.replace(/\s/g, '').length;

  return (
    <div className="editor">
      <div className="ed-fields">
        <label>
          <span>タイトル</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="作品名の感想" />
        </label>
        <label>
          <span>ファイル名（URLになる・半角英数とハイフン）</span>
          <input value={slug} onChange={(e) => setSlug(e.target.value.replace(/[^a-zA-Z0-9-]/g, ''))} placeholder="kansou-sakuhin-a" />
        </label>
        <label>
          <span>日付</span>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label>
          <span>更新日（書き直したときだけ。一覧はこの日付順）</span>
          <input type="date" value={updated} onChange={(e) => setUpdated(e.target.value)} />
        </label>
        <label>
          <span>タグ（カンマ区切り）</span>
          <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="コミック, 感想" />
        </label>
        <label className="wide">
          <span>説明（検索結果に出る。空なら本文から自動）</span>
          <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="" />
        </label>
        <label className="check">
          <input type="checkbox" checked={draft} onChange={(e) => setDraft(e.target.checked)} />
          <span>下書きのままにする（チェックを外すと公開される）</span>
        </label>
      </div>

      <div className="ed-tools">
        <button type="button" onClick={() => wrap('## ', '', '見出し')}>見出し</button>
        <button type="button" onClick={() => wrap('**', '**', '強調')}>太字</button>
        <button type="button" onClick={() => wrap('- ', '', '項目')}>箇条書き</button>
        <button type="button" onClick={() => wrap('> ', '', '引用')}>引用</button>
        <button type="button" onClick={() => wrap('[', '](https://)', 'リンクの文字')}>リンク</button>
        <button
          type="button"
          className="ed-af"
          onClick={() => wrap('[', `](${afUrl.trim() || 'https://'})`, 'この作品を見る')}
        >
          アフィリエイトリンク
        </button>
        <button type="button" onClick={() => wrap(`\n{{book:${bookIdSample}}}\n`, '', '')}>作品カード</button>
      </div>

      <div className="ed-af-row">
        <label>
          <span>アフィリエイトリンク（ここに貼ってからボタンを押すと本文に入ります）</span>
          <input
            value={afUrl}
            onChange={(e) => setAfUrl(e.target.value)}
            placeholder="https://al.dmm.co.jp/?lurl=...&af_id=..."
          />
        </label>
      </div>

      <div className="ed-split">
        <div className="ed-pane">
          <div className="ed-pane-head">本文（Markdown）<span className="muted">{charCount}文字</span></div>
          <textarea ref={area} value={body} onChange={(e) => setBody(e.target.value)} spellCheck={false} />
        </div>
        <div className="ed-pane">
          <div className="ed-pane-head">プレビュー</div>
          <div className="ed-preview post" dangerouslySetInnerHTML={{ __html: preview }} />
        </div>
      </div>

      <div className="ed-publish">
        <div className="ed-pane-head">
          公開する
          <button type="button" className="ed-link" onClick={() => setShowToken((v) => !v)}>
            {showToken ? '設定を隠す' : 'GitHubの設定'}
          </button>
        </div>

        {showToken && (
          <div className="ed-token">
            <label>
              <span>GitHubアクセストークン（このブラウザにだけ保存されます）</span>
              <input
                type="password"
                value={token}
                onChange={(e) => saveToken(e.target.value)}
                placeholder="github_pat_..."
                autoComplete="off"
              />
            </label>
            <p className="ed-note">
              GitHub → Settings → Developer settings → Personal access tokens →
              Fine-grained tokens →「Generate new token」。<br />
              Repository access で <code>{repo}</code> だけを選び、Permissions の
              Contents を <strong>Read and write</strong> にします。有効期限は短め（90日など）が安全です。<br />
              トークンは誰にも見せないでください。漏れた場合は GitHub の同じ画面から取り消せます。
            </p>
            {token && (
              <button type="button" className="ed-link" onClick={() => saveToken('')}>
                このブラウザからトークンを消す
              </button>
            )}
          </div>
        )}

        <div className="ed-publish-row">
          <button type="button" className="ed-primary" onClick={publish} disabled={status?.type === 'busy'}>
            {draft ? '下書きとして保存' : '公開する'}
          </button>
          <button type="button" onClick={load} disabled={status?.type === 'busy'}>
            この名前の記事を読み込む
          </button>
          <button type="button" onClick={listFiles} disabled={status?.type === 'busy'}>
            保存済みの一覧
          </button>
          <button type="button" onClick={newPost}>新しく書く</button>
        </div>

        <div className="ed-publish-row ed-publish-alt">
          <a
            className={`ed-ghbtn${tooLongForUrl ? ' ed-disabled' : ''}`}
            href={tooLongForUrl ? undefined : prefillUrl}
            target="_blank"
            rel="noopener"
          >
            GitHubを開いて公開（トークン不要）
          </a>
          <span className="muted">
            {tooLongForUrl
              ? '記事が長いのでこの方法は使えません。「全部コピー」で貼り付けてください。'
              : '内容を入れた状態でGitHubが開きます。緑の Commit changes を押すだけ。'}
          </span>
          {status && <span className={`ed-status ed-${status.type}`}>{status.text}</span>}
        </div>

        {files && (
          <ul className="ed-files">
            {files.length === 0 && <li className="muted">まだ何もありません</li>}
            {files.map((f) => (
              <li key={f.slug}>
                <button
                  type="button"
                  onClick={() => { setSlug(f.slug); setWanted(f.slug); setFiles(null); }}
                >
                  <span className={f.draft ? 'ed-badge ed-badge-draft' : 'ed-badge'}>
                    {f.draft ? '下書き' : '公開中'}
                  </span>
                  <span className="ed-file-title">{f.title || f.slug}</span>
                  <span className="muted">{f.date}</span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {status?.type === 'ok' && !draft && (
          <p className="ed-note">
            反映後のURL: <code>{`${blogPath}${slug.trim()}/`}</code>
          </p>
        )}
      </div>

      <div className="ed-out">
        <div className="ed-pane-head">
          出来上がり（{slug.trim() || 'post'}.md）
          <span className="ed-actions">
            <button type="button" onClick={() => copy(markdown, 'md')}>
              {copied === 'md' ? 'コピーしました' : '全部コピー'}
            </button>
            <button type="button" onClick={download}>ファイルで保存</button>
          </span>
        </div>
        <pre>{markdown}</pre>
      </div>

      <details className="ed-manual">
        <summary>トークンを使わずに公開する（手で貼り付ける方法）</summary>
        <ol className="ed-steps">
          <li>上の「全部コピー」を押す</li>
          <li>
            <a href={newFileUrl} target="_blank" rel="noopener">GitHubで新しいファイルを作る</a>
            （content/posts に作られます）
          </li>
          <li>ファイル名に <code>{(slug.trim() || 'post') + '.md'}</code> と入れて、本文に貼り付け</li>
          <li>「Commit changes」を押す → 数分でサイトに反映</li>
        </ol>
      </details>

      <p className="ed-note">
        書きかけはこのブラウザの中に自動保存されます。閉じても次に開いたとき続きから書けます。<br />
        公開できるのは GitHub のトークンを持っている人だけです。トークンのない人がこの画面を開いても、
        書くことはできても公開はできません。<br />
        作品カードのIDは、{bookIdLabel}のURLの末尾（例: <code>{bookIdSample}</code>）です。<br />
        外部へのリンクは、公開時に自動で別タブ＋<code>rel="sponsored"</code>（広告リンクの印）が付きます。
      </p>
    </div>
  );
}
