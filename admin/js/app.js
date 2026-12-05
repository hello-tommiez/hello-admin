import { html, render, useEffect, useReducer, useState } from './vendor/standalone.module.js';
import { store } from './store.js';
import { Icon } from './icons.js';
import { Button, Tabs } from './ui.js';
import { LoginPage } from './pages/login.js';
import { AboutPage, ABOUT_TABS } from './pages/about.js';
import { ProjectList, ProjectEditor, PROJECT_TABS } from './pages/projects.js';
import { PortfolioPage, SitePage, MediaPage, PORTFOLIO_TABS, SITE_TABS } from './pages/portfolio-site.js';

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
  { id: 'about', label: 'About', sub: 'Giới thiệu', href: '#/about/hero' },
  { id: 'portfolio', label: 'Portfolio', sub: 'Gallery showcase', href: '#/portfolio/featured' },
  { id: 'projects', label: 'Project', sub: 'Case studies', href: '#/projects' },
  { id: 'media', label: 'Media', sub: 'Graphic show case', href: '#/media' },
  { id: 'site', label: 'Site settings', sub: 'Liên hệ, CV, menu', href: '#/site/general' },
];

const Logo = () =>
  html`<span class="logo"><img src="assets/monogram.svg" alt="" class="logo-mono" /><img src="assets/wordmark.svg" alt="TM Studio" class="logo-word" /></span>`;

function Sidebar({ section }) {
  const host = store.config.siteUrl.replace(/^https?:\/\//, '');
  return html`<aside class="sidebar">
    <a class="brand" href="#/about/hero"><${Logo} /><span class="brand-host">${host}</span></a>
    <nav class="menu">
      ${NAV.map(
        (n) => html`<a class=${`nav-item ${section === n.id ? 'is-active' : ''}`} href=${n.href} aria-current=${section === n.id ? 'page' : undefined}>
          <span class="nav-text"><span>${n.label}</span><small>${n.sub}</small></span>
          ${n.id === 'projects' && html`<span class="badge">${store.projects.length}</span>`}
          ${store.isDirty(n.id === 'site' ? 'site' : n.id) && html`<span class="dirty-dot" title="Có thay đổi chưa lưu"></span>`}
        </a>`,
      )}
    </nav>
    <div class="sidebar-footer">
      <div class="user">
        ${store.user?.avatar_url && html`<img src=${store.user.avatar_url} alt="" />`}
        <div>
          <strong>Đăng nhập bằng GitHub</strong>
          <span>@${store.user?.login}</span>
        </div>
        <button type="button" class="link-btn" onClick=${() => store.logout()}>Đăng xuất</button>
      </div>
      <p>Mỗi lần Save = 1 commit → site build lại ~1–2 phút</p>
    </div>
  </aside>`;
}

function Topbar({ crumbs, title }) {
  const dirty = store.isDirty();
  return html`<header class="topbar">
    <div class="topbar-title">
      <nav aria-label="Breadcrumb">
        <ol class="breadcrumb">
          ${crumbs.map(
            (c, i) => html`<li>
              ${i > 0 && html`<span aria-hidden="true" class="sep">/</span>`}
              ${i === crumbs.length - 1
                ? html`<span aria-current="page" class="current">${c.label}</span>`
                : c.href
                ? html`<a href=${c.href}>${c.label}</a>`
                : html`<span>${c.label}</span>`}
            </li>`,
          )}
        </ol>
      </nav>
      <h1>${title}</h1>
    </div>
    ${dirty && html`<span class="unsaved">Chưa lưu</span>`}
    <a class="btn btn-outline btn-md" href=${store.config.siteUrl} target="_blank" rel="noopener">Xem website</a>
    <${Button} onClick=${() => store.save()} disabled=${!dirty || store.saving}>${store.saving ? 'Đang lưu…' : 'Save'}<//>
  </header>`;
}

const tabsFor = (list, base) => list.map((t) => ({ ...t, href: `${base}/${t.id}` }));

function resolve(route) {
  const [section = 'about', a, b] = route;
  const pick = (list, id) => (list.find((t) => t.id === id && !t.disabled) || list[0]).id;
  switch (section) {
    case 'projects': {
      if (!a) return { section, title: 'Projects', crumbs: [{ label: 'CMS' }, { label: 'Projects' }], body: html`<${ProjectList} />` };
      const p = store.project(a);
      if (!p)
        return {
          section,
          title: 'Không tìm thấy project',
          crumbs: [{ label: 'CMS' }, { label: 'Projects', href: '#/projects' }, { label: a }],
          body: html`<p class="empty">Project “${a}” không tồn tại. <a href="#/projects">Về danh sách</a></p>`,
        };
      const tab = pick(PROJECT_TABS, b);
      return {
        section,
        title: p.name || 'Project mới',
        crumbs: [{ label: 'CMS' }, { label: 'Projects', href: '#/projects' }, { label: (p.name || p.slug).split(' - ')[0] }],
        tabs: html`<${Tabs} items=${tabsFor(PROJECT_TABS, `#/projects/${p.slug}`)} active=${tab} />`,
        body: html`<${ProjectEditor} p=${p} tab=${tab} key=${p.slug + tab} />`,
      };
    }
    case 'portfolio': {
      const tab = pick(PORTFOLIO_TABS, a);
      return {
        section,
        title: 'Portfolio',
        crumbs: [{ label: 'CMS' }, { label: 'Portfolio' }, { label: PORTFOLIO_TABS.find((t) => t.id === tab).label }],
        tabs: html`<${Tabs} items=${tabsFor(PORTFOLIO_TABS, '#/portfolio')} active=${tab} />`,
        body: html`<${PortfolioPage} />`,
      };
    }
    case 'media':
      return { section, title: 'Media', crumbs: [{ label: 'CMS' }, { label: 'Media' }], body: html`<${MediaPage} />` };
    case 'site': {
      const tab = pick(SITE_TABS, a);
      return {
        section,
        title: 'Site settings',
        crumbs: [{ label: 'CMS' }, { label: 'Site settings' }, { label: SITE_TABS.find((t) => t.id === tab).label }],
        tabs: html`<${Tabs} items=${tabsFor(SITE_TABS, '#/site')} active=${tab} />`,
        body: html`<${SitePage} tab=${tab} key=${tab} />`,
      };
    }
    default: {
      const tab = pick(ABOUT_TABS, a);
      return {
        section: 'about',
        title: 'About',
        crumbs: [{ label: 'CMS' }, { label: 'About' }, { label: ABOUT_TABS.find((t) => t.id === tab).label }],
        tabs: html`<${Tabs} items=${tabsFor(ABOUT_TABS, '#/about')} active=${tab} />`,
        body: html`<${AboutPage} tab=${tab} key=${tab} />`,
      };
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
      <${Topbar} crumbs=${view.crumbs} title=${view.title} />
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
