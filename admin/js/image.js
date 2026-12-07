// Tối ưu ảnh ngay trong trình duyệt trước khi commit — không server, không thư viện.
//
// Chế độ "responsive" (mặc định): từ 1 file gốc (bao nhiêu MB cũng được) tạo nhiều bề rộng,
// mỗi bản WebP chất lượng cao. Website dùng srcset nên mỗi thiết bị chỉ tải bản vừa đủ nét.
// Thông tin cần cho website được ghi ngay trong tên file, nên JSON vẫn chỉ lưu 1 đường dẫn:
//
//   <stem>.<W>x<H>.<màu>.webp        ← bản lớn nhất (giá trị lưu trong JSON, cũng là src mặc định)
//   <stem>.<W>x<H>.<màu>.w960.webp   ← các bản nhỏ hơn
//
// Chế độ "single": 1 file cố định định dạng/kích thước (ảnh chia sẻ, favicon, icon app).

/** Bề rộng các bản phụ. Bản lớn nhất = min(ảnh gốc, MAX_W). */
export const STEPS = [480, 960, 1440, 1920];
export const MAX_W = 2560;
const MAX_PIXELS = 16_000_000; // giới hạn canvas an toàn (Safari ~16.7M px)
const QUALITY = 0.9;

/** Ảnh nào giữ nguyên, không xử lý (ảnh động, vector). */
export const keepAsIs = (file) => /image\/(gif|svg\+xml)/.test(file.type);

const canvas = (w, h) => {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};

function draw(src, w, h) {
  const c = canvas(w, h);
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, 0, 0, w, h);
  return c;
}

/** Thu nhỏ chất lượng cao: giảm một nửa nhiều lần rồi mới về đúng kích thước (tránh răng cưa, nhoè chữ). */
function resize(src, sw, sh, tw, th) {
  let cur = src;
  let cw = sw;
  let ch = sh;
  while (cw / 2 >= tw) {
    cw = Math.round(cw / 2);
    ch = Math.round(ch / 2);
    cur = draw(cur, cw, ch);
  }
  return cw === tw && ch === th && cur !== src ? cur : draw(cur, tw, th);
}

async function decode(file) {
  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch {
      /* fallback bên dưới */
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

const encode = (c, type, quality) =>
  c.convertToBlob
    ? c.convertToBlob({ type, quality })
    : new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Không mã hoá được ảnh'))), type, quality));

/** Màu trung bình (placeholder khi ảnh chưa tải) + ảnh có trong suốt không. */
function inspect(c) {
  const small = draw(c, 16, 16).getContext('2d').getImageData(0, 0, 16, 16).data;
  let r = 0, g = 0, b = 0, n = 0, alpha = false;
  for (let i = 0; i < small.length; i += 4) {
    if (small[i + 3] < 250) alpha = true;
    if (small[i + 3] === 0) continue;
    r += small[i];
    g += small[i + 1];
    b += small[i + 2];
    n++;
  }
  const hex = n ? [r, g, b].map((v) => Math.round(v / n).toString(16).padStart(2, '0')).join('') : 'ffffff';
  return { hex, alpha };
}

const blobToDataUrl = (blob) =>
  new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = () => rej(r.error);
    r.readAsDataURL(blob);
  });

const EXT = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' };

/** WebP nếu trình duyệt mã hoá được (Chrome/Edge/Firefox/Safari mới); không thì JPEG / PNG (nếu có nền trong suốt). */
async function encodeBest(c, alpha) {
  const webp = await encode(c, 'image/webp', QUALITY);
  if (webp.type === 'image/webp') return webp;
  return alpha ? encode(c, 'image/png') : encode(c, 'image/jpeg', QUALITY);
}

/** Thông tin đọc lại từ tên file (dùng chung với website: assets/site/site.js). */
export const RESPONSIVE_RE = /\.(\d+)x(\d+)\.([0-9a-f]{6})\.(webp|jpg|png)$/i;

/**
 * stem: đường dẫn không đuôi, ví dụ "assets/uploads/projects/qvid/hero-lx3k".
 * Trả về { path, files: [{ path, dataUrl }], summary }. files[0] là bản chính (path).
 */
export async function processResponsive(file, stem) {
  const src = await decode(file);
  const sw = src.width;
  const sh = src.height;
  const scale = Math.min(1, MAX_W / sw, Math.sqrt(MAX_PIXELS / (sw * sh)));
  const W = Math.max(1, Math.round(sw * scale));
  const H = Math.max(1, Math.round(sh * scale));

  // Bản lớn nhất trước, các bản nhỏ cắt dần từ bản ngay trên (nhanh và nét).
  const widths = [W, ...STEPS.filter((w) => w < W * 0.85).reverse()];
  let prev = { c: src, w: sw, h: sh };
  const canvases = [];
  for (const w of widths) {
    const h = Math.max(1, Math.round((H * w) / W));
    const c = resize(prev.c, prev.w, prev.h, w, h);
    canvases.push({ c, w });
    prev = { c, w, h };
  }
  src.close?.();

  const { hex, alpha } = inspect(canvases.at(-1).c);
  const files = [];
  let ext = null;
  for (const { c, w } of canvases) {
    const blob = await encodeBest(c, alpha);
    ext ??= EXT[blob.type] || 'webp';
    const base = `${stem}.${W}x${H}.${hex}`;
    const path = w === W ? `${base}.${ext}` : `${base}.w${w}.${ext}`;
    files.push({ path, dataUrl: await blobToDataUrl(blob), size: blob.size });
  }
  const total = files.reduce((s, f) => s + f.size, 0);
  return {
    path: files[0].path,
    files,
    summary: `${sw}×${sh} → ${files.length} bản ${ext.toUpperCase()} (${widths.join(' / ')}px) · bản lớn nhất ${kb(files[0].size)}, tổng ${kb(total)}`,
  };
}

/** 1 file: type 'image/jpeg' | 'image/png' | 'image/webp', thu nhỏ để không vượt maxW × maxH. */
export async function processSingle(file, stem, { type = 'image/jpeg', maxW = 1200, maxH = maxW * 4 } = {}) {
  const src = await decode(file);
  const scale = Math.min(1, maxW / src.width, maxH / src.height);
  const w = Math.max(1, Math.round(src.width * scale));
  const h = Math.max(1, Math.round(src.height * scale));
  const c = resize(src, src.width, src.height, w, h);
  src.close?.();
  let blob = await encode(c, type, QUALITY);
  if (blob.type !== type) blob = await encode(c, 'image/png');
  const path = `${stem}.${EXT[blob.type] || 'png'}`;
  return { path, files: [{ path, dataUrl: await blobToDataUrl(blob), size: blob.size }], summary: `${w}×${h} · ${kb(blob.size)}` };
}

/** Giữ nguyên file (GIF động, SVG). */
export async function processRaw(file, stem) {
  const ext = (file.name.match(/\.[a-z0-9]+$/i)?.[0] || '.png').toLowerCase();
  const path = `${stem}${ext}`;
  return { path, files: [{ path, dataUrl: await blobToDataUrl(file), size: file.size }], summary: `giữ nguyên · ${kb(file.size)}` };
}

export const kb = (n) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)}MB` : `${Math.round(n / 1024)}KB`);
