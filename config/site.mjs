// サイトCの設定。
//
// よく変える値（アフィリエイトID・フロアコード・確認コード・Xアカウント）は
// settings.mjs に分けてあり、サイトの設定画面 /works/config/ から書き換えられます。
// ここは構造そのものを変えたいときに触るファイルです。
import { settings } from './settings.mjs';

export const site = {
  name: 'うすほん書架',
  description:
    '18歳以上の方向け。FANZA同人の売れ筋と新着を、タグ別のランキングでまとめたガイド。同人誌・同人ゲームを扱います。',
  // 公開URL（サイトマップ・検索結果の正規URLに使う）。独自ドメインにしたらここを変える
  url: 'https://doujinj18.pages.dev',
  // Google Search Console の「HTMLタグ」確認コード（content="..." の中身だけ）
  googleVerification: settings.googleVerification || '',
  // 記事を置くGitHubリポジトリ（下書き画面のリンクに使う）
  repo: 'anknon39/doujinj18',
  // X（旧Twitter）アカウント
  x: settings.xHandle
    ? { handle: settings.xHandle, url: `https://x.com/${settings.xHandle.replace(/^@/, '')}` }
    : { handle: '', url: '' },
  // 年齢確認で「いいえ」を選んだときの移動先。自社の全年齢サイト「ブックピック」。
  // ここへは一方向のみ。向こうからこちらへ戻る導線は作らない。
  exitUrl: 'https://mangadmmselect.pages.dev/books/',
  // DMMアフィリエイトのウィジェット（管理画面で発行した広告枠のID）。成人向けサイトのみ。
  widgetId: '6b24fe669053ecba9634d58ed980004d',
  // Cloudflare Web Analytics の計測トークン（公開されても問題ない値）
  analyticsToken: '0acce11abbef457bba20e9c071e3b986',
  // 成人向けサイト
  adult: true,
  // 投稿文で使う語（ダウンロード販売なので「配信」）
  releaseWord: '配信',
};

// 姉妹サイト（相互リンク）
// 姉妹サイト（相互リンク）。並び順どおりにフッターへ出る。
export const sisters = [
  { name: '本棚セレクト R18', description: '成人コミック', url: 'https://book-affiliate-18.pages.dev/books/' },
  { name: 'ASMRピック', description: 'FANZA同人の音声作品', url: 'https://asmrpick.pages.dev/asmr/' },
];

export const dmm = {
  site: 'FANZA',
  storeName: 'FANZA同人',
  hitsPerGenre: 500,
  // 広告リンク用のアフィリエイトID（登録サイトごとに発行される。末尾 -001 など）。
  // API検索用の -990 系はリンクには使えないので、必ずこちらを入れる。
  // 空だとリンクが機能しないので、媒体申請が通ったら設定画面から入れること。
  linkAffiliateId: settings.linkAffiliateId || '',
  genres: settings.genres,
};

export const genres = dmm.genres;

// トップページやナビに出すジャンル。hidden: true のものはデータ取得専用で一覧に出さない。
export const visibleGenres = genres.filter((g) => !g.hidden);

// 記事を置くGitHubリポジトリ（下書き画面からの公開に使う）
export const repo = 'anknon39/doujinj18';

export const paths = { book: '/works/', tag: '/works/tag/', blog: '/works/blog/' };
