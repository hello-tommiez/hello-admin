// Thẻ SEO/chia sẻ tĩnh trong các file HTML của website.
// Zalo, Facebook, Messenger… KHÔNG chạy JavaScript khi tạo ô xem trước link: chúng chỉ đọc <head> tĩnh.
// Vì vậy mỗi lần Save "Site settings", CMS ghi lại khối giữa SEO:BEGIN … SEO:END trong các file dưới đây.
// Module thuần (không import gì) để dùng được cả trong trình duyệt lẫn Node.

export const SEO_BEGIN = '<!-- SEO:BEGIN · CMS tự cập nhật khi Save Site settings, đừng sửa tay -->';
export const SEO_END = '<!-- SEO:END -->';
const BLOCK = /[ \t]*<!-- SEO:BEGIN[\s\S]*?<!-- SEO:END -->/;

/** Các trang HTML public (đường dẫn trong repo). url = đường dẫn chuẩn của trang, bỏ trống nếu trang động. */
export const SEO_PAGES = [
  { path: 'index.html', page: 'About', home: true, url: '' },
  { path: 'portfolio/index.html', page: 'Portfolio', url: 'portfolio/' },
  { path: 'portfolio/project/index.html', page: 'Project' },
  { path: '404.html', page: 'Project' },
];

const esc = (s = '') =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Cùng quy tắc với website (assets/site/site.js). */
const siteName = (seo = {}) => seo.siteName?.trim() || "Tommiez's Portfolio";

/** Khối <head> cho 1 trang. siteUrl: URL gốc website, vd. https://hello-tommiez.github.io/hello-admin */
export function seoBlock(seo = {}, { page, home, url }, siteUrl, indent = '    ') {
  const base = siteUrl.replace(/\/+$/, '') + '/';
  const abs = (p) => (!p ? '' : /^(https?:)?\/\//.test(p) ? p : base + p.replace(/^\/+/, ''));
  const tabTitle = `${page} · ${siteName(seo)}`;
  // Trang chủ dùng SEO title (khớp ô xem trước trong CMS); trang con dùng tiêu đề tab.
  const shareTitle = home ? seo.title?.trim() || tabTitle : tabTitle;
  const desc = seo.description?.trim() || '';
  const image = abs(seo.ogImage);
  const icon = abs(seo.favicon) || abs('assets/site/img/monogram.svg');
  const iconType = /\.svg$/i.test(icon) ? 'image/svg+xml' : 'image/png';

  const lines = [
    SEO_BEGIN,
    `<title>${esc(tabTitle)}</title>`,
    desc && `<meta name="description" content="${esc(desc)}" />`,
    url != null && `<link rel="canonical" href="${esc(base + url)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${esc(siteName(seo))}" />`,
    `<meta property="og:title" content="${esc(shareTitle)}" />`,
    desc && `<meta property="og:description" content="${esc(desc)}" />`,
    url != null && `<meta property="og:url" content="${esc(base + url)}" />`,
    image && `<meta property="og:image" content="${esc(image)}" />`,
    image && `<meta property="og:image:alt" content="${esc(shareTitle)}" />`,
    `<meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}" />`,
    `<meta name="twitter:title" content="${esc(shareTitle)}" />`,
    desc && `<meta name="twitter:description" content="${esc(desc)}" />`,
    image && `<meta name="twitter:image" content="${esc(image)}" />`,
    `<link rel="icon" href="${esc(icon)}" type="${iconType}" />`,
    seo.appIcon && `<link rel="apple-touch-icon" href="${esc(abs(seo.appIcon))}" />`,
    SEO_END,
  ];
  return lines.filter(Boolean).map((l) => indent + l).join('\n');
}

/** Thay khối SEO trong 1 file HTML. Trả về null nếu file chưa có khối SEO:BEGIN … SEO:END. */
export function applySeo(htmlText, seo, pageDef, siteUrl) {
  const m = htmlText.match(BLOCK);
  if (!m) return null;
  const indent = m[0].match(/^[ \t]*/)[0];
  return htmlText.replace(BLOCK, () => seoBlock(seo, pageDef, siteUrl, indent));
}
