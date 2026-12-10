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
import { ResearchBlocks } from './blocks.js';
import { PreviewCard, ProjectGeneralPreview, ResearchPreview, DemoPreview } from '../preview.js';
import {
  PROJECT_COLORS,
  ROW_TEMPLATES,
  DEMO_KINDS,
  DEMO_UIS,
  DEMO_TEMPLATES,
  demoSpec,
  setDemoRow,
  newDemoRow,
  newProject,
  newRow,
} from '../seed.js';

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
    description="Đường dẫn sẽ là /portfolio/<slug>. Không nên đổi slug sau khi đã chia sẻ link. Project chỉ trỏ ra link ngoài vẫn cần slug làm ID — bật “Mở link ngoài” trong tab General sau khi tạo."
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

// ---------- Hàng demo (Kind × UI) ----------
function SlotSummary({ spec }) {
  return html`<div class="slot-summary">
    <header>
      <strong>Kích thước ảnh cần upload</strong>
      <span class="slot-badge">Hàng cao ${spec.height}px</span>
    </header>
    <div class="slot-boxes">
      ${spec.slots.map(
        ([w, h, r], i) => html`<div class="slot-box" style=${{ flexGrow: w }}>
          <strong>Ô ${i + 1} · ${r}</strong>
          <span>${w * 2} × ${h * 2}</span>
        </div>`,
      )}
    </div>
  </div>`;
}

function DemoRowModal({ onClose, onPick }) {
  const [kind, setKind] = useState('split');
  const [ui, setUi] = useState('desktop');
  return html`<${Modal}
    class="modal-lg"
    title="Thêm hàng demo"
    description="Chọn bố cục cột và loại UI. Hệ thống tự tính chiều cao hàng và kích thước ảnh cần upload."
    onClose=${onClose}
    footer=${html`<${Button} variant="outline" onClick=${onClose}>Huỷ<//>
      <${Button} onClick=${() => (onPick(kind, ui), onClose())}>Thêm hàng<//>`}
  >
    <div class="field">
      <span class="field-label">Bố cục cột</span>
      <div class="radio-grid">
        ${DEMO_KINDS.map(
          (k) => html`<${RadioCard} name="demo-kind" checked=${kind === k.id} onChange=${() => setKind(k.id)} title=${k.label} description=${k.description} />`,
        )}
      </div>
    </div>
    <div class="field">
      <span class="field-label">Loại UI</span>
      <div class="radio-grid">
        ${DEMO_UIS.map(
          (u) => html`<${RadioCard} name="demo-ui" checked=${ui === u.id} onChange=${() => setUi(u.id)} title=${u.label} description=${u.description} />`,
        )}
      </div>
    </div>
    <${SlotSummary} spec=${DEMO_TEMPLATES[`${kind}-${ui}`]} />
  <//>`;
}

function DemoRows({ rows, folder }) {
  const [picking, setPicking] = useState(false);
  return html`<div class="stack-sm">
    ${rows.map((row, i) => {
      const { kind, ui, spec } = demoSpec(row);
      const k = DEMO_KINDS.find((x) => x.id === kind);
      const otherUi = DEMO_UIS.find((x) => x.id !== ui);
      return html`<div class="image-row">
        <header>
          <div>
            <small>HÀNG ${i + 1} · ${ui.toUpperCase()}</small>
            <h3>${k.label}</h3>
          </div>
          <${MoreMenu}
            items=${[
              { label: 'Lên trên', disabled: i === 0, onClick: () => move(rows, i, i - 1) },
              { label: 'Xuống dưới', disabled: i === rows.length - 1, onClick: () => move(rows, i, i + 1) },
              ...DEMO_KINDS.filter((x) => x.id !== kind).map((x) => ({
                label: `Đổi sang: ${x.label}`,
                onClick: () => (setDemoRow(row, x.id, ui), store.touch()),
              })),
              { label: `Đổi UI sang: ${otherUi.label}`, onClick: () => (setDemoRow(row, kind, otherUi.id), store.touch()) },
              { label: 'Xoá hàng', danger: true, onClick: () => confirm('Xoá hàng ảnh này?') && (rows.splice(i, 1), store.touch()) },
            ]}
          />
        </header>
        <div class="demo-cells">
          ${spec.slots.map(([w, h], j) => {
            const c = row.cells[j] || (row.cells[j] = { image: '', caption: '' });
            return html`<div class="demo-cell" style=${{ flexGrow: w / h }}>
              <${Upload}
                kind="slot"
                ratio=${`${w} / ${h}`}
                hint=${`${w} × ${h}`}
                expect=${{ w: w * 2, h: h * 2 }}
                folder=${folder}
                name=${c.caption || `row${i + 1}-${j + 1}`}
                ...${bind(c, 'image')}
              />
              <${Input} placeholder="Page naming" ...${bind(c, 'caption')} />
            </div>`;
          })}
        </div>
      </div>`;
    })}
    <button type="button" class="add-block" onClick=${() => setPicking(true)}>+ Thêm hàng từ template</button>
    ${picking && html`<${DemoRowModal} onClose=${() => setPicking(false)} onPick=${(k, u) => (rows.push(newDemoRow(k, u)), store.touch())} />`}
  </div>`;
}

// ---------- General ----------
function General({ p }) {
  const folder = `projects/${p.slug}`;
  return html`<div class="split">
    <${Card} title="Thông tin chung">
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
      <div class="hero-uploads">
        <${Upload} kind="ratio" ratio="1200 / 512" label="Ảnh · Laptop" hint="1200 × 512" folder=${folder} name="hero" ...${bind(p, 'heroDesktop')} />
        <${Upload} kind="ratio" ratio="350 / 526" title="" label="Ảnh · Mobile" hint="File: hero-mobile@2x.png · 700 × 1052 (frame 350 × 526 @2x)" expect=${{ w: 700, h: 1052 }} folder=${folder} name="hero-m" ...${bind(p, 'heroMobile')} />
      </div>
      <${Upload} kind="ratio" ratio="768 / 360" label="Cover thẻ project" hint="768 × 360 · ≤ 500KB" folder=${folder} name="cover" ...${bind(p, 'cover')} />
      <${Row}>
        <${Input} label="Category" placeholder="AI · VIDEO · OCEANLABS" ...${bind(p, 'category')} />
        <${Input} label="Link ngoài" placeholder="https://" ...${bind(p, 'link')} />
      <//>
      <div class=${`switch-card ${p.external ? 'is-on' : ''}`}>
        <div>
          <strong>Mở link ngoài thay vì trang chi tiết</strong>
          <span>Bấm thẻ project trên website sẽ mở “Link ngoài” ở tab mới, không vào /portfolio/${p.slug}.</span>
        </div>
        <${Switch} checked=${!!p.external} onChange=${(v) => ((p.external = v), store.touch())} />
      </div>
      ${p.external && !String(p.link || '').trim() &&
      html`<p class="field-hint is-error">Chưa có Link ngoài — website sẽ vẫn mở trang chi tiết.</p>`}

      <${Divider} label="How it works" />
      <${Input} label="Tiêu đề" ...${bind(p.howItWorks, 'title')} />
      <${AccordionList}
        items=${p.howItWorks.steps}
        heading=${(s) => ({ title: s.name || '-', subtitle: s.description || '-' })}
        onRemove=${(i) => (p.howItWorks.steps.splice(i, 1), store.touch())}
        removeLabel="Xoá bước"
        renderBody=${(s) => html`
          <${Input} label="Tên bước" ...${bind(s, 'name')} />
          <${Input} label="Mô tả" ...${bind(s, 'description')} />
        `}
      />
      <${AddLink} block onClick=${() => (p.howItWorks.steps.push({ name: '', description: '' }), store.touch())}>Thêm bước<//>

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
            removeLabel="Xoá con số"
            renderBody=${(s) => html`
              <${Input} label="Con số" placeholder="4–5%" ...${bind(s, 'value')} />
              <${Input} label="Mô tả" placeholder="still active on day 30" ...${bind(s, 'description')} />
              <${Row}>
                <${Input} label="Nguồn" placeholder="AppsFlyer, Business of..." ...${bind(s, 'source')} />
                <${Input} label="Link" placeholder="/document" ...${bind(s, 'link')} />
              <//>
            `}
          />
          <${AddLink} block onClick=${() => (r.stats.push({ value: '', description: '', source: '', link: '' }), store.touch())}>Thêm con số<//>
          <${Divider} label="Blocks" />
          <${ResearchBlocks} p=${p} />
          ${r.rows.length > 0 &&
          html`<${Divider} label="Hàng ảnh (cũ)" />
            <p class="field-hint">Hàng ảnh từ phiên bản trước, vẫn hiện dưới các block. Có thể thay bằng block rồi xoá hàng.</p>
            <${ImageRows} rows=${r.rows} folder=${`projects/${p.slug}/research`} />`}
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
        heading=${(s) => ({ title: s.badge || '-', subtitle: s.title || '-' })}
        onRemove=${(i) => (d.sections.splice(i, 1), store.touch())}
        removeLabel="Xoá section"
        renderBody=${(s, i) => html`
          <${Input} label="Badge" ...${bind(s, 'badge')} />
          <${Input} label="Tiêu đề" ...${bind(s, 'title')} />
          <${Tags} label="Đã làm gì" value=${s.tags} onChange=${(v) => ((s.tags = v), store.touch())} />
          <${Divider} label="Các hàng ảnh" />
          <${DemoRows} rows=${s.rows} folder=${`projects/${p.slug}/demo-${i + 1}`} />
        `}
      />
      <${AddLink} onClick=${() => (d.sections.push({ badge: '', title: '', tags: [], rows: [] }), store.touch())}>Thêm section demo<//>

      <${Divider} label="Outcome" />
      <${Input} label="Badge" ...${bind(d.outcome, 'badge')} />
      <${Input} label="Tiêu đề" ...${bind(d.outcome, 'title')} />
      <${TextArea} label="Mô tả" ...${bind(d.outcome, 'description')} />
      <${Upload}
        kind="ratio"
        ratio="1200 / 675"
        label="Ảnh chân trang"
        hint="1200 × 675 · ≤ 500KB"
        folder=${`projects/${p.slug}`}
        name="outcome"
        ...${bind(d.outcome, 'image')}
      />
    <//>
    <${PreviewCard} path=${`portfolio/${p.slug}`}><${DemoPreview} p=${p} /><//>
  </div>`;
}

export function ProjectEditor({ p, tab }) {
  if (tab === 'research') return html`<${Research} p=${p} />`;
  if (tab === 'demo') return html`<${Demo} p=${p} />`;
  return html`<${General} p=${p} />`;
}
