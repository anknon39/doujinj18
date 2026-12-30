// 全ページ共通の検索窓。結果は /works/search/ で出す。
export default function HeaderSearch() {
  return (
    <form action="/works/search/" method="get" role="search" className="hsearch">
      <input type="search" name="q" aria-label="作品を探す" placeholder="タイトル・サークル名で探す" />
      <button type="submit">検索</button>
    </form>
  );
}
