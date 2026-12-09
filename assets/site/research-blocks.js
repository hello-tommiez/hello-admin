// Research blocks (Figma: Local components → 05 · CMS blocks · Persona, How Might We, Barrier & Pillar, Information Architecture).
// Dùng chung cho website (assets/site/project.js) và preview trong CMS (admin/js/preview.js):
// module thuần, không import gì, trả về chuỗi HTML đã escape. Style ở research-blocks.css.

// ---------- Vị trí cột ----------
// Lưới 6 cột (gap 16): full = 6, 2/3 = 4, 1/2 = 3, 1/3 = 2.
export const BLOCK_SIZES = [
  { id: 'large', label: 'Large', hint: 'Section full', short: '1/1', span: 6 },
  { id: 'medium', label: 'Medium', hint: 'Section chiếm 2/3', short: '2/3', span: 4 },
  { id: 'small', label: 'Small', hint: 'Section chiếm 1/2', short: '1/2', span: 3 },
  { id: 'tiny', label: 'Tiny', hint: 'Section chiếm 1/3', short: '1/3', span: 2 },
];
export const sizeOf = (id) => BLOCK_SIZES.find((s) => s.id === id) || BLOCK_SIZES[0];

// ---------- Loại block ----------
// name / badge / sizes là mặc định của Thư viện block (CMS → Blocks sửa được; lưu trong projects.json · blocks).
// fields() = dữ liệu rỗng của 1 block mới; sample() = dữ liệu mẫu cho preview thư viện.
export const BLOCK_TYPES = [
  {
    id: 'persona',
    name: 'Persona',
    description: 'Nghiên cứu người dùng',
    badge: '3 proto-personas',
    sizes: ['large', 'medium'],
    fields: () => ({ personas: [0, 1, 2].map(() => ({ name: '', meta: '', quote: '', tag: '' })) }),
    sample: () => ({
      personas: [
        { name: 'Minh Tuấn', meta: '27 · Marketer', quote: '“Money in 3 e-wallets, 2 cards. No time to log it all.”', tag: 'Barrier · Friction' },
        { name: 'Linh Đan', meta: '22 · Creator', quote: '“I keep saving… until a TikTok deal shows up.”', tag: 'Barrier · Impulse' },
        { name: 'Hoàng Nam', meta: '30 · Freelancer', quote: '“Irregular income. No bank login for a new app.”', tag: 'Barrier · Trust' },
      ],
    }),
  },
  {
    id: 'hmw',
    name: 'How Might We',
    description: 'Câu hỏi định hướng thiết kế',
    badge: 'How might we',
    sizes: ['large', 'medium', 'tiny'],
    fields: () => ({ questions: ['', '', ''], note: '' }),
    sample: () => ({
      questions: [
        '…let people log a spend in 3 seconds, without asking for bank access?',
        '…show one honest total across every wallet and card?',
        '…nudge people before the buy, not after the overspend?',
      ],
      note: 'Primary of five “How might we” questions',
    }),
  },
  {
    id: 'barrier',
    name: 'Barrier & Pillar',
    description: 'Rào cản → hướng giải quyết',
    badge: 'Barrier → Pillar',
    sizes: ['medium', 'small'],
    fields: () => ({ pairs: [0, 1, 2, 3].map(() => ({ barrier: '', pillar: '' })), note: '' }),
    sample: () => ({
      pairs: [
        { barrier: 'Manual entry is a chore', pillar: 'Voice & chat capture' },
        { barrier: 'Money in too many wallets', pillar: 'One honest total' },
        { barrier: 'Apps react after the overspend', pillar: 'Nudge before the buy' },
        { barrier: 'Afraid to link a bank', pillar: 'Value before bank access' },
      ],
      note: 'Every number is a hypothesis until validated with interviews.',
    }),
  },
  {
    id: 'ia',
    name: 'Information Architecture',
    description: 'Cấu trúc thông tin',
    badge: 'Information Architecture',
    sizes: ['large', 'small'],
    fields: () => ({ image: '', alt: '' }),
    sample: () => ({ image: '', alt: '' }),
  },
];
export const typeOf = (id) => BLOCK_TYPES.find((t) => t.id === id);

/** Số câu hỏi How Might We theo vị trí cột: full 3 · 2/3 và 1/2 2 · 1/3 1. */
export const hmwCount = (size) => ({ large: 3, medium: 2, small: 2, tiny: 1 })[size] || 3;

// ---------- HTML ----------
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
const has = (v) => Boolean(v && String(v).trim());

const badge = (text, cls) => (has(text) ? `<span class="rb-badge ${cls}">${esc(text)}</span>` : '');
const note = (text, cls = '') => (has(text) ? `<p class="rb-note ${cls}">${esc(text)}</p>` : '');
// Chữ cái avatar = chữ cái đầu của từ cuối trong tên (Minh Tuấn → T, Linh Đan → Đ).
const initial = (name) => (String(name || '').trim().split(/\s+/).pop() || '?').charAt(0).toUpperCase();

function persona(b) {
  const list = (b.personas || []).filter((p) => has(p.name) || has(p.quote));
  if (!list.length) return '';
  return `${badge(b.badge, 'rb-badge--strong')}
    <div class="rb-persona__cards">
      ${list
        .map(
          (p) => `<div class="rb-card rb-persona">
            <div class="rb-persona__body">
              <div class="rb-persona__who">
                <span class="rb-avatar" aria-hidden="true">${esc(initial(p.name))}</span>
                <div class="rb-persona__name">
                  <strong>${esc(p.name)}</strong>
                  ${has(p.meta) ? `<span>${esc(p.meta)}</span>` : ''}
                </div>
              </div>
              ${has(p.quote) ? `<p class="rb-persona__quote">${esc(p.quote)}</p>` : ''}
            </div>
            ${badge(p.tag, 'rb-badge--soft')}
          </div>`,
        )
        .join('')}
    </div>`;
}

function hmw(b) {
  const qs = (b.questions || []).slice(0, hmwCount(b.size)).filter(has);
  if (!qs.length) return '';
  return `${badge(b.badge, 'rb-badge--on-strong')}
    <div class="rb-hmw__questions">
      ${qs.map((q, i) => `${i ? '<span class="rb-hmw__divider" aria-hidden="true"></span>' : ''}<p>${esc(q)}</p>`).join('')}
    </div>
    ${note(b.note, 'rb-note--on-strong')}`;
}

function barrier(b) {
  const pairs = (b.pairs || []).filter((p) => has(p.barrier) || has(p.pillar));
  if (!pairs.length) return '';
  return `${badge(b.badge, 'rb-badge--strong')}
    <ul class="rb-pairs" role="list">
      ${pairs
        .map(
          (p) => `<li class="rb-pair">
            <span class="rb-card rb-pair__barrier">${esc(p.barrier)}</span>
            <span class="rb-arrow" aria-label="leads to"></span>
            <span class="rb-pair__pillar">${esc(p.pillar)}</span>
          </li>`,
        )
        .join('')}
    </ul>
    ${note(b.note)}`;
}

function ia(b, img) {
  if (!has(b.image) && !img.placeholder) return '';
  const media = has(b.image) ? img(b.image, b.alt || b.badge || 'Information architecture') : img.placeholder('Information Architecture');
  return `${badge(b.badge, 'rb-badge--strong')}<div class="rb-ia__media">${media}</div>`;
}

const RENDER = { persona, hmw, barrier, ia };

/**
 * Lưới block. blocks: [{ type, size, badge, neutral?, ...dữ liệu theo loại }] — neutral: dùng màu neutral thay màu project — type 'blank' = ô trống (preview thư viện).
 * img(path, alt) → chuỗi <img>; img.placeholder(label) (tuỳ chọn) → khung giữ chỗ khi chưa có ảnh.
 */
export function renderBlocks(blocks = [], img = () => '') {
  const items = blocks
    .map((b) => {
      const size = sizeOf(b.size);
      if (b.type === 'blank') return `<div class="rb-blank" style="--span:${size.span}" aria-hidden="true"></div>`;
      const inner = RENDER[b.type]?.(b, img);
      const tone = b.neutral ? ' data-tone="neutral"' : '';
      return inner ? `<div class="rb-block rb-${b.type}-block" data-size="${size.id}"${tone} style="--span:${size.span}">${inner}</div>` : '';
    })
    .filter(Boolean);
  return items.length ? `<div class="rb-grid">${items.join('')}</div>` : '';
}
