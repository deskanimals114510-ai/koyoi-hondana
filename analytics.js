// GA4計測(共有スニペット)。ローカル開発サーバーからのアクセスは除外し、本番GA4へのダミーpageview記録を防ぐ。
// GA4プロパティ「診断ツール群」(549448334)のウェブストリーム「こよいの本棚」(16177581921、2026-10-22作成)。
(function () {
  const GA_MEASUREMENT_ID = 'G-GJ0YNDQ0MJ';
  const isLocalDev = ['localhost', '127.0.0.1', '[::1]', ''].includes(location.hostname);
  if (!GA_MEASUREMENT_ID || isLocalDev) return;
  const gaScript = document.createElement('script');
  gaScript.async = true;
  gaScript.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
  document.head.appendChild(gaScript);
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function gtag() { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', GA_MEASUREMENT_ID, { page_location: location.href });

  // ページのどこのAmazonリンクか(top=冒頭の一覧、pick=紹介のボタン、more=ほかにも、ku=Kindle+、other=元の作品など)
  function placementOf(a) {
    if (a.dataset.kind === 'ku') return 'ku';
    if (a.closest('.toc, .erabi')) return 'top';
    if (a.closest('.pick')) return 'pick';
    return a.closest('.also, .more, [aria-labelledby="also-h"]') ? 'more' : 'other';
  }

  // 外部リンクのクリックを計測。Amazonはamazon_click(どの本・どのページから・KU案内か)で分けて数える。
  // 全リンクのtagがtinywonders-22で共通のため、Amazon側のレポートだけではページ単位の効果が分からない。
  // 中ボタンで新しいタブに開いた分も数えるため、auxclickも同じ処理で拾う
  function onLinkClick(e) {
    const a = e.target.closest('a[href]');
    if (!a) return;
    let url;
    try { url = new URL(a.getAttribute('href'), location.href); } catch (err) { return; }
    if (url.hostname === location.hostname) return;
    const linkText = (a.textContent || '').trim().slice(0, 100);
    if (/(^|\.)amazon\.co\.jp$/.test(url.hostname)) {
      window.gtag('event', 'amazon_click', {
        link_url: url.href,
        link_text: linkText,
        page_path: location.pathname,
        book_id: a.dataset.book || '',
        link_kind: a.dataset.kind || 'book',
        placement: placementOf(a)
      });
    } else {
      window.gtag('event', 'outbound_click', {
        link_url: url.href,
        link_domain: url.hostname,
        link_text: linkText
      });
    }
  }
  // Amazonのボタンが半分以上、1秒見えたら1回だけ送る(位置ごとに1ページ1回)
  if ('IntersectionObserver' in window) {
    const sent = {}, timers = new Map();
    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        const a = en.target, place = placementOf(a);
        clearTimeout(timers.get(a));
        if (en.intersectionRatio < 0.5 || sent[place]) return;  // isIntersectingは少し見えただけで真になるブラウザがあり得る
        timers.set(a, setTimeout(function () {
          if (sent[place] || document.visibilityState !== 'visible') return;
          sent[place] = true;
          window.gtag('event', 'amazon_view', { placement: place, page_path: location.pathname });
        }, 1000));
      });
    }, { threshold: 0.5 });
    document.querySelectorAll('a[href*="//www.amazon.co.jp/"]').forEach(function (a) { io.observe(a); });
  }
  document.addEventListener('click', onLinkClick, true);
  document.addEventListener('auxclick', function (e) { if (e.button === 1) onLinkClick(e); }, true);
})();
