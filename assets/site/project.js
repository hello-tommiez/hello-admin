// Trang Portfolio · Project detail — dữ liệu: 1 mục trong content/projects.json.
// URL: /portfolio/<slug>/ (qua 404.html trên GitHub Pages) hoặc /portfolio/project/?p=<slug>
import { mount, html, raw, toHTML, Img, Tags, ProjectCard, PAGES, href, extAttrs, findProject, ROOT } from './site.js';
import { renderBlocks } from './research-blocks.js';

// Style của Research blocks (file riêng, dùng chung với preview CMS) — nạp từ đây để không phải sửa các file HTML.
if (!document.querySelector('link[data-rb]')) {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('./research-blocks.css', import.meta.url).href });
  link.dataset.rb = '';
  document.head.appendChild(link);
}

function currentSlug() {
  const q = new URLSearchParams(location.search).get('p');
  if (q) return q;
  const rel = decodeURIComponent(location.pathname.slice(ROOT.pathname.length));
  const m = rel.match(/^portfolio\/([^/]+)\/?$/);
  return m && m[1] !== 'project' ? m[1] : '';
}

const Badge = (label, dot = false) => (label ? html`<span class="${`badge badge--project${dot ? ' badge--dot' : ''}`}">${label}</span>` : '');
const has = (v) => (Array.isArray(v) ? v.some(Boolean) : Boolean(v && String(v).trim()));

// ---------- General ----------
const Hero = (p) => {
  const facts = [
    ['Company', p.company],
    ['Role', p.role],
    ['Timeline', p.timeline],
    ['Tools', p.tools],
  ].filter(([, v]) => has(v));
  const link = href(p.link);
  return html`<section class="case-hero">
    <a class="link-btn" href="${PAGES.portfolio}">All projects</a>
    <div class="case-title-row">
      <div class="case-title">
        ${Badge(p.eyebrow, true)}
        <h1 class="display-sm">${p.name}</h1>
        ${p.summary && html`<p class="body-xl c-supporting">${p.summary}</p>`}
        ${link && html`<a class="btn btn--outline" href="${link}"${extAttrs(link)}>Visit project ↗</a>`}
      </div>
      ${facts.length ? html`<dl class="facts">${facts.map(([k, v]) => html`<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl>` : ''}
    </div>
    ${has(p.heroDesktop) || has(p.heroMobile)
      ? html`<div class="case-cover">
          ${Img(p.heroDesktop || p.heroMobile, { alt: p.name, cls: 'cover-img only-desktop', eager: true, sizes: '(max-width: 1279px) 100vw, 1200px' })}
          ${Img(p.heroMobile || p.heroDesktop, { alt: p.name, cls: 'cover-img only-mobile', eager: true, sizes: '100vw' })}
        </div>`
      : ''}
  </section>`;
};

const HowItWorks = ({ title, steps = [] }) => {
  const list = steps.filter((s) => has(s.name) || has(s.description));
  if (!list.length) return '';
  return html`<section class="stack-32">
    ${title && html`<h2 class="h2">${title}</h2>`}
    <ol class="steps" role="list" style="list-style:none;margin:0;padding:0">
      ${list.map(
        (s, i) => html`<li class="${`step${i === list.length - 1 ? ' is-last' : ''}`}">
          <small>${String(i + 1).padStart(2, '0')}</small>
          <strong>${s.name}</strong>
          ${s.description && html`<span>${s.description}</span>`}
        </li>`,
      )}
    </ol>
  </section>`;
};

const Brief = (b = {}) => {
  const showBrief = has(b.text) || has(b.audience);
  const showChallenge = has(b.challengeStat) || has(b.challengeText);
  if (!showBrief && !showChallenge) return '';
  const steps = (b.challengeSteps || []).filter(has);
  return html`<section class="bento">
    ${showBrief &&
    html`<div class="tile tile--section">
      <div class="tile__top">${Badge('The brief')}<p class="h1">${b.text}</p></div>
      ${Tags(b.audience, 'badge')}
    </div>`}
    ${showChallenge &&
    html`<div class="tile tile--dark">
      <div class="tile__top">
        ${Badge('Challenge')}
        ${b.challengeStat && html`<p class="display-md">${b.challengeStat}</p>`}
        ${b.challengeText && html`<p class="body-lg">${b.challengeText}</p>`}
      </div>
      ${steps.length
        ? html`<div class="clips">
            ${steps.map(
              (s, i) => html`${i > 0 ? html`<span class="badge badge--sm badge--project badge--dot" aria-hidden="true">✓</span>` : ''}
                <span class="clip">${s}</span>`,
            )}
          </div>`
        : ''}
    </div>`}
  </section>`;
};

// ---------- Gallery (hàng ảnh dùng chung cho Research & Demo) ----------
const TEMPLATES = new Set(['1', '2', '2-1', '1-2', '3']);
// Bề rộng ô lớn nhất theo template (khung nội dung 1200px) — để srcset chọn đúng bản ảnh.
const CELL_SIZES = {
  1: '(max-width: 1023px) 100vw, 1200px',
  2: '(max-width: 1023px) 100vw, 600px',
  '2-1': '(max-width: 1023px) 100vw, 800px',
  '1-2': '(max-width: 1023px) 100vw, 800px',
  3: '(max-width: 1023px) 100vw, 400px',
};
// Hàng demo = Kind × UI (Figma: Spec · Demo row). Hàng cũ chỉ có template/device thì suy ra.
const DEMO_KIND = { 1: 'equal', 2: 'equal', '2-1': 'split', '1-2': 'split', 3: 'three' };
const DEMO_TPL = { equal: '2', split: '2-1', three: '3' };
const DEMO_COLS = { equal: 2, split: 2, three: 3 };
const demoClass = (r) => {
  const kind = DEMO_COLS[r.kind] ? r.kind : DEMO_KIND[r.template] || 'equal';
  const ui = r.ui === 'mobile' || r.ui === 'desktop' ? r.ui : r.device === 'mobile' ? 'mobile' : 'desktop';
  return { t: DEMO_TPL[kind], cols: DEMO_COLS[kind], cls: `g-row g-row--spec g-row--${kind}-${ui} g-row--${ui === 'mobile' ? 'mobile' : 'flush'}` };
};

const Gallery = (rows = [], demo = false) => {
  const list = rows.filter((r) => r.cells?.length);
  if (!list.length) return '';
  return html`<div class="gallery">
    ${list.map((r) => {
      const d = demo ? demoClass(r) : null;
      const t = d ? d.t : TEMPLATES.has(r.template) ? r.template : '2';
      const cells = d ? r.cells.slice(0, d.cols) : r.cells;
      return html`<div class="${d ? d.cls : `g-row g-row--${t}${r.device === 'mobile' ? ' g-row--mobile' : ''}`}">
        ${cells.map(
          (c) => html`<figure class="g-cell">
            ${c.caption && html`<figcaption class="badge">${c.caption}</figcaption>`}
            <div class="g-media">${Img(c.image, { alt: c.caption, cls: '', label: '', sizes: CELL_SIZES[t] })}</div>
          </figure>`,
        )}
      </div>`;
    })}
  </div>`;
};

const Heading = (badge, title, tags) => html`<header class="stack-16">
  ${Badge(badge)}
  ${title && html`<h2 class="display-sm measure">${title}</h2>`}
  ${Tags(tags, 'badge')}
</header>`;

const Research = (r = {}) => {
  if (!r.enabled) return '';
  const stats = (r.stats || []).filter((s) => has(s.value));
  const blockImg = (path, alt) => toHTML(Img(path, { alt, cls: '', sizes: '(max-width: 767px) 100vw, 1136px' }));
  return html`<section class="stack-32" id="research">
    ${Heading(r.badge, r.title, r.methods)}
    ${stats.length
      ? html`<div class="stats">
          ${stats.map((s) => {
            const link = href(s.link);
            return html`<div class="stat">
              <div class="stat__content">
                <strong class="display-md">${s.value}</strong>
                ${s.description && html`<p class="body-lg">${s.description}</p>`}
              </div>
              ${link
                ? html`<a class="stat__source" href="${link}"${extAttrs(link)}>${s.source || 'Source'}</a>`
                : s.source && html`<small class="stat__source">${s.source}</small>`}
            </div>`;
          })}
        </div>`
      : ''}
    ${raw(renderBlocks(r.blocks, blockImg))}
    ${Gallery(r.rows)}
  </section>`;
};

const DemoSection = (s) =>
  has(s.title) || s.rows?.length
    ? html`<section class="stack-16">${Heading(s.badge, s.title, s.tags)}${Gallery(s.rows, true)}</section>`
    : '';

const Outcome = (o = {}) =>
  has(o.title) || has(o.description)
    ? html`<section class="${`outcome${o.image ? '' : ' outcome--solo'}`}">
        <div class="outcome__text">
          ${o.badge && html`<span class="badge">${o.badge}</span>`}
          ${o.title && html`<h2 class="display-sm">${o.title}</h2>`}
          ${o.description && html`<p class="body-lg">${o.description}</p>`}
        </div>
        ${o.image ? html`<div class="outcome__media">${Img(o.image, { alt: o.title, cls: '', sizes: '(max-width: 1279px) 100vw, 640px' })}</div>` : ''}
      </section>`
    : '';

// ---------- Next project ----------
/** 2 project kế tiếp theo thứ tự trên trang Portfolio (featured → more), quay vòng. */
function nextProjects(slug, portfolio, projects) {
  const order = [...(portfolio.featured?.projects || []), ...(portfolio.more?.projects || [])].filter(
    (s, i, a) => a.indexOf(s) === i && findProject(projects, s),
  );
  if (!order.includes(slug)) order.push(...projects.map((p) => p.slug).filter((s) => !order.includes(s)));
  const i = order.indexOf(slug);
  const picks = [];
  for (let k = 1; k < order.length && picks.length < 2; k++) picks.push(order[(i + k) % order.length]);
  return picks.map((s) => findProject(projects, s)).filter(Boolean);
}

const Next = (list) => html`<section class="next wrap" aria-labelledby="next-title">
  <div class="next__head">
    <h2 class="h3" id="next-title">Next project</h2>
    <a class="btn btn--outline" href="${PAGES.portfolio}">Back to all work</a>
  </div>
  ${list.length ? html`<div class="next__cards">${list.map((p) => ProjectCard(p, 'h'))}</div>` : ''}
</section>`;

const NotFound = () => html`<div class="page-state wrap">
  <h1 class="h2" style="color:var(--text-default)">Page not found</h1>
  <p>This page doesn’t exist or has moved.</p>
  <a class="btn btn--primary" href="${PAGES.portfolio}">See all projects</a>
</div>`;

mount({
  page: 'portfolio',
  needs: ['projects', 'portfolio'],
  main: ({ projects, portfolio }) => {
    const p = findProject(projects, currentSlug());
    if (!p) return { body: NotFound(), title: 'Not found' };
    // Bật "Mở link ngoài" + có Link ngoài → trang chi tiết không có nội dung: chuyển thẳng sang link ngoài.
    const ext = p.external ? href(p.link) : '';
    if (ext) {
      location.replace(ext);
      return {
        title: p.name,
        body: html`<div class="page-state wrap" role="status">
          <div class="spinner"></div>
          <p>Opening <a href="${ext}">${p.name}</a>…</p>
        </div>`,
      };
    }
    return {
      theme: p.color || 'yellow',
      title: p.name,
      body: html`<article class="case wrap">
          ${Hero(p)}
          ${HowItWorks(p.howItWorks || {})}
          ${Brief(p.brief)}
          ${Research(p.research)}
          ${(p.demo?.sections || []).map(DemoSection)}
          ${Outcome(p.demo?.outcome)}
        </article>
        ${Next(nextProjects(p.slug, portfolio, projects))}`,
    };
  },
});
