import config from '../config.js';
import { GitHub, DemoGitHub } from './github.js';
import { seed, defaultLibrary, normalizeBlock } from './seed.js';
import { SEO_PAGES, applySeo } from './seo-html.js';

const TOKEN_KEY = 'tm-cms-token';
const EXPIRES_KEY = 'tm-cms-token-expires';
const REMEMBER_MS = 30 * 24 * 60 * 60 * 1000; // "Ghi nhớ đăng nhập" = 30 ngày
const FILES = ['site', 'about', 'portfolio', 'projects'];
const clone = (o) => JSON.parse(JSON.stringify(o));

export const store = {
  config,
  gh: null,
  user: null,
  status: 'boot', // boot | login | loading | ready
  content: {},
  original: {}, // JSON string đã có trên repo (null = file chưa tồn tại)
  uploads: new Map(), // path trong repo -> { dataUrl, base64, owner } — owner = ảnh chính mà bản phụ (srcset) thuộc về
  saving: false,
  toast: null,
  listeners: new Set(),

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  },
  emit() {
    this.listeners.forEach((fn) => fn());
  },
  /** Gọi sau mỗi lần sửa content để re-render. */
  touch() {
    this.emit();
  },

  notify(message, kind = 'info', ms = 5000) {
    const toast = { message, kind, id: Date.now() };
    this.toast = toast;
    this.emit();
    if (ms) {
      setTimeout(() => {
        if (this.toast === toast) {
          this.toast = null;
          this.emit();
        }
      }, ms);
    }
  },

  // ---------- Auth ----------
  // Token "ghi nhớ" trong localStorage chỉ còn hiệu lực tới thời điểm EXPIRES_KEY.
  rememberExpired() {
    try {
      if (!localStorage.getItem(TOKEN_KEY)) return false;
      const exp = Number(localStorage.getItem(EXPIRES_KEY));
      return !exp || Date.now() >= exp;
    } catch {
      return false;
    }
  },

  clearToken() {
    try {
      sessionStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(EXPIRES_KEY);
    } catch {}
  },

  savedToken() {
    try {
      if (this.rememberExpired()) {
        this.clearToken();
        return null;
      }
      return sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },

  // Kiểm tra định kỳ: hết 30 ngày thì tự đăng xuất kể cả khi tab vẫn mở.
  watchExpiry() {
    clearInterval(this._expiryTimer);
    this._expiryTimer = setInterval(() => {
      if (this.status !== 'login' && this.rememberExpired()) {
        this.clearToken();
        this.logout(true);
        this.notify('Phiên ghi nhớ 30 ngày đã hết hạn. Vui lòng đăng nhập lại.', 'info', 6000);
      }
    }, 60 * 1000);
  },

  async login(token, remember) {
    const gh = new GitHub(token.trim(), config);
    let user, repo;
    try {
      user = await gh.getUser();
    } catch (e) {
      throw new Error(e.status === 401 ? 'Token không hợp lệ hoặc đã hết hạn.' : e.message);
    }
    if (config.allowedUsers.length && !config.allowedUsers.map((u) => u.toLowerCase()).includes(user.login.toLowerCase())) {
      throw new Error(`Tài khoản @${user.login} không có quyền vào CMS này.`);
    }
    try {
      repo = await gh.getRepo();
    } catch (e) {
      throw new Error(
        e.status === 404
          ? `Token không truy cập được repo ${config.owner}/${config.repo}. Kiểm tra mục "Repository access".`
          : e.message,
      );
    }
    if (repo.permissions && !repo.permissions.push) {
      throw new Error(`@${user.login} không có quyền ghi vào ${config.owner}/${config.repo}.`);
    }
    try {
      sessionStorage.setItem(TOKEN_KEY, token.trim());
      if (remember) {
        // Giữ hạn cũ khi tự đăng nhập lại lúc mở trang; chỉ đặt hạn mới khi người dùng tick lại.
        const exp = Number(localStorage.getItem(EXPIRES_KEY));
        const keep = localStorage.getItem(TOKEN_KEY) === token.trim() && exp > Date.now();
        localStorage.setItem(TOKEN_KEY, token.trim());
        if (!keep) localStorage.setItem(EXPIRES_KEY, String(Date.now() + REMEMBER_MS));
      } else {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(EXPIRES_KEY);
      }
    } catch {}
    this.watchExpiry();
    this.gh = gh;
    this.user = user;
    await this.load();
  },

  logout(force = false) {
    if (!force && this.isDirty() && !confirm('Có thay đổi chưa lưu. Vẫn đăng xuất?')) return;
    clearInterval(this._expiryTimer);
    this.clearToken();
    this.gh = null;
    this.user = null;
    this.content = {};
    this.original = {};
    this.uploads.clear();
    this.status = 'login';
    this.emit();
  },

  async boot() {
    if (new URLSearchParams(location.search).has('demo')) {
      this.gh = new DemoGitHub(config);
      this.user = await this.gh.getUser();
      await this.load();
      this.notify('Chế độ demo: Save sẽ không ghi lên GitHub.', 'info', 6000);
      return;
    }
    const token = this.savedToken();
    if (!token) {
      this.status = 'login';
      return this.emit();
    }
    try {
      this.status = 'loading';
      this.emit();
      await this.login(token, !!localStorage.getItem(TOKEN_KEY));
    } catch (e) {
      this.clearToken();
      this.status = 'login';
      this.notify(e.message, 'error');
    }
  },

  // ---------- Content ----------
  /** File CMS ghi vào (dataDir — không nằm trong folder code nên upload code không ghi đè). */
  filePath(key) {
    return `${config.dataDir || config.contentDir}/${key}.json`;
  },
  /** File mặc định đi kèm code — chỉ đọc khi dataDir chưa có. */
  defaultPath(key) {
    return `${config.contentDir}/${key}.json`;
  },

  async readFile(key) {
    const data = await this.gh.readJson(this.filePath(key));
    if (data) return { data, from: 'data' };
    if (this.defaultPath(key) !== this.filePath(key)) {
      const def = await this.gh.readJson(this.defaultPath(key));
      if (def) return { data: def, from: 'content' };
    }
    return { data: null, from: null };
  },

  async load() {
    this.status = 'loading';
    this.emit();
    const results = await Promise.all(FILES.map((k) => this.readFile(k)));
    this.missing = [];
    this.legacy = [];
    FILES.forEach((k, i) => {
      const { from } = results[i];
      const data = migrate(k, results[i].data);
      if (from === 'data') {
        this.content[k] = data;
        this.original[k] = JSON.stringify(data);
      } else if (from === 'content') {
        // Chưa có file trong dataDir: dùng dữ liệu cũ ở content/, Save sẽ ghi sang dataDir.
        this.content[k] = data;
        this.original[k] = null;
        this.legacy.push(k);
      } else {
        this.content[k] = clone(seed[k]);
        this.original[k] = null;
        this.missing.push(k);
      }
    });
    this.uploads.clear();
    this.status = 'ready';
    this.emit();
  },

  isDirty(key) {
    if (key) return JSON.stringify(this.content[key]) !== this.original[key];
    return FILES.some((k) => this.isDirty(k)) || this.pendingUploads().length > 0;
  },

  /** Ảnh đã chọn nhưng chưa commit, và vẫn còn được dùng trong content. */
  pendingUploads() {
    const all = JSON.stringify(this.content);
    return [...this.uploads.keys()].filter((p) => {
      const u = this.uploads.get(p);
      return !u.committed && all.includes(JSON.stringify(u.owner));
    });
  },

  async save() {
    if (this.saving || !this.isDirty()) return;
    this.saving = true;
    this.emit();
    try {
      const changed = FILES.filter((k) => this.isDirty(k));
      const images = this.pendingUploads();
      const files = [
        ...changed.map((k) => ({ path: this.filePath(k), text: JSON.stringify(this.content[k], null, 2) + '\n' })),
        ...images.map((p) => ({ path: p, base64: this.uploads.get(p).base64 })),
        ...(changed.includes('site') ? await this.seoHtmlFiles() : []),
      ];
      const mains = images.filter((p) => this.uploads.get(p).owner === p).length;
      const parts = [...changed, ...(mains ? [`${mains} ảnh`] : [])];
      const commit = await this.gh.commit(files, `cms: cập nhật ${parts.join(', ')}`);
      changed.forEach((k) => (this.original[k] = JSON.stringify(this.content[k])));
      // Giữ dataURL để hiển thị đến khi Pages build xong, nhưng đánh dấu đã commit.
      images.forEach((p) => (this.uploads.get(p).committed = true));
      this.missing = [];
      this.legacy = [];
      this.notify(`Đã lưu · commit ${commit.sha.slice(0, 7)} — website build lại sau ~1–2 phút.`, 'success', 7000);
    } catch (e) {
      const conflict = e.status === 409 || e.status === 422;
      const noWrite = e.status === 403 && /personal access token/i.test(e.message);
      this.notify(
        conflict
          ? 'Repo vừa có commit khác. Thử Save lại.'
          : noWrite
            ? `Lưu thất bại: token chưa có quyền ghi. Sửa token → Permissions → Contents: "Read and write" cho repo ${config.repo}, rồi đăng nhập lại.`
            : `Lưu thất bại: ${e.message}`,
        'error',
        9000,
      );
    } finally {
      this.saving = false;
      this.emit();
    }
  },

  /**
   * Zalo/Facebook không chạy JS khi tạo ô xem trước link → ghi SEO vào <head> tĩnh của các trang HTML.
   * File chưa có khối SEO:BEGIN … SEO:END (code cũ) thì bỏ qua.
   */
  async seoHtmlFiles() {
    const seo = this.content.site?.seo || {};
    const out = await Promise.all(
      SEO_PAGES.map(async (p) => {
        try {
          const text = await this.gh.readText(p.path);
          const next = text && applySeo(text, seo, p, config.siteUrl);
          return next && next !== text ? { path: p.path, text: next } : null;
        } catch (e) {
          console.warn('Không cập nhật được SEO cho', p.path, e);
          return null;
        }
      }),
    );
    return out.filter(Boolean);
  },

  // ---------- Ảnh ----------
  /** owner: ảnh chính (giá trị lưu trong JSON). Bản phụ chỉ được commit khi ảnh chính còn được dùng. */
  addUpload(path, dataUrl, owner = path) {
    this.uploads.set(path, { dataUrl: owner === path ? dataUrl : '', base64: dataUrl.split(',')[1], owner, committed: false });
  },

  imgUrl(path) {
    if (!path) return '';
    if (/^(https?:|data:)/.test(path)) return path;
    const u = this.uploads.get(path);
    if (u) return u.dataUrl;
    return `https://raw.githubusercontent.com/${config.owner}/${config.repo}/${config.branch}/${path}`;
  },

  // ---------- Helpers ----------
  get blockLibrary() {
    return this.content.projects?.blocks || [];
  },
  get projects() {
    return this.content.projects?.items || [];
  },
  project(slug) {
    return this.projects.find((p) => p.slug === slug);
  },
};

/** Binding cho input: obj[key] <-> value */
/** Nâng cấp dữ liệu cũ: experiences.project (1 slug) → projects (mảng slug). */
function migrate(k, d) {
  if (k === 'about')
    d?.experiences?.items?.forEach((it) => {
      if (!Array.isArray(it.projects)) it.projects = it.project ? [it.project] : [];
      delete it.project;
    });
  // Research blocks: thư viện block (projects.json · blocks) + research.blocks của từng project.
  if (k === 'projects' && d) {
    if (!Array.isArray(d.blocks)) d.blocks = defaultLibrary();
    d.items?.forEach((p) => {
      if (!p.research) return;
      if (!Array.isArray(p.research.blocks)) p.research.blocks = [];
      if (!Array.isArray(p.research.rows)) p.research.rows = [];
      p.research.blocks.forEach(normalizeBlock);
    });
  }
  return d;
}

export const bind = (obj, key) => ({
  value: obj[key] ?? '',
  onChange: (v) => {
    obj[key] = v;
    store.touch();
  },
});
