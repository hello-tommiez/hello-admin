import { html, useState, useRef, useEffect } from './vendor/standalone.module.js';
import { Icon } from './icons.js';
import { store } from './store.js';
import { processResponsive, processSingle, processRaw, keepAsIs, RESPONSIVE_RE } from './image.js';

let uid = 0;
const useId = () => useRef(`f${++uid}`).current;

// ---------- Primitives ----------
export const Button = ({ variant = 'primary', size = 'md', class: cls = '', children, ...p }) =>
  html`<button type="button" class=${`btn btn-${variant} btn-${size} ${cls}`} ...${p}>${children}</button>`;

export const AddLink = ({ onClick, children, block }) =>
  html`<button type="button" class=${block ? 'add-block' : 'add-link'} onClick=${onClick}>+ ${children}</button>`;

export const Divider = ({ label }) =>
  html`<div class="divider" role="presentation">
    <span class="divider-line short"></span>${label && html`<span class="divider-label">${label}</span>`}<span
      class="divider-line"
    ></span>
  </div>`;

export function Field({ label, hint, error, warn, children, id }) {
  return html`<div class="field">
    ${label && html`<label class="field-label" for=${id}>${label}</label>`} ${children}
    ${error ? html`<p class="field-hint is-error">${error}</p>` : hint && html`<p class="field-hint">${hint}</p>`}
    ${!error && warn && html`<p class="field-hint is-warn">${warn}</p>`}
  </div>`;
}

export function Input({ label, hint, value, onChange, prefix, placeholder, type = 'text', stripPrefix }) {
  const id = useId();
  const shown = stripPrefix && value?.startsWith(prefix) ? value.slice(prefix.length) : value;
  const input = html`<div class="input">
    ${prefix && html`<span class="input-prefix">${prefix}</span>`}
    <input
      id=${id}
      type=${type}
      value=${shown ?? ''}
      placeholder=${placeholder}
      onInput=${(e) => {
        const v = e.target.value;
        onChange(stripPrefix && v ? prefix + v.replace(/^https?:\/\//, '') : v);
      }}
    />
  </div>`;
  return label ? html`<${Field} label=${label} hint=${hint} id=${id}>${input}<//>` : input;
}

export function TextArea({ label, hint, value, onChange, rows = 3, placeholder }) {
  const id = useId();
  const ref = useRef();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.max(96, el.scrollHeight + 2) + 'px';
  }, [value]);
  const ta = html`<textarea
    ref=${ref}
    id=${id}
    class="textarea"
    rows=${rows}
    placeholder=${placeholder}
    value=${value ?? ''}
    onInput=${(e) => onChange(e.target.value)}
  ></textarea>`;
  return label ? html`<${Field} label=${label} hint=${hint} id=${id}>${ta}<//>` : ta;
}

export function Select({ label, value, onChange, options, placeholder }) {
  const id = useId();
  const el = html`<div class="select">
    <select id=${id} value=${value ?? ''} onChange=${(e) => onChange(e.target.value)}>
      ${placeholder !== undefined && html`<option value="">${placeholder}</option>`}
      ${options.map((o) => html`<option value=${o.value}>${o.label}</option>`)}
    </select>
    ${Icon.chevronDown(18)}
  </div>`;
  return label ? html`<${Field} label=${label} id=${id}>${el}<//>` : el;
}

export const Switch = ({ checked, onChange, label }) =>
  html`<label class="switch">
    <button
      type="button"
      role="switch"
      aria-checked=${!!checked}
      class=${`switch-track ${checked ? 'on' : ''}`}
      onClick=${() => onChange(!checked)}
    >
      <span class="switch-thumb"></span>
    </button>
    ${label && html`<span>${label}</span>`}
  </label>`;

export const Row = ({ children }) => html`<div class="row">${children}</div>`;

// ---------- Tags ----------
export function Tags({ label, value = [], onChange }) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');
  const commit = () => {
    const parts = draft
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length) onChange([...value, ...parts]);
    setDraft('');
  };
  return html`<div class="field">
    ${label && html`<span class="field-label">${label}</span>`}
    <div class="tags">
      ${value.map(
        (t, i) => html`<span class="tag">
          ${t}
          <button
            type="button"
            aria-label=${`Xoá ${t}`}
            onClick=${() => onChange(value.filter((_, j) => j !== i))}
          >
            ${Icon.close(14)}
          </button>
        </span>`,
      )}
      ${adding
        ? html`<input
            class="tag-input"
            autofocus
            value=${draft}
            placeholder="Nhập rồi Enter"
            onInput=${(e) => setDraft(e.target.value)}
            onKeyDown=${(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                commit();
              } else if (e.key === 'Escape') setAdding(false);
              else if (e.key === 'Backspace' && !draft && value.length) onChange(value.slice(0, -1));
            }}
            onBlur=${() => {
              commit();
              setAdding(false);
            }}
          />`
        : html`<button type="button" class="tag tag-add" onClick=${() => setAdding(true)}>
            ${Icon.plus(14)} Add tag
          </button>`}
    </div>
  </div>`;
}

// ---------- Layout ----------
export const Card = ({ eyebrow, title, description, children, class: cls = '', action }) =>
  html`<section class=${`card ${cls}`}>
    <header class="card-header">
      <div>
        ${eyebrow && html`<p class="card-eyebrow">${eyebrow}</p>`}
        <h2 class="card-title">${title}</h2>
        ${description && html`<p class="card-desc">${description}</p>`}
      </div>
      ${action}
    </header>
    <div class="card-fields">${children}</div>
  </section>`;

export const Tabs = ({ items, active }) =>
  html`<nav class="tabs" role="tablist">
    ${items.map((t) =>
      t.disabled
        ? html`<span class="tab is-disabled" aria-disabled="true">${t.label}</span>`
        : html`<a
            role="tab"
            aria-selected=${t.id === active}
            class=${`tab ${t.id === active ? 'is-active' : ''}`}
            href=${t.href}
            >${t.label}</a
          >`,
    )}
  </nav>`;

export const Segmented = ({ options, value, onChange }) =>
  html`<div class="segmented" role="radiogroup">
    ${options.map(
      (o) => html`<button
        type="button"
        role="radio"
        aria-checked=${o.value === value}
        class=${o.value === value ? 'is-active' : ''}
        onClick=${() => onChange(o.value)}
      >
        ${o.label}
      </button>`,
    )}
  </div>`;

// ---------- Accordion list (sortable) ----------
export function move(arr, from, to) {
  if (to < 0 || to >= arr.length) return;
  const [x] = arr.splice(from, 1);
  arr.splice(to, 0, x);
  store.touch();
}

/**
 * Danh sách accordion: kéo-thả để đổi thứ tự, mỗi mục mở/đóng được.
 * renderBody(item, index), heading(item) -> {title, subtitle}
 */
export function AccordionList({ items, heading, renderBody, onRemove, removeLabel = 'Xoá mục này', initialOpen = 0, sortable = true }) {
  const [open, setOpen] = useState(initialOpen);
  const [dragFrom, setDragFrom] = useState(null);
  const [over, setOver] = useState(null);
  const handleRef = useRef(false);

  return html`<div class="acc-list">
    ${items.map((item, i) => {
      const { title, subtitle } = heading(item, i);
      const isOpen = open === i;
      return html`<div
        class=${`acc ${isOpen ? 'is-open' : ''} ${over === i && dragFrom !== i ? 'is-over' : ''}`}
        draggable=${sortable}
        onDragStart=${(e) => {
          if (!handleRef.current) return e.preventDefault();
          setDragFrom(i);
          e.dataTransfer.effectAllowed = 'move';
        }}
        onDragOver=${(e) => {
          if (dragFrom === null) return;
          e.preventDefault();
          setOver(i);
        }}
        onDrop=${(e) => {
          e.preventDefault();
          if (dragFrom !== null && dragFrom !== i) {
            move(items, dragFrom, i);
            if (open === dragFrom) setOpen(i);
          }
          setDragFrom(null);
          setOver(null);
        }}
        onDragEnd=${() => {
          handleRef.current = false;
          setDragFrom(null);
          setOver(null);
        }}
      >
        <div class="acc-head">
          ${sortable &&
          html`<span
            class="acc-grip"
            title="Kéo để đổi thứ tự"
            onMouseDown=${() => (handleRef.current = true)}
            onMouseUp=${() => (handleRef.current = false)}
            >${Icon.grip()}</span
          >`}
          <button type="button" class="acc-toggle" aria-expanded=${isOpen} onClick=${() => setOpen(isOpen ? -1 : i)}>
            <span class="acc-text">
              <span class="acc-title">${title || html`<em>Chưa đặt tên</em>`}</span>
              ${subtitle && html`<span class="acc-sub">${subtitle}</span>`}
            </span>
            ${isOpen ? Icon.chevronUp() : Icon.chevronDown()}
          </button>
        </div>
        ${isOpen &&
        html`<div class="acc-body">
          ${renderBody(item, i)}
          ${onRemove &&
          html`<button
            type="button"
            class="danger-link"
            onClick=${() => {
              if (confirm(`${removeLabel}?`)) {
                onRemove(i);
                setOpen(-1);
              }
            }}
          >
            ${Icon.trash()} ${removeLabel}
          </button>`}
        </div>`}
      </div>`;
    })}
  </div>`;
}

// ---------- Upload ----------
const slugify = (s) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, '-')
    .replace(/^-+|-+$/g, '');
export { slugify };

/**
 * kind: 'tile' (ô 104px) | 'portrait' (144 × 180) | 'dropzone' (khung lớn)
 *       | 'ratio' (rộng theo cột, cao theo tỷ lệ `ratio`, vd "1200 / 630", "1 / 1")
 *       | 'slot' (ô ảnh hàng demo: "Upload" + kích thước `hint` trong khung, ảnh hiện trọn — contain)
 *       ratio + title="" = khung chỉ có icon (ô hẹp).
 * expect: { w, h } = kích thước nên có → cảnh báo nếu ảnh nhỏ hơn hoặc lệch tỉ lệ > 5%.
 * folder: thư mục con trong uploadsDir; name: tên file gợi ý (không đuôi)
 * output: bỏ trống = tự tạo nhiều kích thước WebP cho srcset (không giới hạn dung lượng file gốc);
 *         { type, maxW, maxH } = 1 file cố định (ảnh chia sẻ, favicon, icon app).
 */
export function Upload({ label, value, onChange, folder = 'misc', name, kind = 'tile', hint, title, ratio, output, expect }) {
  const inputRef = useRef();
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const id = useId();

  const pick = async (file) => {
    if (!file || busy) return;
    if (!file.type.startsWith('image/')) return setError('Chỉ nhận file ảnh.');
    setError('');
    setInfo('');
    setBusy(true);
    const base = name ? slugify(name) : slugify(file.name.replace(/\.[^.]+$/, '')) || 'image';
    const stem = `${store.config.uploadsDir}/${folder}/${base}-${Date.now().toString(36)}`;
    try {
      const res = keepAsIs(file)
        ? await processRaw(file, stem)
        : output
          ? await processSingle(file, stem, output)
          : await processResponsive(file, stem);
      res.files.forEach((f) => store.addUpload(f.path, f.dataUrl, res.path));
      setInfo(res.summary);
      onChange(res.path);
    } catch (e) {
      console.error(e);
      setError(`Không xử lý được ảnh: ${e.message || e}`);
    } finally {
      setBusy(false);
    }
  };

  const zoneProps = {
    onClick: () => inputRef.current.click(),
    onDragOver: (e) => {
      e.preventDefault();
      setDrag(true);
    },
    onDragLeave: () => setDrag(false),
    onDrop: (e) => {
      e.preventDefault();
      setDrag(false);
      pick(e.dataTransfer.files[0]);
    },
  };

  const src = store.imgUrl(value);
  const file = html`<input
    ref=${inputRef}
    id=${id}
    type="file"
    accept="image/*"
    hidden
    onChange=${(e) => {
      pick(e.target.files[0]);
      e.target.value = '';
    }}
  />`;

  const ratioStyle = (kind === 'ratio' || kind === 'slot') && ratio ? { aspectRatio: ratio } : null;
  let body;
  if (value) {
    body = html`<div class=${`upload-preview ${kind} ${busy ? 'is-busy' : ''}`} style=${ratioStyle}>
      <img src=${src} alt="" />
      <div class="upload-actions">
        <button type="button" onClick=${() => inputRef.current.click()}>Đổi ảnh</button>
        <button type="button" aria-label="Xoá ảnh" onClick=${() => onChange('')}>${Icon.close(14)}</button>
      </div>
    </div>`;
  } else if (kind === 'ratio') {
    // Khung dashed theo tỷ lệ ảnh thật (trang Site · SEO & chia sẻ)
    body = html`<button type="button" class=${`upload-zone ratio ${drag ? 'is-drag' : ''} ${busy ? 'is-busy' : ''} ${error ? 'is-error' : ''}`} style=${ratioStyle} aria-label=${`Upload ${label || 'ảnh'}`} ...${zoneProps}>
      <span class="upload-icon">${Icon.cloud(24)}</span>
      ${title !== '' && html`<strong>${title || 'Click to upload'}</strong>`}
    </button>`;
  } else if (kind === 'slot') {
    body = html`<button type="button" class=${`upload-zone slot ${drag ? 'is-drag' : ''} ${busy ? 'is-busy' : ''} ${error ? 'is-error' : ''}`} style=${ratioStyle} ...${zoneProps}>
      <span class="upload-icon">${Icon.cloud(20)}</span>
      <strong>${title || 'Upload'}</strong>
      ${hint && html`<small>${hint}</small>`}
    </button>`;
  } else if (kind === 'banner') {
    // Khung dashed cao 132px, rộng theo cột (trang Portfolio · TM System banner)
    body = html`<button type="button" class=${`upload-zone banner ${drag ? 'is-drag' : ''} ${busy ? 'is-busy' : ''} ${error ? 'is-error' : ''}`} aria-label=${title ? undefined : `Upload ${label || 'ảnh'}`} ...${zoneProps}>
      <span class="upload-icon">${Icon.cloud(24)}</span>
      ${title && html`<strong>${title}</strong>`}
    </button>`;
  } else if (kind === 'dropzone') {
    body = html`<button type="button" class=${`upload-zone dropzone ${drag ? 'is-drag' : ''} ${busy ? 'is-busy' : ''} ${error ? 'is-error' : ''}`} ...${zoneProps}>
      <span class="upload-icon">${Icon.cloud(22)}</span>
      <strong>Kéo thả ${name ? `${folder.split('/').pop()}/${name}.webp` : 'ảnh vào đây'}</strong>
      <span class="upload-hint">${hint || 'File gốc, không giới hạn dung lượng — CMS tự tối ưu'}</span>
    </button>`;
  } else {
    body = html`<button type="button" class=${`upload-zone ${kind} ${drag ? 'is-drag' : ''} ${busy ? 'is-busy' : ''} ${error ? 'is-error' : ''}`} ...${zoneProps}>
      ${Icon.plus(22)}
      <span>Upload</span>
    </button>`;
  }

  const status = busy ? 'Đang tối ưu ảnh…' : kind === 'slot' ? '' : info;
  // Kích thước ảnh đã lưu nằm trong tên file (…/ten.1456x818.abc123.webp)
  let warn = '';
  const dims = expect && !busy && value?.match(RESPONSIVE_RE);
  if (dims) {
    const [W, H] = [Number(dims[1]), Number(dims[2])];
    const off = Math.abs(W / H / (expect.w / expect.h) - 1);
    if (W < expect.w || H < expect.h) warn = `Ảnh ${W} × ${H} nhỏ hơn ${expect.w} × ${expect.h}.`;
    else if (off > 0.05) warn = `Ảnh lệch tỉ lệ ${Math.round(off * 100)}% so với ${expect.w} × ${expect.h}.`;
  }
  return html`<${Field}
    label=${label}
    error=${error}
    warn=${warn}
    hint=${error ? '' : status || (kind !== 'dropzone' && kind !== 'slot' ? hint : '')}
    id=${id}
  >
    ${file}${body}
  <//>`;
}

// ---------- Modal ----------
export function Modal({ title, description, onClose, children, footer, class: cls = '' }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
  return html`<div class="overlay" onClick=${(e) => e.target === e.currentTarget && onClose()}>
    <div class=${`modal ${cls}`} role="dialog" aria-modal="true" aria-label=${title}>
      <header class="modal-header">
        <div>
          <h2>${title}</h2>
          ${description && html`<p>${description}</p>`}
        </div>
        <button type="button" class="icon-btn" aria-label="Đóng" onClick=${onClose}>${Icon.close(20)}</button>
      </header>
      <div class="modal-body">${children}</div>
      ${footer && html`<footer class="modal-footer">${footer}</footer>`}
    </div>
  </div>`;
}

export const RadioCard = ({ checked, onChange, title, description, name }) =>
  html`<label class=${`radio-card ${checked ? 'is-checked' : ''}`}>
    <input type="radio" name=${name} checked=${checked} onChange=${onChange} />
    <span>
      <strong>${title}</strong>
      <small>${description}</small>
    </span>
  </label>`;

// ---------- Menu "..." ----------
export function MoreMenu({ items }) {
  const [open, setOpen] = useState(false);
  const ref = useRef();
  useEffect(() => {
    if (!open) return;
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);
  return html`<div class="more" ref=${ref}>
    <button type="button" class="icon-btn" aria-label="Tuỳ chọn" aria-expanded=${open} onClick=${() => setOpen(!open)}>
      ${Icon.more()}
    </button>
    ${open &&
    html`<div class="more-menu" role="menu">
      ${items.map(
        (it) => html`<button
          type="button"
          role="menuitem"
          class=${it.danger ? 'is-danger' : ''}
          disabled=${it.disabled}
          onClick=${() => {
            setOpen(false);
            it.onClick();
          }}
        >
          ${it.label}
        </button>`,
      )}
    </div>`}
  </div>`;
}

// ---------- Danh sách project chọn từ mục Project (kéo để sắp xếp, × để bỏ) ----------
export function ProjectPicker({ label, list }) {
  const [adding, setAdding] = useState(false);
  const [from, setFrom] = useState(null);
  const options = store.projects.filter((p) => !list.includes(p.slug)).map((p) => ({ value: p.slug, label: p.name }));
  return html`<div class="field">
    <span class="field-label">${label}</span>
    ${list.length > 0 &&
    html`<div class="picked-list">
      ${list.map((slug, i) => {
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
          </div>
          <button type="button" class="icon-btn" aria-label="Bỏ project" onClick=${() => (list.splice(i, 1), store.touch())}>
            ${Icon.close(16)}
          </button>
        </div>`;
      })}
    </div>`}
    ${adding
      ? html`<${Select}
          value=""
          placeholder="Chọn project đã tạo ở mục Project..."
          options=${options}
          onChange=${(v) => (v && (list.push(v), store.touch()), setAdding(false))}
        />`
      : options.length > 0 && html`<${AddLink} onClick=${() => setAdding(true)}>Thêm project<//>`}
  </div>`;
}
