'use client';

import { useEffect, useState } from 'react';
import { repo } from '../config/site.mjs';

// ブログ下書き画面と同じトークンを使う
const TOKEN_KEY = 'gh_token_v1';
const FILE = 'config/settings.mjs';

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

const HEADER = `// 設定画面（/works/config/）から書き換えられるファイル。
//
// 手で編集しても構いませんが、形式は崩さないでください。
// （export const settings = { ... }; の中が JSON そのままの形）
//
// ※ APIのキー（DMM_API_ID / DMM_AFFILIATE_ID）はここに書かないこと。
//    このファイルはサイトに公開されるので、書くと誰でも読めてしまいます。
//    キーは GitHub の Secrets に入れてください。
export const settings = `;

function buildFile(values) {
  return `${HEADER}${JSON.stringify(values, null, 2)};\n`;
}

// ファイルの中の JSON 部分だけ取り出す
function parseFile(text) {
  const i = text.indexOf('{');
  const j = text.lastIndexOf('}');
  if (i < 0 || j < 0) throw new Error('形式が読めません');
  return JSON.parse(text.slice(i, j + 1));
}

const EMPTY_GENRE = { id: '', label: '', service: 'doujin', floor: '', articleId: '', hidden: false };

export default function ConfigEditor() {
  const [token, setToken] = useState('');
  const [remember, setRemember] = useState(true);
  const [sha, setSha] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(null);

  const [linkAffiliateId, setLinkAffiliateId] = useState('');
  const [googleVerification, setGoogleVerification] = useState('');
  const [xHandle, setXHandle] = useState('');
  const [genres, setGenres] = useState([]);

  useEffect(() => {
    try {
      const t = localStorage.getItem(TOKEN_KEY);
      if (t) setToken(t);
    } catch {}
  }, []);

  async function gh(url, init = {}) {
    return fetch(url, {
      ...init,
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token.trim()}`,
        'X-GitHub-Api-Version': '2022-11-28',
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...init.headers,
      },
    });
  }

  function explain(res, data) {
    if (res.status === 401) return 'トークンが正しくないか、期限切れです。作り直してください。';
    if (res.status === 403) return 'トークンの権限が足りません。Contents を Read and write にしてください。';
    if (res.status === 404) return 'リポジトリかファイルが見つかりません。トークンがこのリポジトリを選んでいるか確認してください。';
    if (res.status === 409) return 'リポジトリ側が更新されています。もう一度「読み込む」を押してからやり直してください。';
    return data?.message ? `エラー: ${data.message}` : `エラー（${res.status}）`;
  }

  async function load() {
    if (!token.trim()) return setStatus({ type: 'err', text: 'GitHubトークンを入れてください' });
    setBusy(true);
    setStatus({ type: 'info', text: '読み込み中…' });
    try {
      if (remember) localStorage.setItem(TOKEN_KEY, token.trim());
      const res = await gh(`https://api.github.com/repos/${repo}/contents/${FILE}?ref=main`);
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setBusy(false);
        return setStatus({ type: 'err', text: explain(res, data) });
      }
      const values = parseFile(fromBase64(data.content || ''));
      setSha(data.sha);
      setLinkAffiliateId(values.linkAffiliateId || '');
      setGoogleVerification(values.googleVerification || '');
      setXHandle(values.xHandle || '');
      setGenres(
        (Array.isArray(values.genres) ? values.genres : []).map((g) => ({ ...EMPTY_GENRE, ...g }))
      );
      setLoaded(true);
      setStatus({ type: 'ok', text: '読み込みました。直したら「保存する」を押してください。' });
    } catch (e) {
      setStatus({ type: 'err', text: `通信に失敗しました（${e.message}）` });
    }
    setBusy(false);
  }

  async function save() {
    if (!loaded) return setStatus({ type: 'err', text: '先に「読み込む」を押してください' });
    const values = {
      linkAffiliateId: linkAffiliateId.trim(),
      googleVerification: googleVerification.trim(),
      xHandle: xHandle.trim(),
      genres: genres
        .filter((g) => g.id.trim() && g.label.trim())
        .map((g) => ({
          id: g.id.trim(),
          label: g.label.trim(),
          service: g.service.trim(),
          floor: g.floor.trim(),
          // 空のときはキーごと省く（指定なし＝フロア全体）
          ...(String(g.articleId || '').trim() ? { articleId: String(g.articleId).trim() } : {}),
          // データは集めるがトップ・ナビには出さない（AI生成など）
          ...(g.hidden ? { hidden: true } : {}),
        })),
    };
    if (!values.genres.length) {
      return setStatus({ type: 'err', text: 'ジャンルが0件です。1つ以上残してください。' });
    }
    setBusy(true);
    setStatus({ type: 'info', text: '保存中…' });
    try {
      const res = await gh(`https://api.github.com/repos/${repo}/contents/${FILE}`, {
        method: 'PUT',
        body: JSON.stringify({
          message: `設定を更新（設定画面から）`,
          content: toBase64(buildFile(values)),
          sha,
          branch: 'main',
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setBusy(false);
        return setStatus({ type: 'err', text: explain(res, data) });
      }
      setSha(data.content?.sha || '');
      setStatus({
        type: 'ok',
        text: '保存しました。2〜3分でサイトに反映されます（データの取り直しは別途「データ更新」が必要です）。',
      });
    } catch (e) {
      setStatus({ type: 'err', text: `通信に失敗しました（${e.message}）` });
    }
    setBusy(false);
  }

  const setGenre = (i, key, v) =>
    setGenres((gs) => gs.map((g, n) => (n === i ? { ...g, [key]: v } : g)));

  return (
    <div className="cfg">
      <section className="cfg-box">
        <h2>GitHubトークン</h2>
        <p className="muted">
          ブログの下書き画面と同じトークンです。一度入れたらこの端末に保存されます。
        </p>
        <input
          type="password"
          value={token}
          onChange={(e) => setToken(e.target.value)}
          placeholder="github_pat_..."
          autoComplete="off"
        />
        <label className="cfg-check">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
          この端末に保存する
        </label>
        <div className="cfg-actions">
          <button type="button" onClick={load} disabled={busy}>読み込む</button>
        </div>
      </section>

      {loaded && (
        <>
          <section className="cfg-box">
            <h2>広告リンク用アフィリエイトID</h2>
            <p className="muted">
              DMMの管理画面で<strong>このサイトを媒体として登録すると発行されるID</strong>（末尾が -001 など）。
              API検索用の -990 系ではありません。<strong>ここが空だとFANZAへのリンクが機能しません。</strong>
            </p>
            <input
              value={linkAffiliateId}
              onChange={(e) => setLinkAffiliateId(e.target.value)}
              placeholder="例: doujin-001"
            />
          </section>

          <section className="cfg-box">
            <h2>ジャンルとフロアコード</h2>
            <p className="muted">
              FANZAのどの棚からデータを取るかの指定です。コードが違うと0件になります。
              正しい値は「データ更新」の実行ログに出るフロア一覧で確認できます。
            </p>
            {genres.map((g, i) => (
              <div className="cfg-genre" key={i}>
                <div className="cfg-row">
                  <label>
                    <span>表示名</span>
                    <input value={g.label} onChange={(e) => setGenre(i, 'label', e.target.value)} placeholder="同人誌" />
                  </label>
                  <label>
                    <span>URL用のid</span>
                    <input value={g.id} onChange={(e) => setGenre(i, 'id', e.target.value)} placeholder="doujinshi" />
                  </label>
                </div>
                <div className="cfg-row">
                  <label>
                    <span>service</span>
                    <input value={g.service} onChange={(e) => setGenre(i, 'service', e.target.value)} placeholder="doujin" />
                  </label>
                  <label>
                    <span>floor</span>
                    <input value={g.floor} onChange={(e) => setGenre(i, 'floor', e.target.value)} placeholder="digital_doujin" />
                  </label>
                </div>
                <label>
                  <span>ジャンルID（任意。入れるとその種別だけ集める）</span>
                  <input
                    value={g.articleId || ''}
                    onChange={(e) => setGenre(i, 'articleId', e.target.value)}
                    placeholder="例: 160004（ASMR）"
                  />
                </label>
                <label className="cfg-check">
                  <input type="checkbox" checked={!!g.hidden} onChange={(e) => setGenre(i, 'hidden', e.target.checked)} />
                  <span>データは集めるが、トップページとナビには出さない</span>
                </label>
                <button type="button" className="cfg-del" onClick={() => setGenres((gs) => gs.filter((_, n) => n !== i))}>
                  このジャンルを削除
                </button>
              </div>
            ))}
            <button type="button" onClick={() => setGenres((gs) => [...gs, { ...EMPTY_GENRE }])}>
              ジャンルを追加
            </button>
          </section>

          <section className="cfg-box">
            <h2>その他</h2>
            <label className="cfg-field">
              <span>Google Search Console の確認コード</span>
              <input
                value={googleVerification}
                onChange={(e) => setGoogleVerification(e.target.value)}
                placeholder="HTMLタグの content=&quot;...&quot; の中身だけ"
              />
            </label>
            <label className="cfg-field">
              <span>Xのアカウント</span>
              <input value={xHandle} onChange={(e) => setXHandle(e.target.value)} placeholder="@example" />
            </label>
          </section>

          <div className="cfg-actions">
            <button type="button" onClick={save} disabled={busy} className="cfg-save">保存する</button>
          </div>
        </>
      )}

      {status && <p className={`cfg-status cfg-${status.type}`}>{status.text}</p>}

      <section className="cfg-box cfg-warn">
        <h2>APIのキーはここには入れません</h2>
        <p>
          <code>DMM_API_ID</code> と <code>DMM_AFFILIATE_ID</code> は、この画面では扱いません。
          このサイトは静的なページなので、ここに入れた値は<strong>サイトを見た人全員に読まれます</strong>。
        </p>
        <p>
          キーは GitHub の Secrets に入れてください。そこに入れた値はサイトには出ず、
          データ取得のときだけ使われます。
        </p>
        <p>
          <a href={`https://github.com/${repo}/settings/secrets/actions`} target="_blank" rel="noopener">
            {repo} の Secrets を開く →
          </a>
        </p>
      </section>
    </div>
  );
}
