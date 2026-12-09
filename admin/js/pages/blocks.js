// Research blocks (Figma: CMS · Blocks + CMS · Project · Research).
// - BlocksPage: Thư viện block — tên, badge mặc định, vị trí cột cho phép, preview từng vị trí.
// - ResearchBlocks: danh sách block trong tab Research của 1 project.
import { html, useState } from '../vendor/standalone.module.js';
import { store, bind } from '../store.js';
import { Button, Card, Input, Select, Divider, Row, Upload, AccordionList, AddLink, Modal, RadioCard, Switch } from '../ui.js';
import { BlocksPreview } from '../preview.js';
import { BLOCK_TYPES, BLOCK_SIZES, typeOf, sizeOf, libraryOf, newBlock, changeBlockType } from '../seed.js';
import { hmwCount } from '../../../assets/site/research-blocks.js';

const sizeLabel = (id) => {
  const s = sizeOf(id);
  return `${s.label} · ${s.hint}`;
};
/** Số project đang dùng 1 loại block. */
const usage = (type) => store.projects.filter((p) => p.research?.blocks?.some((b) => b.type === type)).length;

// Ô trống cạnh block trong preview: block + blank cho đủ 1 hàng.
const BLANKS = { large: [], medium: ['tiny'], small: ['small'], tiny: ['tiny', 'tiny'] };

/** Dữ liệu preview: block đầu tiên có nội dung trong các project, không có thì dùng dữ liệu mẫu. */
function sampleBlock(type, lib) {
  for (const p of store.projects) {
    const b = p.research?.blocks?.find((x) => x.type === type && (type !== 'ia' || x.image));
    if (b) return { block: b, color: p.color };
  }
  return { block: { type, badge: lib.badge, ...typeOf(type).sample() }, color: 'yellow' };
}

// ---------- Trang Blocks ----------
export function BlocksPage({ type }) {
  const library = store.content.projects.blocks;
  const current = typeOf(type) ? type : BLOCK_TYPES[0].id;
  // Mục thư viện đang sửa: tạo trong projects.json nếu chưa có (dữ liệu cũ).
  let lib = library.find((l) => l.type === current);
  if (!lib) {
    lib = libraryOf(library, current);
    library.push(lib);
  }
  const toggle = (id) => {
    const on = lib.sizes.includes(id);
    if (on && lib.sizes.length === 1) return store.notify('Cần giữ ít nhất 1 vị trí cột.', 'info', 3000);
    lib.sizes = on ? lib.sizes.filter((s) => s !== id) : BLOCK_SIZES.map((s) => s.id).filter((s) => s === id || lib.sizes.includes(s));
    store.touch();
  };
  const { block, color } = sampleBlock(current, lib);

  return html`<div class="split split-lib">
    <${Card} title="Thư viện block">
      <nav class="lib-list">
        ${BLOCK_TYPES.map((t) => {
          const l = libraryOf(library, t.id);
          const n = usage(t.id);
          return html`<a class=${`lib-item ${t.id === current ? 'is-active' : ''}`} href=${`#/blocks/${t.id}`} aria-current=${t.id === current ? 'page' : undefined}>
            <span class="lib-text"><span>${l.name}</span><small>${t.description}</small></span>
            <small class="lib-count">${n} project</small>
          </a>`;
        })}
      </nav>
    <//>
    <${Card} title=${lib.name || typeOf(current).name}>
      <${Row}>
        <${Input} label="Tên block" ...${bind(lib, 'name')} />
        <${Input} label="Badge mặc định" ...${bind(lib, 'badge')} />
      <//>
      <${Divider} label="Vị trí cột cho phép" />
      <div class="check-cards">
        ${BLOCK_SIZES.map((s) => {
          const on = lib.sizes.includes(s.id);
          return html`<label class=${`check-card ${on ? 'is-checked' : ''}`}>
            <input type="checkbox" checked=${on} onChange=${() => toggle(s.id)} />
            <span><strong>${s.label}</strong><small>${s.hint}</small></span>
          </label>`;
        })}
      </div>
      <${Divider} label="Preview các section" />
      <div class="scale-list">
        ${lib.sizes.map(
          (id) => html`<div class="scale-row">
            <div class="scale-meta"><strong>${sizeOf(id).label}</strong><small>${sizeOf(id).hint}</small></div>
            <div class="scale-preview">
              <${BlocksPreview}
                width=${1200}
                color=${color}
                blocks=${[{ ...block, size: id, badge: block.badge || lib.badge }, ...BLANKS[id].map((s) => ({ type: 'blank', size: s }))]}
              />
            </div>
          </div>`,
        )}
      </div>
    <//>
  </div>`;
}

// ---------- Tab Research · Blocks ----------
function NewBlockModal({ onClose, onPick }) {
  const library = store.blockLibrary;
  const [type, setType] = useState(BLOCK_TYPES[0].id);
  const lib = libraryOf(library, type);
  const [size, setSize] = useState(lib.sizes[0]);
  const pickType = (t) => {
    setType(t);
    const sizes = libraryOf(library, t).sizes;
    if (!sizes.includes(size)) setSize(sizes[0]);
  };
  return html`<${Modal}
    title="Thêm block"
    description="Chọn loại block từ thư viện và vị trí cột. Các block xếp theo lưới: Large chiếm cả hàng, Medium 2/3, Small 1/2, Tiny 1/3."
    onClose=${onClose}
    footer=${html`<${Button} variant="outline" onClick=${onClose}>Huỷ<//>
      <${Button} onClick=${() => (onPick(type, size), onClose())}>Thêm block<//>`}
  >
    <span class="field-label">Loại block</span>
    <div class="radio-list">
      ${BLOCK_TYPES.map(
        (t) => html`<${RadioCard}
          name="block-type"
          checked=${type === t.id}
          onChange=${() => pickType(t.id)}
          title=${libraryOf(library, t.id).name}
          description=${t.description}
        />`,
      )}
    </div>
    <${Select} label="Vị trí cột" value=${size} onChange=${setSize} options=${lib.sizes.map((id) => ({ value: id, label: sizeLabel(id) }))} />
  <//>`;
}

function BlockFields({ b, folder }) {
  if (b.type === 'persona')
    return b.personas.map(
      (p, i) => html`<${Divider} label=${`Persona ${i + 1}`} />
        <${Row}>
          <${Input} label="Tên" placeholder="Minh Tuấn" ...${bind(p, 'name')} />
          <${Input} label="Tuổi · nghề" placeholder="27 · Marketer" ...${bind(p, 'meta')} />
        <//>
        <${Input} label="Trích dẫn" placeholder="“Money in 3 e-wallets…”" ...${bind(p, 'quote')} />
        <${Input} label="Tag" placeholder="Barrier · Friction" ...${bind(p, 'tag')} />`,
    );
  if (b.type === 'hmw') {
    const n = hmwCount(b.size);
    return html`${b.questions.slice(0, n).map((_, i) => html`<${Input} label=${`Câu hỏi ${i + 1}`} placeholder="…" ...${bind(b.questions, i)} />`)}
      ${n < 3 && html`<p class="field-hint">Vị trí ${sizeOf(b.size).label} hiện ${n} câu hỏi.</p>`}
      <${Input} label="Ghi chú" ...${bind(b, 'note')} />`;
  }
  if (b.type === 'barrier')
    return html`${b.pairs.map(
        (p, i) => html`<${Row}>
          <${Input} label=${`Rào cản ${i + 1}`} ...${bind(p, 'barrier')} />
          <${Input} label=${`Hướng giải quyết ${i + 1}`} ...${bind(p, 'pillar')} />
        <//>`,
      )}
      <${Input} label="Ghi chú" ...${bind(b, 'note')} />`;
  if (b.type === 'ia')
    return html`<${Upload}
        kind="ratio"
        ratio="1136 / 756"
        label="Ảnh sơ đồ IA"
        hint="Xuất từ Figma, rộng ≥ 2272px"
        folder=${folder}
        name="information-architecture"
        ...${bind(b, 'image')}
      />
      <${Input} label="Mô tả ảnh (alt)" placeholder="Sơ đồ cấu trúc thông tin của app" ...${bind(b, 'alt')} />`;
  return null;
}

export function ResearchBlocks({ p }) {
  const r = p.research;
  const library = store.blockLibrary;
  const [adding, setAdding] = useState(false);
  return html`<${AccordionList}
      items=${r.blocks}
      heading=${(b) => ({ title: libraryOf(library, b.type).name, subtitle: sizeLabel(b.size) })}
      onRemove=${(i) => (r.blocks.splice(i, 1), store.touch())}
      removeLabel="Xoá block"
      initialOpen=${-1}
      renderBody=${(b) => {
        const lib = libraryOf(library, b.type);
        const sizes = lib.sizes.includes(b.size) ? lib.sizes : [b.size, ...lib.sizes];
        return html`
          <${Row}>
            <${Select}
              label="Loại block"
              value=${b.type}
              onChange=${(t) => (changeBlockType(b, library, t), store.touch())}
              options=${BLOCK_TYPES.map((t) => ({ value: t.id, label: libraryOf(library, t.id).name }))}
            />
            <${Select}
              label="Vị trí cột"
              value=${b.size}
              onChange=${(v) => ((b.size = v), store.touch())}
              options=${sizes.map((id) => ({
                value: id,
                label: `${sizeOf(id).label} · ${sizeOf(id).short}${lib.sizes.includes(id) ? '' : ' (thư viện đã tắt)'}`,
              }))}
            />
          <//>
          <${Input} label="Badge" ...${bind(b, 'badge')} />
          <${Switch} label="Dùng màu neutral (thay màu theme project)" checked=${!!b.neutral} onChange=${(v) => ((b.neutral = v), store.touch())} />
          <${BlockFields} b=${b} folder=${`projects/${p.slug}/research`} />
        `;
      }}
    />
    <${AddLink} block onClick=${() => setAdding(true)}>Thêm block<//>
    ${adding &&
    html`<${NewBlockModal}
      onClose=${() => setAdding(false)}
      onPick=${(type, size) => (r.blocks.push(newBlock(library, type, size)), store.touch())}
    />`}`;
}
