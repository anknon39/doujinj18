// サイトC（FANZA同人・成人向け）の設定。サイト名やジャンルはここで変えられる。
export const site = {
  name: '同人セレクト',
  description:
    '18歳以上の方向け。FANZA同人の売れ筋と新着を、ジャンル・タグ別のランキングでまとめたガイド。同人誌・同人ゲーム・音声作品（ASMR）を扱います。',
  // 公開URL（サイトマップ・検索結果の正規URLに使う）。独自ドメインにしたらここを変える
  url: 'https://doujinj18.pages.dev',
  // Google Search Console の「HTMLタグ」確認コード（content="..." の中身だけ）
  googleVerification: '',
  // 記事を置くGitHubリポジトリ（下書き画面のリンクに使う）
  repo: 'anknon39/doujinj18',
  // X（旧Twitter）アカウント。作ったらここに入れる
  x: { handle: '', url: '' },
  // 年齢確認で「いいえ」を選んだときの移動先（全年齢のサイトA）
  exitUrl: 'https://book-affiliate.pages.dev/',
  // 成人向けサイト（投稿ドラフトに注意書きを出すため）
  adult: true,
  // 投稿文で使う語（ダウンロード販売なので「配信」）
  releaseWord: '配信',
};

// 表示するジャンル。service / floor は `npm run floors` で確認・変更できる。
//
// ※ floor の値は未確認です。シークレットを入れたあと `npm run floors` を実行し、
//    実際に返ってくる service / floor のコードに合わせて必ず直してください。
//    （DMMのフロアコードは変わることがあるため、推測値のままにしない）
export const dmm = {
  site: 'FANZA',
  storeName: 'FANZA同人',
  hitsPerGenre: 100,
  // 広告リンク用のアフィリエイトID（登録サイトごとに発行される。末尾 -001 など）。
  // API検索用の -990 系はリンクには使えないので、必ずこちらを入れる。
  // このサイトをDMMの媒体として追加申請し、発行されたIDをここに入れる。
  linkAffiliateId: '',
  genres: [
    { id: 'doujinshi', label: '同人誌', service: 'doujin', floor: 'digital_doujin' },
    { id: 'game', label: '同人ゲーム', service: 'doujin', floor: 'digital_doujin_game' },
    { id: 'voice', label: '音声作品', service: 'doujin', floor: 'digital_doujin_voice' },
  ],
};

export const genres = dmm.genres;

// 記事を置くGitHubリポジトリ（下書き画面からの公開に使う）
export const repo = 'anknon39/doujinj18';

export const paths = { book: '/works/', tag: '/works/tag/', blog: '/works/blog/' };
