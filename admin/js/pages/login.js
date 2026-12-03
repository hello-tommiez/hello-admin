import { html, useState } from '../vendor/standalone.module.js';
import { store } from '../store.js';
import { Icon } from '../icons.js';
import { Button } from '../ui.js';

export function LoginPage() {
  const { owner, repo } = store.config;
  const [token, setToken] = useState('');
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!token.trim()) return;
    setBusy(true);
    setError('');
    try {
      await store.login(token, remember);
    } catch (err) {
      setError(err.message);
      store.status = 'login';
      store.emit();
    } finally {
      setBusy(false);
    }
  };

  const newTokenUrl = 'https://github.com/settings/personal-access-tokens/new';

  return html`<main class="login">
    <form class="login-card" onSubmit=${submit}>
      <div class="brand">
        <span class="logo"><img src="assets/monogram.svg" alt="" class="logo-mono" /><img src="assets/wordmark.svg" alt="TM Studio" class="logo-word" /></span>
        <span class="brand-host">${owner}.github.io</span>
      </div>
      <div>
        <h1>Đăng nhập CMS</h1>
        <p class="card-desc">Dùng GitHub token có quyền ghi vào repo <strong>${owner}/${repo}</strong>. Mỗi lần Save = 1 commit.</p>
      </div>

      <div class="field">
        <label class="field-label" for="token">GitHub token</label>
        <div class=${`input ${error ? 'is-error' : ''}`}>
          <span class="input-icon">${Icon.github(18)}</span>
          <input
            id="token"
            type="password"
            autocomplete="current-password"
            placeholder="github_pat_…"
            value=${token}
            onInput=${(e) => setToken(e.target.value)}
            autofocus
          />
        </div>
        ${error && html`<p class="field-hint is-error" role="alert">${error}</p>`}
      </div>

      <label class="checkbox">
        <input type="checkbox" checked=${remember} onChange=${(e) => setRemember(e.target.checked)} />
        Ghi nhớ trên máy này
      </label>

      <${Button} size="lg" type="submit" class="btn-block" disabled=${busy || !token.trim()}>
        ${busy ? 'Đang kiểm tra…' : 'Đăng nhập bằng GitHub'}
      <//>

      <details class="help">
        <summary>Tạo token thế nào?</summary>
        <ol>
          <li>Mở <a href=${newTokenUrl} target="_blank" rel="noopener">GitHub → Fine-grained tokens → Generate new token</a>.</li>
          <li><b>Repository access</b>: Only select repositories → <code>${repo}</code>.</li>
          <li><b>Permissions → Repository → Contents</b>: Read and write.</li>
          <li>Generate, copy token và dán vào ô trên.</li>
        </ol>
        <p>Token chỉ lưu trong trình duyệt này và chỉ gửi tới api.github.com.</p>
      </details>
    </form>
  </main>`;
}
