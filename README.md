# 同人セレクト（FANZA同人・成人向け）

FANZA同人の売れ筋と新着を、ジャンル・タグ別のランキングで並べる静的サイト。
本棚セレクト（book-affiliate / book-affiliate-18）と同じ仕組みを流用している。

- 公開先: Cloudflare Pages
- データ: FANZA（DMM）Webサービス 商品情報API v3
- 更新: GitHub Actions が毎日 6:31 JST に取得してコミット → Cloudflare が自動デプロイ

## 公開までにやること

1. Cloudflare Pages でこのリポジトリを接続する
   - ビルドコマンド `npm run build` / 出力ディレクトリ `out`
2. GitHub のこのリポジトリに Secrets を登録する（Settings → Secrets and variables → Actions）
   - `DMM_API_ID` … API検索用のID（-990 系）
   - `DMM_AFFILIATE_ID` … 同上
3. DMMアフィリエイトの管理画面で **このサイトを媒体として追加申請**する
   - 審査が通ると広告リンク用のID（末尾 -001 など）が出る
   - それを `config/site.mjs` の `linkAffiliateId` に入れる
   - ここが空だと、リンクに検索用IDが入ったままになり **リンクが機能しない**
4. フロアコードを確認する（重要）
   - `npm run floors` を実行し、実際の service / floor を確認する
   - `config/site.mjs` の `genres` を、返ってきたコードに合わせて直す
   - 現在入っている値は未確認の推測値

## コマンド

| コマンド | 内容 |
|---|---|
| `npm run dev` | ローカルで確認 |
| `npm run build` | 静的書き出し（`out/`） |
| `npm run floors` | 使える service / floor の一覧 |
| `npm run posts` | X用の投稿ドラフトを作る |
| `npm run og` | 記事のOGP画像を作る（rsvg-convert が必要） |

## 記事の書き方

`content/posts/` に Markdown を置く。詳しくは `content/posts/_書き方.md`。
