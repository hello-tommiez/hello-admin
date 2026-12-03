import { html } from '../vendor/standalone.module.js';
import { store, bind } from '../store.js';
import { Icon } from '../icons.js';
import { Card, Input, TextArea, Upload, Divider, Row, Select, MoreMenu, move } from '../ui.js';
import { PreviewCard, PortfolioPreview, SitePreview, SeoPreview } from '../preview.js';

export const PORTFOLIO_TABS = [
  { id: 'featured', label: 'Feature Project' },
  { id: 'graphic', label: 'Graphic', disabled: true },
];
export const SITE_TABS = [
  { id: 'general', label: 'Chung' },
  { id: 'seo', label: 'SEO & chia sẻ' },
];

/** Danh sách thẻ project được chọn từ mục Project. */
function ProjectPicker({ label, list }) {
  const options = store.projects.filter((p) => !list.includes(p.slug)).map((p) => ({ value: p.slug, label: p.name }));
  return html`<div class="field">
    <span class="field-label">${label} (${list.length})</span>
    <div class="picked-list">
      ${list.map((slug, i) => {
        const p = store.project(slug);
        if (!p) return null;
        return html`<div class="picked">
          ${p.cover ? html`<img src=${store.imgUrl(p.cover)} alt="" />` : html`<div class="picked-empty">${Icon.image()}</div>`}
          <div class="picked-text">
            <small>${p.category}</small>
            <strong>${p.name}</strong>
            <span>${p.summary}</span>
          </div>
          <${MoreMenu}
            items=${[
              { label: 'Lên trên', disabled: i === 0, onClick: () => move(list, i, i - 1) },
              { label: 'Xuống dưới', disabled: i === list.length - 1, onClick: () => move(list, i, i + 1) },
              { label: 'Mở project', onClick: () => (location.hash = `#/projects/${slug}/general`) },
              { label: 'Bỏ khỏi danh sách', danger: true, onClick: () => (list.splice(i, 1), store.touch()) },
            ]}
          />
        </div>`;
      })}
    </div>
    ${options.length > 0 &&
    html`<${Select}
      value=""
      placeholder="+ Thêm project đã tạo ở mục Project..."
      options=${options}
      onChange=${(v) => v && (list.push(v), store.touch())}
    />`}
  </div>`;
}

export function PortfolioPage() {
  const d = store.content.portfolio;
  const host = store.config.siteUrl.replace(/^https?:\/\//, '') + '/';
  return html`<div class="split">
    <${Card} title="Feature Project" description="Intro, Featured projects, TM System banner và More projects.">
      <${Divider} label="Intro" />
      <${Input} label="Tiêu đề" ...${bind(d.intro, 'title')} />
      <${TextArea} label="Giới thiệu" ...${bind(d.intro, 'description')} />
      <${Input} label="Ghi chú nhỏ" ...${bind(d.intro, 'note')} />

      <${Divider} label="Featured projects" />
      <${Input} label="Tiêu đề" ...${bind(d.featured, 'title')} />
      <${Input} label="Mô tả" ...${bind(d.featured, 'description')} />
      <${ProjectPicker} label="Card project" list=${d.featured.projects} />

      <${Divider} label="TM System banner" />
      <${Upload} kind="dropzone" label="Ảnh · Laptop 1200 × 512" folder="portfolio" name="tms-banner" maxKB=${500} ...${bind(d.banner, 'imageDesktop')} />
      <${Upload} kind="dropzone" label="Ảnh · Mobile 350 × 512" folder="portfolio" name="tms-banner-m" maxKB=${500} ...${bind(d.banner, 'imageMobile')} />
      <${Input} label="Link" prefix=${host} hint="Dẫn tới Playground của TM’s System." ...${bind(d.banner, 'link')} />

      <${Divider} label="More projects" />
      <${Input} label="Tiêu đề" ...${bind(d.more, 'title')} />
      <${Input} label="Mô tả" ...${bind(d.more, 'description')} />
      <${ProjectPicker} label="Card project" list=${d.more.projects} />
    <//>
    <${PreviewCard} path="portfolio/"><${PortfolioPreview} data=${d} /><//>
  </div>`;
}

export function SitePage({ tab }) {
  const s = store.content.site;
  if (tab === 'seo') {
    const seo = s.seo;
    return html`<div class="split">
      <${Card} title="SEO & chia sẻ" description="Hiện khi gửi link qua Zalo, LinkedIn, Messenger và trên Google.">
        <${Input} label="Tiêu đề trang" ...${bind(seo, 'title')} />
        <${TextArea} label="Mô tả" ...${bind(seo, 'description')} />
        <${Upload} label="Ảnh chia sẻ · 1200 × 630" folder="site" name="og-image" ...${bind(seo, 'ogImage')} />
        <${Upload} label="Favicon · 512 × 512" folder="site" name="favicon" ...${bind(seo, 'favicon')} />
      <//>
      <${PreviewCard} eyebrow="Xem trước khi chia sẻ link" devices=${false}>
        <${SeoPreview} seo=${seo} />
      <//>
    </div>`;
  }
  const g = s.general;
  return html`<div class="split">
    <${Card} title="Chung" description="Dùng chung cho mọi trang: header, footer, About, Contact.">
      <${Divider} label="Liên hệ & CV" />
      <${Input} label="Email" type="email" ...${bind(g, 'email')} />
      <${Input} label="LinkedIn" prefix="https://" stripPrefix ...${bind(g, 'linkedin')} />
      <${Input} label="Link CV" prefix="https://" stripPrefix ...${bind(g, 'cv')} />
      <${Divider} label="Menu" />
      <${Row}>
        <${Input} label="Trang 1" ...${bind(g.menu, 0)} />
        <${Input} label="Trang 2" ...${bind(g.menu, 1)} />
      <//>
      <${Input} label="Nút trên header" ...${bind(g, 'headerButton')} />
      <${Divider} label="Footer" />
      <${Input} label="Copyright" ...${bind(g, 'copyright')} />
    <//>
    <${PreviewCard} path=""><${SitePreview} g=${g} /><//>
  </div>`;
}

export function MediaPage() {
  return html`<div class="card coming-soon">
    ${Icon.image(32)}
    <h2 class="card-title">Media · Graphic showcase</h2>
    <p class="card-desc">Mục này chưa có trong thiết kế. Sẽ bổ sung khi có layout cho trang Graphic.</p>
  </div>`;
}
