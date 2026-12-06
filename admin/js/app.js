import { html, render, useEffect, useReducer, useState } from './vendor/standalone.module.js';
import { store } from './store.js';
import { DEFAULT_SITE_NAME } from './seed.js';
import { Icon } from './icons.js';
import { Button, Tabs } from './ui.js';
import { LoginPage } from './pages/login.js';
import { AboutPage, ABOUT_TABS } from './pages/about.js';
import { ProjectList, ProjectEditor, PROJECT_TABS } from './pages/projects.js';
import { PortfolioPage, SitePage, PORTFOLIO_TABS, SITE_TABS } from './pages/portfolio-site.js';

// ---------- Router (hash) ----------
const parseHash = () => location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
function useRoute() {
  const [route, setRoute] = useState(parseHash());
  useEffect(() => {
    const on = () => setRoute(parseHash());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

const NAV = [
  { id: 'about', label: 'About', sub: 'Introduce', href: '#/about/hero' },
  { id: 'portfolio', label: 'Portfolio', sub: 'Gallery showcase', href: '#/portfolio/featured' },
  null, // vạch ngăn
  { id: 'projects', label: 'Project', sub: 'Case studies', href: '#/projects' },
  { id: 'blocks', label: 'Blocks', sub: 'Research blocks', href: '#/blocks' },
  { id: 'site', label: 'Site settings', sub: 'Contact, menu', href: '#/site/general' },
];

const Logo = () =>
  html`<span class="logo"><img src="assets/monogram.svg" alt="" class="logo-mono" /><img src="assets/wordmark.svg" alt="TM Studio" class="logo-word" /></span>`;

// Cùng quy tắc với website (assets/site/site.js · siteName): tab = "[Tên trang] · Tên website".
const siteName = (seo = {}) => seo.siteName?.trim() || DEFAULT_SITE_NAME;

/** Tab trình duyệt của CMS đi theo Site settings · SEO: tiêu đề "CMS · Tên website", favicon = favicon đã upload. */
function syncHead() {
  const seo = store.content.site?.seo || {};
  document.title = `CMS · ${siteName(seo)}`;
  const icon = document.head.querySelector('link[rel="icon"]');
  const href = seo.favicon ? store.imgUrl(seo.favicon) : 'assets/monogram.svg';
  if (icon && icon.getAttribute('href') !== href) {
    icon.setAttribute('href', href);
    // png/ico/svg tuỳ file upload — bỏ type để trình duyệt tự nhận
    if (seo.favicon) icon.removeAttribute('type');
    else icon.setAttribute('type', 'image/svg+xml');
  }
}

function Sidebar({ section }) {
  return html`<aside class="sidebar">
    <a class="brand" href="#/about/hero"><${Logo} /><span class="brand-host">CMS · ${siteName(store.content.site?.seo)}</span></a>
    <nav class="menu">
      ${NAV.map((n) =>
        !n
          ? html`<hr class="nav-sep" />`
          : html`<a class=${`nav-item ${section === n.id ? 'is-active' : ''}`} href=${n.href} aria-current=${section === n.id ? 'page' : undefined}>
              <span class="nav-text"><span>${n.label}</span><small>${n.sub}</small></span>
              ${n.id === 'projects' && html`<span class="badge">${store.projects.length}</span>`}
              ${store.content[n.id] && store.isDirty(n.id) && html`<span class="dirty-dot" title="Có thay đổi chưa lưu"></span>`}
            </a>`,
      )}
    </nav>
    <div class="sidebar-footer">
      <div class="user">
        ${store.user?.avatar_url && html`<img src=${store.user.avatar_url} alt="" />`}
        <div>
          <strong>GitHub</strong>
          <span>@${store.user?.login}</span>
        </div>
        <button type="button" class="link-btn" onClick=${() => store.logout()}>Đăng xuất</button>
      </div>
      <p>Đợi 1–2 phút mỗi lần nhấn “Lưu thay đổi”</p>
    </div>
  </aside>`;
}

function Topbar({ title }) {
  const dirty = store.isDirty();
  return html`<header class="topbar">
    <h1>${title}</h1>
    ${dirty && html`<span class="unsaved">Chưa lưu</span>`}
    <a class="btn btn-outline btn-md" href=${store.config.siteUrl} target="_blank" rel="noopener">Xem website</a>
    <${Button} onClick=${() => store.save()} disabled=${!dirty || store.saving}>${store.saving ? 'Đang lưu…' : 'Lưu thay đổi'}<//>
  </header>`;
}

const tabsFor = (list, base, active) => html`<${Tabs} items=${list.map((t) => ({ ...t, href: `${base}/${t.id}` }))} active=${active} />`;

function resolve(route) {
  const [section = 'about', a, b] = route;
  const pick = (list, id) => (list.find((t) => t.id === id && !t.disabled) || list[0]).id;
  switch (section) {
    case 'projects': {
      if (!a) return { section, title: 'Projects', body: html`<${ProjectList} />` };
      const p = store.project(a);
      if (!p)
        return { section, title: 'Không tìm thấy project', body: html`<p class="empty">Project “${a}” không tồn tại. <a href="#/projects">Về danh sách</a></p>` };
      const tab = pick(PROJECT_TABS, b);
      return {
        section,
        title: p.name || 'Project mới',
        tabs: tabsFor(PROJECT_TABS, `#/projects/${p.slug}`, tab),
        body: html`<${ProjectEditor} p=${p} tab=${tab} key=${p.slug + tab} />`,
      };
    }
    case 'portfolio': {
      const tab = pick(PORTFOLIO_TABS, a);
      return { section, title: 'Portfolio', tabs: tabsFor(PORTFOLIO_TABS, '#/portfolio', tab), body: html`<${PortfolioPage} />` };
    }
    case 'blocks':
      // Thiết kế trang Blocks chưa chốt: chỉ giữ chỗ cho mục menu.
      return { section, title: 'Research blocks', body: html`<p class="empty">Trang Research blocks sẽ làm khi có thiết kế.</p>` };
    case 'site': {
      const tab = pick(SITE_TABS, a);
      return { section, title: 'Site settings', tabs: tabsFor(SITE_TABS, '#/site', tab), body: html`<${SitePage} tab=${tab} key=${tab} />` };
    }
    default: {
      const tab = pick(ABOUT_TABS, a);
      return { section: 'about', title: 'About', tabs: tabsFor(ABOUT_TABS, '#/about', tab), body: html`<${AboutPage} tab=${tab} key=${tab} />` };
    }
  }
}

function Toast() {
  const t = store.toast;
  if (!t) return null;
  return html`<div class=${`toast toast-${t.kind}`} role="status" aria-live="polite">
    <span>${t.message}</span>
    <button type="button" aria-label="Đóng" onClick=${() => ((store.toast = null), store.emit())}>${Icon.close(16)}</button>
  </div>`;
}

function App() {
  const [, force] = useReducer((x) => x + 1, 0);
  useEffect(() => {
    const unsubscribe = store.subscribe(force);
    force(); // bắt kịp các thay đổi xảy ra trước khi subscribe
    return unsubscribe;
  }, []);
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault();
        store.save();
      }
    };
    const onLeave = (e) => {
      if (store.status === 'ready' && store.isDirty()) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('beforeunload', onLeave);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('beforeunload', onLeave);
    };
  }, []);
  const route = useRoute();
  useEffect(syncHead); // chạy sau mỗi render: cập nhật ngay khi sửa SEO title / favicon

  useEffect(() => {
    document.querySelector('.main')?.scrollTo(0, 0);
  }, [route.join('/')]);

  if (store.status === 'boot' || store.status === 'loading')
    return html`<div class="splash"><${Logo} /><p>Đang tải dữ liệu từ GitHub…</p></div><${Toast} />`;
  if (store.status === 'login') return html`<${LoginPage} /><${Toast} />`;

  const view = resolve(route);
  return html`<div class="shell">
    <${Sidebar} section=${view.section} />
    <div class="main">
      <${Topbar} title=${view.title} />
      ${view.tabs}
      ${store.missing?.length > 0 &&
      html`<div class="notice">
        Repo chưa có ${store.missing.map((k) => html`<code>${store.filePath(k)}</code> `)}— đang dùng dữ liệu mẫu. Bấm
        <b>Save</b> để tạo.
      </div>`}
      ${store.legacy?.length > 0 &&
      html`<div class="notice">
        Đang đọc dữ liệu từ ${store.legacy.map((k) => html`<code>${store.defaultPath(k)}</code> `)}(file đi kèm code). Kiểm tra lại nội dung rồi bấm
        <b>Save</b> một lần để chuyển sang <code>${store.config.dataDir}/</code> — từ đó upload code mới sẽ không ghi đè dữ liệu CMS.
      </div>`}
      <div class="body">${view.body}</div>
    </div>
  </div>
  <${Toast} />`;
}

render(html`<${App} />`, document.getElementById('app'));
store.boot();
