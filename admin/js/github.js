// Thin client cho GitHub REST API — chạy hoàn toàn trên trình duyệt.
const API = 'https://api.github.com';

export class GitHubError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function utf8ToBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin);
}

/**
 * Chế độ demo (admin/?demo): đọc content/*.json cạnh thư mục admin, không ghi gì lên GitHub.
 * Dùng để xem thử giao diện khi chạy local.
 */
export class DemoGitHub {
  constructor(config) {
    Object.assign(this, config);
  }
  async getUser() {
    return { login: 'demo', avatar_url: '' };
  }
  async getRepo() {
    return { permissions: { push: true } };
  }
  async readJson(path) {
    const res = await fetch(`../${path}`, { cache: 'no-store' });
    return res.ok ? res.json() : null;
  }
  async readText(path) {
    const res = await fetch(`../${path}`, { cache: 'no-store' });
    return res.ok ? res.text() : null;
  }
  async commit(files, message) {
    console.info('[demo] commit bỏ qua:', message, files.map((f) => f.path));
    await new Promise((r) => setTimeout(r, 400));
    return { sha: 'demo000000' };
  }
}

export class GitHub {
  constructor(token, { owner, repo, branch }) {
    this.token = token;
    this.owner = owner;
    this.repo = repo;
    this.branch = branch;
  }

  get repoPath() {
    return `/repos/${this.owner}/${this.repo}`;
  }

  async req(path, { method = 'GET', body, accept } = {}) {
    const init = {
      method,
      headers: {
        Authorization: `Bearer ${this.token}`,
        Accept: accept || 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
    };
    // "Failed to fetch" = lỗi mạng (rớt kết nối, VPN/proxy, extension chặn) — không có response.
    // Mọi bước ghi ở đây đều an toàn để gửi lại (blob/tree/commit trùng nội dung, PATCH ref cùng sha),
    // nên thử lại vài lần trước khi báo lỗi.
    let res;
    for (let attempt = 0; ; attempt++) {
      try {
        res = await fetch(API + path, init);
        break;
      } catch (e) {
        if (attempt >= 2) {
          const step = path.replace(this.repoPath, '').split('?')[0] || path;
          throw new GitHubError(
            0,
            `không kết nối được GitHub (${method} ${step}). Kiểm tra mạng/VPN, tắt extension chặn quảng cáo cho trang này rồi Save lại.`,
          );
        }
        await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
      }
    }
    if (!res.ok) {
      let msg = res.statusText;
      try {
        msg = (await res.json()).message || msg;
      } catch {}
      throw new GitHubError(res.status, msg);
    }
    if (res.status === 204) return null;
    return accept && accept.includes('raw') ? res.text() : res.json();
  }

  getUser() {
    return this.req('/user');
  }

  getRepo() {
    return this.req(this.repoPath);
  }

  /** Đọc file text trong repo. Trả về null nếu file chưa tồn tại. */
  async readText(path) {
    try {
      return await this.req(`${this.repoPath}/contents/${encodeURI(path)}?ref=${encodeURIComponent(this.branch)}`, {
        accept: 'application/vnd.github.raw+json',
      });
    } catch (e) {
      if (e.status === 404) return null;
      throw e;
    }
  }

  /** Đọc file JSON trong repo. Trả về null nếu file chưa tồn tại. */
  async readJson(path) {
    const text = await this.readText(path);
    return text == null ? null : JSON.parse(text);
  }

  /**
   * Ghi nhiều file trong MỘT commit (Git Data API).
   * files: [{ path, text }] hoặc [{ path, base64 }]
   */
  async commit(files, message) {
    const ref = await this.req(`${this.repoPath}/git/ref/heads/${encodeURIComponent(this.branch)}`);
    const parentSha = ref.object.sha;
    const parent = await this.req(`${this.repoPath}/git/commits/${parentSha}`);

    // Tạo blob song song (tối đa 4 request cùng lúc) — mỗi ảnh có nhiều bản srcset.
    const tree = new Array(files.length);
    let next = 0;
    const worker = async () => {
      while (next < files.length) {
        const i = next++;
        const f = files[i];
        const blob = await this.req(`${this.repoPath}/git/blobs`, {
          method: 'POST',
          body: { content: f.base64 ?? utf8ToBase64(f.text), encoding: 'base64' },
        });
        tree[i] = { path: f.path, mode: '100644', type: 'blob', sha: blob.sha };
      }
    };
    await Promise.all(Array.from({ length: Math.min(4, files.length) }, worker));

    const newTree = await this.req(`${this.repoPath}/git/trees`, {
      method: 'POST',
      body: { base_tree: parent.tree.sha, tree },
    });
    const newCommit = await this.req(`${this.repoPath}/git/commits`, {
      method: 'POST',
      body: { message, tree: newTree.sha, parents: [parentSha] },
    });
    await this.req(`${this.repoPath}/git/refs/heads/${encodeURIComponent(this.branch)}`, {
      method: 'PATCH',
      body: { sha: newCommit.sha },
    });
    return newCommit;
  }
}
