// Trang Portfolio · Overview — dữ liệu: content/portfolio.json + projects.json.
import { mount, html, asset, href, media, extAttrs, ProjectCard, findProject } from './site.js';

const Head = (title, description, tag = 'h2', cls = 'h2', descCls = 'body-lg') => html`<header class="stack-12">
  ${tag === 'h1' ? html`<h1 class="${cls}">${title}</h1>` : html`<h2 class="${cls}">${title}</h2>`}
  ${description && html`<p class="${`${descCls} c-supporting measure`}">${description}</p>`}
</header>`;

const Grid = (slugs = [], projects) => {
  const items = slugs.map((s) => findProject(projects, s)).filter(Boolean);
  return items.length ? html`<div class="p-grid">${items.map((p) => ProjectCard(p))}</div>` : '';
};

const ProjectSection = (d, projects) =>
  d?.projects?.length
    ? html`<section class="stack-32">${Head(d.title, d.description)}${Grid(d.projects, projects)}</section>`
    : '';

// ---- Banner TM's System: CMS có ảnh thì dùng ảnh, chưa có thì dựng bằng code theo thiết kế ----
const SWATCHES = ['#fef6d3', '#fdcb47', '#e2b038', '#be8c27', '#684000'];
const LEADERS = [
  { top: 100, left: 492.4, w: 10.8, num: '03  SEMANTIC', token: 'background/interactive/default' },
  { top: 210, left: 422.4, w: 80.8, num: '02  BRAND', token: 'color/primary/500' },
  { top: 320, left: 352.4, w: 150.8, num: '01  PRIMITIVES', token: 'color/yellow/500' },
];

const BannerArt = () => html`<div class="tm-art" aria-hidden="true">
  <div class="tm-planes">
    <div class="plane plane--1"><div class="plane__face">
      ${SWATCHES.map((c, i) => html`<span class="swatch" style="${`top:${24 + i * 32}px;background:${c}`}"></span>`)}
    </div></div>
    <div class="plane plane--2"><div class="plane__face">
      <img class="plane__dot" src="${asset('banner-primary.svg')}" alt="" />
      <span class="plane__aa display-md">Aa</span>
    </div></div>
    <div class="plane plane--3"><div class="plane__face">
      <div class="plane__ui">
        <span class="btn btn--primary">Explore</span>
        <span class="badge badge--brand badge--dot">Brand</span>
        <span class="tag">semantic</span>
      </div>
    </div></div>
  </div>
  ${LEADERS.map(
    (l) => html`<span class="leader" style="${`left:${l.left - 3}px;top:${l.top}px;width:${l.w + 3}px`}"></span>
      <img class="leader-node" src="${asset('banner-node.svg')}" alt="" style="${`left:${l.left - 3}px;top:${l.top - 2.5}px`}" />
      <span class="leader-label" style="${`top:${l.top - 10}px`}"><b>${l.num}</b><span>${l.token}</span></span>`,
  )}
</div>`;

function Banner(b = {}) {
  const link = href(b.link);
  if (b.imageDesktop || b.imageMobile) {
    const d = b.imageDesktop || b.imageMobile;
    const m = b.imageMobile || b.imageDesktop;
    const imgs = html`<img class="only-desktop" src="${media(d)}" alt="TM's System — AI legible design system" loading="lazy" />
      <img class="only-mobile" src="${media(m)}" alt="TM's System — AI legible design system" loading="lazy" />`;
    return link ? html`<a class="banner-img" href="${link}"${extAttrs(link)}>${imgs}</a>` : html`<div class="banner-img">${imgs}</div>`;
  }
  return html`<section class="tm-banner" aria-labelledby="tm-system-title">
    <img class="tm-banner__glow" src="${asset('banner-glow.svg')}" alt="" aria-hidden="true" />
    <div class="tm-banner__copy">
      <span class="badge badge--dot">AI Legible Design System</span>
      <h2 class="display-md" id="tm-system-title">TM’s System</h2>
      <p class="body-lg">
        The design system behind every project on this page built so designers and AI agents can both read it. Tokens are
        layered Primitives → Brand → Semantic and named by usage, and every component is documented in English and Vietnamese.
      </p>
      ${link && html`<a class="btn btn--lg btn--inverse" href="${link}"${extAttrs(link)}>Explore the system</a>`}
    </div>
    ${BannerArt()}
    <div class="tm-chip"><img src="${asset('sparkle.svg')}" alt="" />AI agent reads the same names</div>
  </section>`;
}

mount({
  page: 'portfolio',
  needs: ['portfolio', 'projects'],
  main: ({ portfolio: d, projects, site }) => ({
    title: `${d.intro?.title || 'Portfolio'} · ${(site.seo?.title || '').split('·')[0].trim() || 'TM Studio'}`,
    body: html`<div class="pf wrap">
      <section class="stack-12">
        <h1 class="h1">${d.intro?.title}</h1>
        ${d.intro?.description && html`<p class="body-xl c-supporting measure">${d.intro.description}</p>`}
        ${d.intro?.note && html`<p class="body-sm c-hint measure">${d.intro.note}</p>`}
      </section>
      ${ProjectSection(d.featured, projects)}
      ${d.banner?.show !== false && Banner(d.banner)}
      ${ProjectSection(d.more, projects)}
    </div>`,
  }),
});
