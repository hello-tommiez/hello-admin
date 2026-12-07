// Trang About (home) — dữ liệu: content/about.json (+ projects.json cho thẻ "Project link").
import { mount, html, raw, Img, Lines, Tags, Button, asset, href, extAttrs, projectHref, findProject } from './site.js';

const ARROW = raw(`<img src="${asset('arrow-right.svg')}" alt="" width="16" height="16" />`);

const Hero = (h) => html`<section class="hero wrap">
  <div class="hero__intro">
    ${h.showBadge && h.badge && html`<span class="badge badge--success badge--dot">${h.badge}</span>`}
    <div class="hero__name">
      <h1 class="display-md">${h.name}</h1>
      ${h.title && html`<p class="h3 hero__title">${h.title}</p>`}
    </div>
    ${h.intro && html`<p class="body-xl c-supporting">${h.intro}</p>`}
    <div class="actions">
      ${Button({ label: h.primary?.label, url: h.primary?.href })}
      ${Button({ label: h.secondary?.label, url: h.secondary?.href, variant: 'outline' })}
    </div>
  </div>
  <div class="hero__portrait">${Img(h.portrait, { alt: h.name, cls: '', eager: true, sizes: '(max-width: 767px) 100vw, 352px' })}</div>
</section>`;

const SectionHead = (title, subtitle) => html`<header class="stack-12">
  <h2 class="h2">${title}</h2>
  ${subtitle && html`<p class="body-lg c-supporting">${subtitle}</p>`}
</header>`;

const ProjectLink = (p) =>
  p
    ? html`<a class="p-link" href="${projectHref(p).url}"${projectHref(p).attrs}>
        <span class="p-link__thumb">${Img(p.cover, { sizes: '128px' })}</span>
        <span class="p-link__text">
          ${p.category && html`<small>${p.category}</small>`}
          <strong>${p.name}</strong>
        </span>
      </a>`
    : '';

const TimelineItem = ({ period, place, title, body, extra, tags }) => html`<article class="tl-item">
  <div class="tl-meta">
    ${period && html`<small>${period}</small>`}
    ${place && html`<strong>${place}</strong>`}
  </div>
  <div class="tl-body">
    <h3 class="h4">${title}</h3>
    ${body && html`<div class="tl-desc">${Lines(body)}</div>`}
    ${extra}
    ${Tags(tags)}
  </div>
</article>`;

const Experience = (d, projects) => html`<section class="section wrap" id="experience">
  ${SectionHead(d.title, d.subtitle)}
  <div class="timeline">
    ${(d.items || []).map((it) =>
      TimelineItem({
        period: it.period,
        place: it.company,
        title: it.role,
        body: it.description,
        extra: (it.projects || [it.project]).map((s) => ProjectLink(findProject(projects, s))),
        tags: it.skills,
      }),
    )}
  </div>
</section>`;

const Skills = (d) => html`<section class="section section--alt wrap" id="skills">
  ${SectionHead(d.title)}
  <div class="skills">
    ${(d.groups || []).map((g) => html`<div class="stack-12"><h3 class="h4">${g.name}</h3>${Tags(g.tags)}</div>`)}
  </div>
</section>`;

const Credential = (url) => {
  const link = href(url);
  return link ? html`<a class="btn btn--sm btn--outline-neutral" href="${link}"${extAttrs(link)}>Show Credential ${ARROW}</a>` : '';
};

const Education = (d) => html`<section class="section wrap" id="education">
  ${SectionHead(d.title)}
  <div class="timeline">
    ${(d.items || []).map((it) =>
      TimelineItem({
        period: it.period,
        place: it.issuer,
        title: it.name,
        body: it.details,
        extra: Credential(it.credential),
        tags: it.tags,
      }),
    )}
  </div>
</section>`;

const Contact = (d) => html`<section class="contact wrap" id="contact">
  <h2 class="h2">${d.title}</h2>
  <p class="body-lg c-supporting">${[d.email, d.phone, d.address].filter(Boolean).join(' · ')}</p>
  <div class="actions">
    ${Button({ label: d.primary?.label, url: d.primary?.href })}
    ${Button({ label: d.secondary?.label, url: d.secondary?.href, variant: 'outline' })}
  </div>
</section>`;

mount({
  page: 'about',
  needs: ['about', 'projects'],
  main: ({ about: a, projects }) => ({
    title: 'About',
    body: html`${Hero(a.hero || {})}
      ${a.experiences?.items?.length ? Experience(a.experiences, projects) : ''}
      ${a.skills?.groups?.length ? Skills(a.skills) : ''}
      ${a.education?.items?.length ? Education(a.education) : ''}
      ${a.contact ? Contact(a.contact) : ''}`,
  }),
});
