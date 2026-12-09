// Lõi dùng chung cho website public: đọc data/*.json (do CMS /admin ghi; fallback content/*.json), dựng header/footer.
// Không framework, không bước build — chạy thẳng trên GitHub Pages.

/** Gốc website, suy ra từ vị trí file này: /assets/site/site.js → / */
export const ROOT = new URL('../../', import.meta.url);

// Màu nền placeholder (màu trung bình trong tên file) chỉ dùng lúc ảnh đang tải:
// gỡ đi khi ảnh tải xong, nếu không ảnh PNG/WebP trong suốt (mockup điện thoại, laptop) bị lộ nền xám.
if (typeof document !== 'undefined')
  document.addEventListener(
    'load',
    (e) => {
      if (e.target instanceof HTMLImageElement && e.target.style.backgroundColor) e.target.style.backgroundColor = '';
    },
    true,
  );
const ASSETS = new URL('./img/', import.meta.url);
export const asset = (name) => new URL(name, ASSETS).href;

// ---------- HTML an toàn ----------
const RAW = Symbol('raw');
export const raw = (s) => ({ [RAW]: String(s) });
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ESC[c]);
const out = (v) => {
  if (v == null || v === false || v === true) return '';
  if (Array.isArray(v)) return v.map(out).join('');
  if (typeof v === 'object' && RAW in v) return v[RAW];
  return esc(v);
};
/** Tagged template: mọi giá trị chèn vào đều được escape, trừ html`` lồng nhau / raw(). */
export const html = (strings, ...values) =>
  raw(strings.reduce((acc, s, i) => acc + s + (i < values.length ? out(values[i]) : ''), ''));
export const render = (el, tpl) => (el.innerHTML = out(tpl));
/** html`` → chuỗi HTML (để ghép với module trả về chuỗi, vd research-blocks.js). */
export const toHTML = (tpl) => out(tpl);

// ---------- URL ----------
/** Đường dẫn trong repo ("assets/uploads/…") → URL đầy đủ. Giữ nguyên http(s)/data. */
export const media = (path) => {
  if (!path) return '';
  if (/^(https?:|data:)/i.test(path)) return path;
  return new URL(String(path).replace(/^\/+/, ''), ROOT).href;
};
/** Link do CMS nhập: chặn javascript:, đường dẫn tương đối tính từ gốc website. */
export const href = (url) => {
  const u = String(url || '').trim();
  if (!u) return '';
  if (/^(javascript|vbscript|data):/i.test(u)) return '';
  if (/^([a-z][a-z0-9+.-]*:|#|\/\/)/i.test(u)) return u;
  if (u.startsWith('/')) return new URL(u.slice(1), ROOT).href;
  return new URL(u, ROOT).href;
};
export const isExternal = (url) => /^https?:/i.test(url) && !String(url).startsWith(ROOT.origin);
export const extAttrs = (url) => (isExternal(url) ? raw(' target="_blank" rel="noopener"') : '');
export const ensureHttps = (u) => (!u ? '' : /^[a-z]+:/i.test(u) ? u : `https://${u.replace(/^\/+/, '')}`);

export const PAGES = { about: ROOT.href, portfolio: new URL('portfolio/', ROOT).href };
export const projectUrl = (slug) => new URL(`portfolio/${encodeURIComponent(slug)}/`, ROOT).href;
/** URL + attrs cho link tới 1 project: bật `external` và có `link` thì mở link ngoài (tab mới), ngược lại vào trang chi tiết. */
export const projectHref = (p) => {
  const ext = p?.external ? href(p.link) : '';
  const url = ext || projectUrl(p.slug);
  return { url, attrs: ext ? extAttrs(ext) : '' };
};

// ---------- Dữ liệu ----------
// Ưu tiên data/ (CMS ghi, không nằm trong folder code) → fallback content/ (mặc định đi kèm code).
const fetchJSON = (path) =>
  fetch(new URL(path, ROOT), { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
const getJSON = async (name) => {
  const data = (await fetchJSON(`data/${name}.json`)) || (await fetchJSON(`content/${name}.json`));
  if (!data) throw new Error(`Không tải được data/${name}.json hoặc content/${name}.json`);
  return data;
};

/** Tải các file content cần cho trang. Trả về { site, about, portfolio, projects } (tuỳ yêu cầu). */
export async function loadContent(names) {
  const list = await Promise.all(names.map(getJSON));
  const data = Object.fromEntries(names.map((n, i) => [n, list[i]]));
  if (data.projects) data.projects = data.projects.items || [];
  return data;
}
export const findProject = (projects, slug) => projects.find((p) => p.slug === slug);

// ---------- Ảnh responsive ----------
// CMS (/admin/js/image.js) tạo nhiều bản cho mỗi ảnh và ghi thông tin vào tên file:
//   hero-xxx.2400x1024.f2efe9.webp (bản lớn nhất) + hero-xxx.2400x1024.f2efe9.w480|w960|w1440|w1920.webp
// Ảnh cũ (tên thường) vẫn hiển thị như trước.
const STEPS = [480, 960, 1440, 1920];
const RESPONSIVE_RE = /\.(\d+)x(\d+)\.([0-9a-f]{6})\.(webp|jpg|png)$/i;

/** Thuộc tính src/srcset/sizes/style cho <img>. sizes: bề rộng hiển thị (CSS sizes). */
export const imgAttrs = (path, sizes = '100vw') => {
  const m = String(path || '').match(RESPONSIVE_RE);
  if (!m) return html`src="${media(path)}"`;
  const [, W, H, hex, ext] = m;
  const base = path.slice(0, -ext.length - 1);
  const srcset = [...STEPS.filter((w) => w < W * 0.85).map((w) => `${media(`${base}.w${w}.${ext}`)} ${w}w`), `${media(path)} ${W}w`];
  return html`src="${media(path)}" srcset="${srcset.join(', ')}" sizes="${sizes}" style="${`aspect-ratio:${W}/${H};background-color:#${hex}`}"`;
};

// ---------- Mảnh UI dùng chung ----------
export const Img = (src, { alt = '', cls = 'cover-img', label = '', eager = false, sizes } = {}) =>
  src
    ? html`<img class="${cls}" ${imgAttrs(src, sizes)} alt="${alt}" loading="${eager ? 'eager' : 'lazy'}"${raw(eager ? ' fetchpriority="high"' : '')} decoding="async" />`
    : html`<div class="${`ph ${cls}`}" role="img" aria-label="${alt || label}">${label}</div>`;

export const Lines = (text = '') =>
  String(text)
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => html`<p>${l}</p>`);

export const Tags = (items = [], cls = 'tag') =>
  items.filter(Boolean).length ? html`<div class="row-8">${items.filter(Boolean).map((t) => html`<span class="${cls}">${t}</span>`)}</div>` : '';

export const Button = ({ label, url, variant = 'primary', size = 'lg', icon = '' }) => {
  const link = href(url);
  if (!label) return '';
  const cls = `btn btn--${variant}${size === 'md' ? '' : ` btn--${size}`}`;
  return link
    ? html`<a class="${cls}" href="${link}"${extAttrs(link)}>${label}${icon}</a>`
    : html`<span class="${cls}">${label}${icon}</span>`;
};

/** Card project. layout: 'v' (ảnh trên) | 'h' (ảnh trái, dùng cho Next project) */
export const ProjectCard = (p, layout = 'v') =>
  p
    ? html`<article class="${`p-card${layout === 'h' ? ' p-card--h' : ''}`}">
        <div class="p-card__media">${Img(p.cover, { label: '', sizes: '(max-width: 767px) 100vw, 600px' })}</div>
        <div class="p-card__body">
          ${p.category && html`<p class="p-card__eyebrow">${p.category}</p>`}
          <h3 class="p-card__title"><a href="${projectHref(p).url}"${projectHref(p).attrs}>${p.name}</a></h3>
          ${p.summary && html`<p class="p-card__desc">${p.summary}</p>`}
        </div>
      </article>`
    : '';

// ---------- Header / Footer ----------
const ICON_MENU = raw(
  '<svg class="i-menu" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
);
const ICON_CLOSE = raw(
  '<svg class="i-close" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
);

const menuUrl = (name) => {
  const key = String(name).trim().toLowerCase();
  if (PAGES[key]) return PAGES[key];
  return new URL(`${key.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}/`, ROOT).href;
};

function Header(g, current) {
  const items = (g.menu || []).map((name) => ({ name, url: menuUrl(name), active: name.toLowerCase() === current }));
  const logo = html`<a class="logo" href="${PAGES.about}" aria-label="TM Studio — About">
    <img class="logo-mono" src="${asset('monogram.svg')}" alt="" />
    <img class="logo-word" src="${asset('wordmark.svg')}" alt="" />
  </a>`;
  const cv = g.cvUrl && g.headerButton ? Button({ label: g.headerButton, url: g.cvUrl, size: 'md' }) : '';
  return html`<header class="site-header wrap">
      ${logo}
      <nav class="site-nav" aria-label="Main">
        ${items.map(
          (i) =>
            html`<a class="${`btn ${i.active ? 'btn--secondary' : 'btn--ghost'}`}" href="${i.url}" ${i.active ? raw('aria-current="page"') : ''}>${i.name}</a>`,
        )}
      </nav>
      ${cv}
      <button class="menu-btn" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="mobile-menu">
        ${ICON_MENU}${ICON_CLOSE}
      </button>
    </header>
    <nav class="mobile-menu" id="mobile-menu" aria-label="Menu">
      ${items.map((i) => html`<a class="m-link" href="${i.url}" ${i.active ? raw('aria-current="page"') : ''}>${i.name}</a>`)}
      ${g.cvUrl && g.headerButton ? Button({ label: g.headerButton, url: g.cvUrl }) : ''}
    </nav>`;
}

function Footer(g) {
  // mailto: không làm gì nếu máy không có app mail → mở Gmail soạn thư (giống nút "Get in touch"/"Email me").
  const email = String(g.email || '').trim().replace(/^mailto:/i, '');
  const mail = !email
    ? ''
    : /^https?:/i.test(email)
      ? email
      : `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}`;
  const li = ensureHttps(g.linkedin);
  return html`<footer class="site-footer wrap">
    <p>${g.copyright}</p>
    <nav aria-label="Contact">
      ${mail && html`<a href="${mail}" target="_blank" rel="noopener">Email</a>`}
      ${li && html`<a href="${li}" target="_blank" rel="noopener">LinkedIn</a>`}
    </nav>
  </footer>`;
}

function wireMenu() {
  const btn = document.querySelector('.menu-btn');
  if (!btn) return;
  const set = (open) => {
    document.body.classList.toggle('menu-open', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  btn.addEventListener('click', () => set(!document.body.classList.contains('menu-open')));
  document.addEventListener('keydown', (e) => e.key === 'Escape' && set(false));
  document.querySelectorAll('.mobile-menu a').forEach((a) => a.addEventListener('click', () => set(false)));
  matchMedia('(min-width: 768px)').addEventListener('change', (e) => e.matches && set(false));
}

/** Tên website (Site settings · SEO · Tên website) — đuôi chung của mọi tiêu đề tab. CMS dùng cùng quy tắc. */
export const siteName = (seo = {}) => seo.siteName?.trim() || "Tommiez's Portfolio";

/** Tiêu đề tab mọi trang: "[Tên trang] · Tên website". */
function setMeta(seo = {}, page, isHome) {
  document.title = `${page} · ${siteName(seo)}`;
  const set = (sel, attr, val) => {
    if (!val) return;
    let m = document.head.querySelector(sel);
    if (!m) {
      m = document.createElement('meta');
      const [k, v] = sel.match(/\[(\w+)="([^"]+)"\]/).slice(1);
      m.setAttribute(k, v);
      document.head.appendChild(m);
    }
    m.setAttribute(attr, val);
  };
  set('meta[name="description"]', 'content', seo.description);
  // Thẻ chia sẻ trang chủ dùng SEO title (khớp ô xem trước trong CMS); trang con dùng tiêu đề tab.
  set('meta[property="og:title"]', 'content', isHome ? seo.title || document.title : document.title);
  set('meta[property="og:description"]', 'content', seo.description);
  if (seo.ogImage) set('meta[property="og:image"]', 'content', media(seo.ogImage));
  const icon = document.head.querySelector('link[rel="icon"]');
  if (icon) icon.href = seo.favicon ? media(seo.favicon) : asset('monogram.svg');
  if (seo.appIcon) {
    let touch = document.head.querySelector('link[rel="apple-touch-icon"]');
    if (!touch) {
      touch = document.createElement('link');
      touch.rel = 'apple-touch-icon';
      document.head.appendChild(touch);
    }
    touch.href = media(seo.appIcon);
  }
}

/**
 * Dựng 1 trang: tải content, vẽ header + main + footer.
 * @param {{ page: 'about'|'portfolio', needs: string[], main: (data) => ({ body, title?, theme? }) }} opts
 */
export async function mount({ page, needs, main }) {
  const app = document.getElementById('app');
  render(app, html`<div class="page-state" role="status"><div class="spinner"></div></div>`);
  let data;
  try {
    // About luôn được tải: link nút header (Download CV) = About · Hero · nút chính
    data = await loadContent(['site', 'about', ...needs.filter((n) => n !== 'site' && n !== 'about')]);
  } catch (err) {
    console.error(err);
    render(app, html`<div class="page-state"><p>Couldn’t load this page. Please try again later.</p></div>`);
    return;
  }
  const g = { ...(data.site.general || {}) };
  g.cvUrl = g.cv || data.about?.hero?.primary?.href || '';
  const result = main(data);
  render(
    app,
    html`${Header(g, page)}
      <main id="main" ${result.theme ? raw(`data-theme="${esc(result.theme)}"`) : ''}>${result.body}</main>
      ${Footer(g)}`,
  );
  setMeta(data.site.seo, result.title, page === 'about'); // result.title = tên trang (không kèm brand)
  wireMenu();
  result.after?.();
}
