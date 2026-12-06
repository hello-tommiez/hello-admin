import { html, useState } from '../vendor/standalone.module.js';
import { store, bind } from '../store.js';
import { Icon } from '../icons.js';
import { Button, Card, Input, TextArea, Upload, Divider, Row, Select, Switch, move } from '../ui.js';
import { PreviewCard, PortfolioPreview, SitePreview, SeoPreview } from '../preview.js';

export const PORTFOLIO_TABS = [
  { id: 'featured', label: 'Feature Project' },
  { id: 'graphic', label: 'Graphic', disabled: true },
];
export const SITE_TABS = [
  { id: 'general', label: 'Chung' },
  { id: 'seo', label: 'SEO & chia sẻ' },
];

/**
 * Card project (theo Figma CMS · Portfolio): Select “Thêm project” luôn ở trên,
 * thẻ đã chọn bên dưới — cùng kiểu thẻ với About · Experiences (kéo ⋮⋮ để đổi thứ tự, × để bỏ),
 * quá `limit` thẻ thì gọn lại + nút ghost “Xem thêm”.
 */
/**
 * Quy tắc chung cho Featured & More projects:
 *  - Project đã gán ở BẤT KỲ vùng nào thì không hiện trong danh sách chọn nữa (cho tới khi bỏ ×).
 *  - Featured chỉ nhận project BẬT Research; More chỉ nhận project TẮT Research.
 */
const hasResearch = (p) => !!p?.research?.enabled;

function ProjectPicker({ label, list, taken = [], research, limit = 3 }) {
  const [from, setFrom] = useState(null);
  const [expanded, setExpanded] = useState(false);
  const options = store.projects
    .filter((p) => !list.includes(p.slug) && !taken.includes(p.slug) && hasResearch(p) === research)
    .map((p) => ({ value: p.slug, label: p.name }));
  const emptyText = research ? 'Không còn project bật Research' : 'Không còn project tắt Research';
  const shown = expanded ? list : list.slice(0, limit);
  return html`<div class="field pf-picker">
    <span class="field-label">${label}</span>
    <${Select}
      value=""
      placeholder=${options.length ? 'Thêm project' : emptyText}
      options=${options}
      onChange=${(v) => v && !list.includes(v) && !taken.includes(v) && (list.push(v), store.touch())}
    />
    ${shown.length > 0 &&
    html`<div class="picked-list">
      ${shown.map((slug, i) => {
        const p = store.project(slug);
        return html`<div
          class=${`picked ${from === i ? 'is-drag' : ''}`}
          draggable="true"
          onDragStart=${(e) => (setFrom(i), (e.dataTransfer.effectAllowed = 'move'))}
          onDragOver=${(e) => from !== null && e.preventDefault()}
          onDrop=${(e) => (e.preventDefault(), from !== null && move(list, from, i), setFrom(null))}
          onDragEnd=${() => setFrom(null)}
        >
          <span class="acc-grip" title="Kéo để đổi thứ tự">${Icon.grip()}</span>
          ${p?.cover ? html`<img src=${store.imgUrl(p.cover)} alt="" />` : html`<div class="picked-empty">${Icon.image()}</div>`}
          <div class="picked-text">
            <small>${p?.category}</small>
            <strong>${p ? p.name : `${slug} (đã xoá)`}</strong>
            ${p && hasResearch(p) !== research &&
            html`<span class="picked-warn">${research ? 'Research đang tắt — nên bỏ khỏi Featured' : 'Research đang bật — nên chuyển sang Featured'}</span>`}
          </div>
          <button type="button" class="icon-btn" aria-label=${`Bỏ ${p?.name || slug}`} onClick=${() => (list.splice(i, 1), store.touch())}>
            ${Icon.close(16)}
          </button>
        </div>`;
      })}
    </div>`}
    ${list.length > limit &&
    html`<${Button} variant="ghost" size="sm" class="btn-block" onClick=${() => setExpanded(!expanded)}>
      ${expanded ? 'Thu gọn' : 'Xem thêm'}
    <//>`}
  </div>`;
}

export function PortfolioPage() {
  const d = store.content.portfolio;
  // Figma: tiền tố rút gọn “...github.io/” (link tính từ gốc website)
  const host = `...${new URL(store.config.siteUrl).hostname.split('.').slice(-2).join('.')}/`;
  return html`<div class="split pf-split">
    <${Card} class="pf-form" title="Feature Project">
      <${Divider} label="Intro" />
      <${Input} label="Tiêu đề" ...${bind(d.intro, 'title')} />
      <${TextArea} label="Giới thiệu" ...${bind(d.intro, 'description')} />

      <${Divider} label="Featured projects" />
      <${Input} label="Tiêu đề" ...${bind(d.featured, 'title')} />
      <${Input} label="Mô tả" ...${bind(d.featured, 'description')} />
      <${ProjectPicker} label="Card project" list=${d.featured.projects} taken=${d.more.projects} research=${true} />

      <${Divider} label="TM System banner" />
      <div class="pf-link">
        <${Input} label="Link" prefix=${host} placeholder="playground" ...${bind(d.banner, 'link')} />
        <${Switch} label="Hiện banner" checked=${d.banner.show !== false} onChange=${(v) => ((d.banner.show = v), store.touch())} />
      </div>
      <div class="pf-images">
        <${Upload} kind="banner" title="Click to upload" label="Ảnh · Laptop" hint="1200 × 496" folder="portfolio" name="tms-banner" maxKB=${500} ...${bind(d.banner, 'imageDesktop')} />
        <${Upload} kind="banner" label="Ảnh · Mobile" hint="350 × 592" folder="portfolio" name="tms-banner-m" maxKB=${500} ...${bind(d.banner, 'imageMobile')} />
      </div>

      <${Divider} label="More projects" />
      <${Input} label="Tiêu đề" ...${bind(d.more, 'title')} />
      <${Input} label="Mô tả" ...${bind(d.more, 'description')} />
      <${ProjectPicker} label="Card project" list=${d.more.projects} taken=${d.featured.projects} research=${false} />
    <//>
    <${PreviewCard} eyebrow=""><${PortfolioPreview} data=${d} /><//>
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
