// Preview nháp: dựng lại các section của website từ dữ liệu đang sửa (chưa cần Save).
import { html, useState, useRef, useLayoutEffect } from './vendor/standalone.module.js';
import { store } from './store.js';
import { Segmented, Divider } from './ui.js';
import { PROJECT_COLORS, DEMO_KINDS, demoSpec } from './seed.js';
import { renderBlocks } from '../../assets/site/research-blocks.js';

const Img = ({ src, class: cls = '', label }) =>
  src
    ? html`<img class=${`pv-img ${cls}`} src=${store.imgUrl(src)} alt="" />`
    : html`<div class=${`pv-img pv-img-empty ${cls}`}>${label || ''}</div>`;

const Chips = ({ items = [] }) =>
  items.length ? html`<div class="pv-chips">${items.map((t) => html`<span>${t}</span>`)}</div>` : null;

const Lines = ({ text = '' }) =>
  text
    .split('\n')
    .filter((l) => l.trim())
    .map((l) => html`<p class="pv-line">${l}</p>`);

const colorOf = (id) => PROJECT_COLORS.find((c) => c.id === id) || PROJECT_COLORS[2];

// ---------- Research blocks (cùng markup + CSS với website, thu nhỏ bằng zoom) ----------
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const blockImg = (path, alt) =>
  `<img src="${store.imgUrl(path).replace(/[&<>"]/g, (c) => ESC[c])}" alt="${String(alt || '').replace(/[&<>"]/g, (c) => ESC[c])}" />`;
blockImg.placeholder = (label) => `<div class="rb-ia__ph">${label}</div>`;

/**
 * Dựng blocks ở kích thước thật (desktop 1200 · mobile 350) rồi thu nhỏ vừa khung.
 * width: cố định bề rộng (bỏ qua chế độ Desktop/Mobile của PreviewCard).
 */
export function BlocksPreview({ blocks, color = 'yellow', width }) {
  const ref = useRef(null);
  const [box, setBox] = useState({ w: width || 1200, z: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      const mobile = !width && el.closest('.pv')?.dataset.device === 'mobile';
      const w = width || (mobile ? 350 : 1200);
      // Làm tròn + bỏ qua khi không đổi: tránh render lại (và vòng lặp ResizeObserver) vì sai số lẻ pixel.
      if (!el.clientWidth) return; // đang ẩn (chưa có block) — đo lại khi hiện ra
      const z = Math.round((el.clientWidth / w) * 1e4) / 1e4;
      setBox((b) => (b.w === w && b.z === z ? b : { w, z }));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);
  const markup = renderBlocks(blocks, blockImg);
  // Luôn giữ khung (kể cả khi chưa có block) để ref + ResizeObserver được gắn ngay từ đầu:
  // nếu trả về null, thêm block sau đó sẽ không bao giờ đo lại → zoom kẹt ở 0.0001.
  return html`<div class="pv-blocks" ref=${ref} hidden=${!markup}>
    <div
      class="rb-scope"
      data-theme=${color}
      style=${{ width: `${box.w}px`, zoom: box.z || 0.0001 }}
      dangerouslySetInnerHTML=${{ __html: markup }}
    ></div>
  </div>`;
}

export function PreviewCard({ path, eyebrow, title = 'Preview', children, devices = true }) {
  const [device, setDevice] = useState('desktop');
  const url = eyebrow ?? `${store.config.siteUrl.replace(/^https?:\/\//, '')}/${path || ''}`;
  return html`<section class="card preview-card">
    <header class="card-header">
      <div>
        ${url && html`<p class="card-eyebrow">${url}</p>`}
        <h2 class="card-title">${title}</h2>
      </div>
    </header>
    ${devices &&
    html`<${Segmented}
      value=${device}
      onChange=${setDevice}
      options=${[
        { value: 'desktop', label: 'Desktop' },
        { value: 'mobile', label: 'Mobile' },
      ]}
    />`}
    <div class="pv-stage">
      <div class="pv" data-device=${device}>${children}</div>
    </div>
  </section>`;
}

// ---------- About ----------
export const HeroPreview = ({ hero }) => html`<div class="pv-section pv-hero">
  <div class="pv-hero-text">
    ${hero.showBadge && hero.badge && html`<span class="pv-badge pv-badge-green">● ${hero.badge}</span>`}
    <h1 class="pv-h1">${hero.name}</h1>
    <p class="pv-strong">${hero.title}</p>
    <p class="pv-body">${hero.intro}</p>
    <div class="pv-btns">
      ${hero.primary?.label && html`<span class="pv-btn pv-btn-primary">${hero.primary.label}</span>`}
      ${hero.secondary?.label && html`<span class="pv-btn">${hero.secondary.label}</span>`}
    </div>
  </div>
  <${Img} src=${hero.portrait} class="pv-portrait" label="Ảnh chân dung" />
</div>`;

export const ExperiencesPreview = ({ data }) => html`<div class="pv-section">
  <h2 class="pv-h2">${data.title}</h2>
  <p class="pv-muted">${data.subtitle}</p>
  ${data.items.map(
    (it) => html`<div class="pv-timeline">
      <div class="pv-tl-meta"><small>${it.period}</small><strong>${it.company}</strong></div>
      <div class="pv-tl-body">
        <strong>${it.role}</strong>
        <${Lines} text=${it.description} />
        ${(it.projects || []).map((s) => store.project(s)).filter(Boolean).map(
          (p) => html`<div class="pv-mini-project">
            <${Img} src=${p.cover} class="pv-thumb" />
            <span><small>${p.category}</small>${p.name}</span>
          </div>`,
        )}
        <${Chips} items=${it.skills} />
      </div>
    </div>`,
  )}
</div>`;

export const SkillsPreview = ({ data }) => html`<div class="pv-section">
  <h2 class="pv-h2">${data.title}</h2>
  <div class="pv-cols-3">
    ${data.groups.map((g) => html`<div><strong class="pv-strong">${g.name}</strong><${Chips} items=${g.tags} /></div>`)}
  </div>
</div>`;

export const EducationPreview = ({ data }) => html`<div class="pv-section">
  <h2 class="pv-h2">${data.title}</h2>
  ${data.items.map(
    (it) => html`<div class="pv-timeline">
      <div class="pv-tl-meta"><small>${it.period}</small><strong>${it.issuer}</strong></div>
      <div class="pv-tl-body">
        <strong>${it.name}</strong>
        <${Lines} text=${it.details} />
        ${it.credential && html`<span class="pv-btn pv-btn-sm">Show Credential →</span>`}
        <${Chips} items=${it.tags} />
      </div>
    </div>`,
  )}
</div>`;

export const ContactPreview = ({ data }) => html`<div class="pv-section pv-center">
  <h2 class="pv-h2">${data.title}</h2>
  <p class="pv-muted">${[data.email, data.phone, data.address].filter(Boolean).join(' · ')}</p>
  <div class="pv-btns pv-center-row">
    ${data.primary?.label && html`<span class="pv-btn pv-btn-primary">${data.primary.label}</span>`}
    ${data.secondary?.label && html`<span class="pv-btn">${data.secondary.label}</span>`}
  </div>
</div>`;

// ---------- Project ----------
const Cell = ({ cell, color, ratio }) => html`<figure class="pv-cell" style=${{ background: color.soft, '--r': ratio }}>
  ${cell.caption && html`<figcaption>${cell.caption}</figcaption>`}
  <${Img} src=${cell.image} />
</figure>`;

const Rows = ({ rows = [], color }) =>
  rows.map(
    (r) => html`<div class=${`pv-row pv-row-${r.template}`}>
      ${r.cells.map((c) => html`<${Cell} cell=${c} color=${color} />`)}
    </div>`,
  );

// Hàng demo: kind × ui → số ô và tỷ lệ từng ô theo DEMO_TEMPLATES
const DemoRows = ({ rows = [], color }) =>
  rows.map((r) => {
    const { kind, ui, spec } = demoSpec(r);
    const t = DEMO_KINDS.find((k) => k.id === kind).template;
    return html`<div class=${`pv-row pv-row-${t} pv-row-${ui}`}>
      ${spec.slots.map(([w, h], j) => html`<${Cell} cell=${r.cells[j] || {}} color=${color} ratio=${`${w} / ${h}`} />`)}
    </div>`;
  });

export function ProjectGeneralPreview({ p }) {
  const c = colorOf(p.color);
  return html`<div class="pv-section">
    <small class="pv-muted">All projects</small>
    <div class="pv-proj-head">
      <div>
        ${p.eyebrow && html`<span class="pv-badge" style=${{ background: c.soft, color: c.strong }}>● ${p.eyebrow}</span>`}
        <h1 class="pv-h1">${p.name}</h1>
        <p class="pv-body">${p.summary}</p>
      </div>
      <dl class="pv-meta">
        <div><dt>Company</dt><dd>${p.company}</dd></div>
        <div><dt>Role</dt><dd>${p.role}</dd></div>
        <div><dt>Timeline</dt><dd>${p.timeline}</dd></div>
        <div><dt>Tools</dt><dd>${p.tools}</dd></div>
      </dl>
    </div>
    <div class="pv-hero-media" style=${{ background: c.soft }}>
      <${Img} src=${p.heroDesktop} class="pv-only-desktop" label="Ảnh hero · Laptop" />
      <${Img} src=${p.heroMobile || p.heroDesktop} class="pv-only-mobile" label="Ảnh hero · Mobile" />
    </div>
    ${p.howItWorks.steps.length > 0 &&
    html`<strong class="pv-strong">${p.howItWorks.title}</strong>
      <div class="pv-steps">
        ${p.howItWorks.steps.map(
          (s, i) => html`<div class=${i === p.howItWorks.steps.length - 1 ? 'is-last' : ''} style=${i === p.howItWorks.steps.length - 1 ? { background: c.soft, borderColor: c.strong } : null}>
            <small>${String(i + 1).padStart(2, '0')}</small><strong>${s.name}</strong><span>${s.description}</span>
          </div>`,
        )}
      </div>`}
    ${(p.brief.text || p.brief.challengeStat) &&
    html`<div class="pv-brief">
      <div class="pv-brief-a">
        <span class="pv-badge" style=${{ background: c.soft, color: c.strong }}>The brief</span>
        <p class="pv-big">${p.brief.text}</p>
        <${Chips} items=${p.brief.audience} />
      </div>
      <div class="pv-brief-b">
        <span class="pv-badge" style=${{ background: c.soft, color: c.strong }}>Challenge</span>
        <p class="pv-stat">${p.brief.challengeStat}</p>
        <p class="pv-body">${p.brief.challengeText}</p>
        <div class="pv-clips">
          ${p.brief.challengeSteps.filter(Boolean).map(
            (s, i) => html`${i > 0 && html`<i class="pv-check" style=${{ background: c.soft, color: c.strong }} aria-hidden="true">✓</i>`}
              <span style=${{ background: c.strong }}>${s}</span>`,
          )}
        </div>
      </div>
    </div>`}
  </div>`;
}

export function ResearchPreview({ p }) {
  const r = p.research;
  const c = colorOf(p.color);
  if (!r.enabled)
    return html`<div class="pv-section pv-center"><p class="pv-muted">Phần Research đang tắt — không hiện trên website.</p></div>`;
  return html`<div class="pv-section">
    <span class="pv-badge" style=${{ background: c.soft, color: c.strong }}>${r.badge}</span>
    <h2 class="pv-h1">${r.title}</h2>
    <${Chips} items=${r.methods} />
    <div class="pv-stats">
      ${r.stats.map(
        (s) => html`<div style=${{ background: c.soft }}>
          <strong style=${{ color: c.strong }}>${s.value}</strong><span>${s.description}</span>
          <small style=${{ color: c.strong }}>${s.source}</small>
        </div>`,
      )}
    </div>
    <${BlocksPreview} blocks=${r.blocks || []} color=${c.id} />
    <${Rows} rows=${r.rows || []} color=${c} />
  </div>`;
}

export function DemoPreview({ p }) {
  const c = colorOf(p.color);
  const o = p.demo.outcome;
  return html`<div class="pv-section">
    ${p.demo.sections.map(
      (s) => html`<div class="pv-demo">
        <span class="pv-badge" style=${{ background: c.soft, color: c.strong }}>${s.badge}</span>
        <h2 class="pv-h1">${s.title}</h2>
        <${Chips} items=${s.tags} />
        <${DemoRows} rows=${s.rows} color=${c} />
      </div>`,
    )}
    ${(o.title || o.description) &&
    html`<div class="pv-outcome" style=${{ background: c.strong }}>
      <div>
        <span class="pv-badge">${o.badge}</span>
        <h2>${o.title}</h2>
        <p>${o.description}</p>
      </div>
      <${Img} src=${o.image} />
    </div>`}
  </div>`;
}

// ---------- Portfolio ----------
export const ProjectCardMini = ({ p }) =>
  p
    ? html`<div class="pv-pcard">
        <${Img} src=${p.cover} />
        <div><small>${p.category}</small><strong>${p.name}</strong><span>${p.summary}</span></div>
      </div>`
    : null;

export const PortfolioPreview = ({ data }) => html`<div class="pv-section">
  <h2 class="pv-h2">${data.intro.title}</h2>
  <p class="pv-body">${data.intro.description}</p>

  <strong class="pv-strong pv-gap">${data.featured.title}</strong>
  <p class="pv-muted">${data.featured.description}</p>
  <div class="pv-grid-3">${data.featured.projects.map((s) => html`<${ProjectCardMini} p=${store.project(s)} />`)}</div>

  ${data.banner.show !== false &&
  html`<div class="pv-banner">
    <${Img} src=${data.banner.imageDesktop} class="pv-only-desktop" label="TM System banner · Laptop" />
    <${Img} src=${data.banner.imageMobile || data.banner.imageDesktop} class="pv-only-mobile" label="TM System banner · Mobile" />
  </div>`}

  <strong class="pv-strong pv-gap">${data.more.title}</strong>
  <p class="pv-muted">${data.more.description}</p>
  <div class="pv-grid-3">${data.more.projects.map((s) => html`<${ProjectCardMini} p=${store.project(s)} />`)}</div>
</div>`;

// ---------- Site ----------
// Figma CMS · Site · Chung: header + footer dựng theo tỷ lệ thật (khung 1440 ở Desktop, 375 ở Mobile),
// mỗi phần một khung xám bo góc, ngăn bằng Divider.
const SITE_ICON_MENU = html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>`;

export function SitePreview({ g }) {
  const links = (g.menu || []).filter(Boolean);
  const header = html`<div class="sp-header">
    <span class="sp-logo"><img class="sp-logo-mono" src="../assets/site/img/monogram.svg" alt="" /><img class="sp-logo-word" src="../assets/site/img/wordmark.svg" alt="" /></span>
    <span class="sp-links">${links.map((m, i) => html`<span class=${i === 1 ? 'is-active' : ''}>${m}</span>`)}</span>
    ${g.headerButton && html`<span class="sp-btn">${g.headerButton}</span>`}
    <span class="sp-menu">${SITE_ICON_MENU}</span>
  </div>`;
  const footer = html`<div class="sp-footer">
    <p>${g.copyright}</p>
    <span class="sp-contact">${g.email && html`<span>Email</span>`}${g.linkedin && html`<span>LinkedIn</span>`}</span>
  </div>`;
  return html`<div class="sp">
    <${Divider} label="Navigation" />
    <div class="sp-box"><div class="sp-frame">${header}</div></div>
    <${Divider} label="Footer" />
    <div class="sp-box"><div class="sp-frame">${footer}</div></div>
  </div>`;
}

const SHARE_EMPTY = html`<svg viewBox="0 0 96 76" aria-hidden="true">
  <rect x="4" y="4" width="88" height="68" rx="6" fill="none" stroke="currentColor" stroke-width="8" />
  <circle cx="30" cy="26" r="9" fill="currentColor" />
  <path d="M14 62V52l14-12 10 8 22-22 22 20v16z" fill="currentColor" />
</svg>`;

// Figma: thẻ chia sẻ — ảnh 320:168, tên miền / tiêu đề / mô tả; trống thì hiện “-”
export const SeoPreview = ({ seo }) => html`<div class="share-card">
  <div class="share-media">
    ${seo.ogImage ? html`<img src=${store.imgUrl(seo.ogImage)} alt="" />` : html`<div class="share-empty">${SHARE_EMPTY}</div>`}
  </div>
  <div class="share-body">
    <small>${new URL(store.config.siteUrl).hostname}</small>
    <strong>${seo.title || '-'}</strong>
    <p>${seo.description || '-'}</p>
  </div>
</div>`;
