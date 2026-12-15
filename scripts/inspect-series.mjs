// シリーズ情報がAPIから取れるかを調べる使い捨てスクリプト。確認後に削除する。
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const { dmm } = await import(pathToFileURL(resolve('config/site.mjs')).href);
const { DMM_API_ID, DMM_AFFILIATE_ID } = process.env;
const BASE = 'https://api.dmm.com/affiliate/v3';

const qs = new URLSearchParams({
  api_id: DMM_API_ID, affiliate_id: DMM_AFFILIATE_ID, output: 'json',
  site: dmm.site, service: dmm.genres[0].service, floor: dmm.genres[0].floor,
  sort: 'rank', hits: '30',
});
const r = await fetch(`${BASE}/ItemList?${qs}`);
const items = (await r.json()).result.items || [];

console.log('iteminfo のキー:', [...new Set(items.flatMap((i) => Object.keys(i.iteminfo || {})))].join(', '));
let withSeries = 0;
for (const it of items) {
  const s = it.iteminfo?.series;
  if (s && s.length) {
    withSeries++;
    if (withSeries <= 6) console.log(`  series: ${JSON.stringify(s)}  ← ${it.title.slice(0, 30)}`);
  }
}
console.log(`30件中 series が付いていたのは ${withSeries}件`);
