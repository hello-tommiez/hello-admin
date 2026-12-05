import { html, useState } from '../vendor/standalone.module.js';
import { store } from '../store.js';
import { Icon } from '../icons.js';

// Trang About của website (gốc site, admin nằm ở /admin/).
const SITE_HOME = '../';
const NEW_TOKEN_URL = 'https://github.com/settings/personal-access-tokens/new';

export function LoginPage() {
  const { owner, repo } = store.config;
  const [token, setToken] = useState('');
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!token.trim() || busy) return;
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

  // Thiết kế không có nút đăng nhập: nhấn Enter trong ô token để gửi (nút submit ẩn bên dưới).
  return html`<main class="login">
    <form class="login-card" onSubmit=${submit} aria-busy=${busy}>
      <span class="logo login-logo">
        <img src="assets/monogram.svg" alt="" class="logo-mono" />
        <img src="assets/wordmark.svg" alt="TM Studio" class="logo-word" />
      </span>

      <div class="login-heading">
        <h1>Đăng nhập CMS</h1>
        <p>Dùng GitHub token có quyền ghi vào repo ${owner}/${repo}.</p>
      </div>

      <div class="login-fields">
        <div class="login-field">
          <label class="field-label" for="token">GitHub token</label>
          <div class=${`input input-lg ${error ? 'is-error' : ''}`}>
            <span class="input-icon">${Icon.github(20)}</span>
            <input
              id="token"
              type="password"
              autocomplete="current-password"
              placeholder="github_pat_..."
              value=${token}
              onInput=${(e) => setToken(e.target.value)}
              disabled=${busy}
              aria-invalid=${!!error}
              aria-describedby=${error ? 'token-msg' : busy ? 'token-busy' : undefined}
              autofocus
            />
          </div>
          ${error && html`<p id="token-msg" class="field-hint is-error" role="alert">${error}</p>`}
          ${busy && html`<p id="token-busy" class="field-hint" role="status">Đang kiểm tra token…</p>`}
        </div>

        <label class="checkbox">
          <input type="checkbox" checked=${remember} onChange=${(e) => setRemember(e.target.checked)} />
          Ghi nhớ đăng nhập
        </label>
      </div>

      <button type="submit" class="sr-only" tabindex="-1">Đăng nhập</button>

      <hr class="login-divider" />

      <div class="login-actions">
        <a class="btn btn-sm btn-ghost" href=${SITE_HOME}>← Về website</a>
        <a class="login-link" href=${NEW_TOKEN_URL} target="_blank" rel="noopener">Generate new token</a>
      </div>
    </form>
  </main>`;
}
