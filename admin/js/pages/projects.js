import { html, useState } from '../vendor/standalone.module.js';
import { store, bind } from '../store.js';
import { Icon } from '../icons.js';
import {
  Button,
  Card,
  Input,
  TextArea,
  Switch,
  Upload,
  Divider,
  Row,
  Tags,
  AccordionList,
  AddLink,
  Modal,
  RadioCard,
  MoreMenu,
  move,
  slugify,
} from '../ui.js';
import { PreviewCard, ProjectGeneralPreview, ResearchPreview, DemoPreview } from '../preview.js';
import { PROJECT_COLORS, ROW_TEMPLATES, newProject, newRow } from '../seed.js';

export const PROJECT_TABS = [
  { id: 'general', label: 'General' },
  { id: 'research', label: 'Research' },
  { id: 'demo', label: 'Demo' },
];

// ---------- Danh sách ----------
function NewProjectModal({ onClose }) {
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [touched, setTouched] = useState(false);
  const finalSlug = touched ? slug : slugify(name.split(' - ')[0] || name);
  const taken = !!store.project(finalSlug);
  const create = () => {
    if (!name.trim() || !finalSlug || taken) return;
    store.projects.unshift(newProject(finalSlug, name.trim()));
    store.touch();
    onClose();
    location.hash = `#/projects/${finalSlug}/general`;
  };
  return html`<${Modal}
    title="Project mới"
    description="Đường dẫn sẽ là /portfolio/<slug>. Không nên đổi slug sau khi đã chia sẻ link."
    onClose=${onClose}
    footer=${html`<${Button} variant="outline" onClick=${onClose}>Huỷ<//>
      <${Button} onClick=${create} disabled=${!name.trim() || !finalSlug || taken}>Tạo project<//>`}
  >
    <${Input} label="Tên project" placeholder="QVID - AI Video Generator" value=${name} onChange=${setName} />
    <${Input}
      label="Slug"
      prefix="/portfolio/"
      value=${finalSlug}
      onChange=${(v) => (setTouched(true), setSlug(slugify(v)))}
    />
    ${taken && html`<p class="field-hint is-error">Slug này đã tồn tại.</p>`}
  <//>`;
}

export function ProjectList() {
  const [q, setQ] = useState('');
  const [creating, setCreating] = useState(false);
  const list = store.projects.filter((p) =>
    `${p.name} ${p.category} ${p.summary}`.toLowerCase().includes(q.trim().toLowerCase()),
  );
  return html`<div class="stack">
    <div class="toolbar">
      <label class="search">
        ${Icon.search()}
        <input placeholder="Tìm project..." value=${q} onInput=${(e) => setQ(e.target.value)} />
      </label>
      <${Button} onClick=${() => setCreating(true)}>+ New project<//>
    </div>
    <div class="project-grid">
      ${list.map(
        (p) => html`<a class="project-card" href=${`#/projects/${p.slug}/general`}>
          ${p.cover
            ? html`<img src=${store.imgUrl(p.cover)} alt="" />`
            : html`<div class="project-card-empty">${Icon.image(28)}</div>`}
          <div class="project-card-body">
            <small>${p.category || '—'}</small>
            <strong>${p.name}</strong>
            <p>${p.summary}</p>
          </div>
        </a>`,
      )}
      ${!list.length && html`<p class="empty">Không có project nào khớp “${q}”.</p>`}
    </div>
    ${creating && html`<${NewProjectModal} onClose=${() => setCreating(false)} />`}
  </div>`;
}

// ---------- Hàng ảnh ----------
function TemplateModal({ onClose, onPick }) {
  const [t, setT] = useState('2-1');
  return html`<${Modal}
    title="Thêm hàng demo"
    description="Chọn cách chia cột. Trên mobile các ô tự xếp dọc."
    onClose=${onClose}
    footer=${html`<${Button} variant="outline" onClick=${onClose}>Huỷ<//>
      <${Button} onClick=${() => (onPick(t), onClose())}>Thêm hàng<//>`}
  >
    <span class="field-label">Grid</span>
    <div class="radio-list">
      ${ROW_TEMPLATES.map(
        (x) => html`<${RadioCard} name="tpl" checked=${t === x.id} onChange=${() => setT(x.id)} title=${x.label} description=${x.size} />`,
      )}
    </div>
  <//>`;
}

function changeTemplate(row, id) {
  const t = ROW_TEMPLATES.find((x) => x.id === id);
  row.template = id;
  while (row.cells.length < t.cols) row.cells.push({ image: '', caption: '' });
  if (row.cells.length > t.cols) row.cells.length = t.cols;
  store.touch();
}

function ImageRows({ rows, folder }) {
  const [picking, setPicking] = useState(false);
  return html`<div class="stack-sm">
    ${rows.map((row, i) => {
      const t = ROW_TEMPLATES.find((x) => x.id === row.template) || ROW_TEMPLATES[0];
      return html`<div class="image-row">
        <header>
          <div>
            <small>HÀNG ${i + 1} · ${row.device === 'mobile' ? 'MOBILE' : 'LAPTOP'}</small>
            <h3>${t.label}</h3>
          </div>
          <${MoreMenu}
            items=${[
              { label: 'Lên trên', disabled: i === 0, onClick: () => move(rows, i, i - 1) },
              { label: 'Xuống dưới', disabled: i === rows.length - 1, onClick: () => move(rows, i, i + 1) },
              ...ROW_TEMPLATES.filter((x) => x.id !== row.template).map((x) => ({
                label: `Đổi sang: ${x.label}`,
                onClick: () => changeTemplate(row, x.id),
              })),
              {
                label: row.device === 'mobile' ? 'Ảnh laptop' : 'Ảnh mobile',
                onClick: () => ((row.device = row.device === 'mobile' ? 'laptop' : 'mobile'), store.touch()),
              },
              { label: 'Xoá hàng', danger: true, onClick: () => confirm('Xoá hàng ảnh này?') && (rows.splice(i, 1), store.touch()) },
            ]}
          />
        </header>
        <div class="image-row-cells">
          ${row.cells.map(
            (c, j) => html`<div class="image-cell">
              <${Upload} folder=${folder} name=${c.caption || `row${i + 1}-${j + 1}`} ...${bind(c, 'image')} />
              <${Input} placeholder="Chú thích" ...${bind(c, 'caption')} />
            </div>`,
          )}
        </div>
      </div>`;
    })}
    <button type="button" class="add-block" onClick=${() => setPicking(true)}>+ Thêm hàng từ template</button>
    ${picking && html`<${TemplateModal} onClose=${() => setPicking(false)} onPick=${(t) => (rows.push(newRow(t)), store.touch())} />`}
  </div>`;
}

// ---------- General ----------
function General({ p }) {
  const folder = `projects/${p.slug}`;
  return html`<div class="split">
    <${Card} title="Thông tin chung" description="Có ở mọi project: màu, Hero, How it works, Brief & Challenge.">
      <div class="field">
        <span class="field-label">Màu dự án</span>
        <div class="color-chips" role="radiogroup">
          ${PROJECT_COLORS.map(
            (c) => html`<button
              type="button"
              role="radio"
              aria-checked=${p.color === c.id}
              class=${p.color === c.id ? 'is-active' : ''}
              style=${{ '--c': c.strong, '--s': c.soft }}
              onClick=${() => ((p.color = c.id), store.touch())}
            >
              ${c.label}
            </button>`,
          )}
        </div>
      </div>

      <${Divider} label="Hero" />
      <${Input} label="Eyebrow" placeholder="AI · Video · 2025" ...${bind(p, 'eyebrow')} />
      <${Input} label="Tên project" ...${bind(p, 'name')} />
      <${TextArea} label="Tóm tắt" ...${bind(p, 'summary')} />
      <${Row}>
        <${Input} label="Công ty" ...${bind(p, 'company')} />
        <${Input} label="Vai trò" ...${bind(p, 'role')} />
      <//>
      <${Row}>
        <${Input} label="Thời gian" ...${bind(p, 'timeline')} />
        <${Input} label="Công cụ" ...${bind(p, 'tools')} />
      <//>
      <${Upload} kind="dropzone" label="Ảnh hero · Laptop 1200 × 512" folder=${folder} name="hero" maxKB=${500} ...${bind(p, 'heroDesktop')} />
      <${Upload} kind="dropzone" label="Ảnh hero · Mobile 350 × 512" folder=${folder} name="hero-m" maxKB=${500} ...${bind(p, 'heroMobile')} />
      <${Upload} label="Cover thẻ project · 768 × 360" folder=${folder} name="cover" ...${bind(p, 'cover')} />
      <${Row}>
        <${Input} label="Category" placeholder="AI · VIDEO · OCEANLABS" ...${bind(p, 'category')} />
        <${Input} label="Link ngoài" placeholder="https://" ...${bind(p, 'link')} />
      <//>

      <${Divider} label="How it works" />
      <${Input} label="Tiêu đề" ...${bind(p.howItWorks, 'title')} />
      <${AccordionList}
        items=${p.howItWorks.steps}
        heading=${(s, i) => ({ title: `${String(i + 1).padStart(2, '0')} · ${s.name}`, subtitle: s.description })}
        onRemove=${(i) => (p.howItWorks.steps.splice(i, 1), store.touch())}
        removeLabel="Xoá bước"
        renderBody=${(s) => html`
          <${Input} label="Tên bước" ...${bind(s, 'name')} />
          <${Input} label="Mô tả" ...${bind(s, 'description')} />
        `}
      />
      <${AddLink} onClick=${() => (p.howItWorks.steps.push({ name: '', description: '' }), store.touch())}>Thêm bước<//>

      <${Divider} label="Brief & Challenge" />
      <${TextArea} label="Brief" ...${bind(p.brief, 'text')} />
      <${Tags} label="Dành cho" value=${p.brief.audience} onChange=${(v) => ((p.brief.audience = v), store.touch())} />
      <${Input} label="Challenge · con số nổi bật" ...${bind(p.brief, 'challengeStat')} />
      <${TextArea} label="Challenge · giải thích" ...${bind(p.brief, 'challengeText')} />
      <div class="field">
        <span class="field-label">Challenge · luồng 3 bước</span>
        <div class="row row-3">
          ${[0, 1, 2].map((i) => html`<${Input} placeholder=${`Clip ${i + 1}`} ...${bind(p.brief.challengeSteps, i)} />`)}
        </div>
      </div>

      <${Divider} label="Vùng nguy hiểm" />
      <button
        type="button"
        class="danger-link"
        onClick=${() => {
          if (!confirm(`Xoá project “${p.name}”? Thay đổi chỉ lên website sau khi Save.`)) return;
          const items = store.content.projects.items;
          items.splice(items.indexOf(p), 1);
          const pf = store.content.portfolio;
          pf.featured.projects = pf.featured.projects.filter((s) => s !== p.slug);
          pf.more.projects = pf.more.projects.filter((s) => s !== p.slug);
          store.content.about.experiences.items.forEach((e) => (e.projects = e.projects.filter((s) => s !== p.slug)));
          store.touch();
          location.hash = '#/projects';
        }}
      >
        ${Icon.trash()} Xoá project này
      </button>
    <//>
    <${PreviewCard} path=${`portfolio/${p.slug}`}><${ProjectGeneralPreview} p=${p} /><//>
  </div>`;
}

// ---------- Research ----------
function Research({ p }) {
  const r = p.research;
  return html`<div class="split">
    <${Card} title="Research" description="Chỉ dự án nổi bật mới cần. Tắt thì website ẩn phần này.">
      <div class=${`switch-card ${r.enabled ? 'is-on' : ''}`}>
        <div>
          <strong>Bật phần Research</strong>
          <span>Hiện section Research trên trang project.</span>
        </div>
        <${Switch} checked=${r.enabled} onChange=${(v) => ((r.enabled = v), store.touch())} />
      </div>
      <div class=${r.enabled ? '' : 'is-muted'}>
        <div class="stack-fields">
          <${Input} label="Badge" ...${bind(r, 'badge')} />
          <${Input} label="Tiêu đề" ...${bind(r, 'title')} />
          <${Tags} label="Phương pháp" value=${r.methods} onChange=${(v) => ((r.methods = v), store.touch())} />
          <${Divider} label="Con số" />
          <${AccordionList}
            items=${r.stats}
            heading=${(s) => ({ title: s.value, subtitle: s.description })}
            onRemove=${(i) => (r.stats.splice(i, 1), store.touch())}
            renderBody=${(s) => html`
              <${Input} label="Con số" ...${bind(s, 'value')} />
              <${Input} label="Mô tả" ...${bind(s, 'description')} />
              <${Input} label="Nguồn" ...${bind(s, 'source')} />
            `}
          />
          <${AddLink} onClick=${() => (r.stats.push({ value: '', description: '', source: '' }), store.touch())}>Thêm con số<//>
          <${Divider} label="Các hàng ảnh" />
          <${ImageRows} rows=${r.rows} folder=${`projects/${p.slug}/research`} />
        </div>
      </div>
    <//>
    <${PreviewCard} path=${`portfolio/${p.slug}`}><${ResearchPreview} p=${p} /><//>
  </div>`;
}

// ---------- Demo ----------
function Demo({ p }) {
  const d = p.demo;
  return html`<div class="split">
    <${Card} title="Demo" description="Mỗi section demo gồm nhiều hàng ảnh, mỗi hàng dựng từ 1 template.">
      <${AccordionList}
        items=${d.sections}
        heading=${(s) => ({ title: s.badge, subtitle: s.title })}
        onRemove=${(i) => (d.sections.splice(i, 1), store.touch())}
        removeLabel="Xoá section"
        renderBody=${(s, i) => html`
          <${Input} label="Badge" ...${bind(s, 'badge')} />
          <${Input} label="Tiêu đề" ...${bind(s, 'title')} />
          <${Tags} label="Đã làm gì" value=${s.tags} onChange=${(v) => ((s.tags = v), store.touch())} />
          <${Divider} label="Các hàng ảnh" />
          <${ImageRows} rows=${s.rows} folder=${`projects/${p.slug}/demo-${i + 1}`} />
        `}
      />
      <${AddLink} onClick=${() => (d.sections.push({ badge: '', title: '', tags: [], rows: [] }), store.touch())}>Thêm section demo<//>

      <${Divider} label="Outcome" />
      <${Input} label="Badge" hint="Nền banner = màu đậm của màu dự án." ...${bind(d.outcome, 'badge')} />
      <${Input} label="Tiêu đề" ...${bind(d.outcome, 'title')} />
      <${TextArea} label="Mô tả" ...${bind(d.outcome, 'description')} />
      <${Upload} label="Ảnh (dùng chung mobile)" folder=${`projects/${p.slug}`} name="outcome" ...${bind(d.outcome, 'image')} />
    <//>
    <${PreviewCard} path=${`portfolio/${p.slug}`}><${DemoPreview} p=${p} /><//>
  </div>`;
}

export function ProjectEditor({ p, tab }) {
  if (tab === 'research') return html`<${Research} p=${p} />`;
  if (tab === 'demo') return html`<${Demo} p=${p} />`;
  return html`<${General} p=${p} />`;
}
