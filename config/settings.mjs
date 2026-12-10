// 設定画面（/works/config/）から書き換えられるファイル。
//
// 手で編集しても構いませんが、形式は崩さないでください。
// （export const settings = { ... }; の中が JSON そのままの形）
//
// ※ APIのキー（DMM_API_ID / DMM_AFFILIATE_ID）はここに書かないこと。
//    このファイルはサイトに公開されるので、書くと誰でも読めてしまいます。
//    キーは GitHub の Secrets に入れてください。
export const settings = {
  "linkAffiliateId": "",
  "googleVerification": "",
  "xHandle": "",
  "genres": [
    { "id": "doujin", "label": "同人", "service": "doujin", "floor": "digital_doujin" },
    { "id": "bl", "label": "らぶカル（BL）", "service": "doujin", "floor": "digital_doujin_bl" },
    { "id": "tl", "label": "らぶカル（TL）", "service": "doujin", "floor": "digital_doujin_tl" }
  ]
};
