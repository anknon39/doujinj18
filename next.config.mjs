/** 成人向けサイト（サイトB）。静的サイトとして書き出し、Cloudflare Pages の別プロジェクトで公開する */
export default {
  output: 'export',
  images: { unoptimized: true },
  trailingSlash: true,
};
