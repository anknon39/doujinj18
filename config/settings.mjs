// 設定画面（/works/config/）から書き換えられるファイル。
//
// 手で編集しても構いませんが、形式は崩さないでください。
// （export const settings = { ... }; の中が JSON そのままの形）
//
// ※ APIのキー（DMM_API_ID / DMM_AFFILIATE_ID）はここに書かないこと。
//    このファイルはサイトに公開されるので、書くと誰でも読めてしまいます。
//    キーは GitHub の Secrets に入れてください。
export const settings = {
  "linkAffiliateId": "bookafi-002",
  "googleVerification": "5ncOoMcmi68ouDYgZSvUKoCdE23Bl0R23NENQqSCABQ",
  "xHandle": "@hondanaselect18",
  "genres": [
    { "id": "doujin", "label": "同人", "service": "doujin", "floor": "digital_doujin" }
  ]
};
