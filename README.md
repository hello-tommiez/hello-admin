# TM Studio · CMS (`/admin`)

CMS cho portfolio **hello-tommiez.github.io**, dựng theo thiết kế Figma *TM · Resume - Portfolio → 🛠 CMS*.

- Chạy hoàn toàn trên GitHub Pages: không server, không bước build.
- Đăng nhập bằng **GitHub token** (fine-grained personal access token).
- Bấm **Save** (hoặc `⌘/Ctrl + S`) = **1 commit** vào repo, gồm mọi file JSON đã sửa và ảnh mới upload. GitHub Pages build lại sau ~1–2 phút.

## Cấu trúc

```
admin/                ← copy nguyên thư mục này vào gốc repo GitHub Pages
  index.html
  config.js           ← owner / repo / branch / ai được đăng nhập
  css/admin.css
  js/
    app.js            ← shell, sidebar, topbar, router (#/about/hero …)
    store.js          ← đăng nhập, tải và lưu dữ liệu
    github.js         ← GitHub REST + Git Data API (1 commit cho nhiều file)
    seed.js           ← dữ liệu mặc định (lấy từ thiết kế)
    ui.js, icons.js   ← component: Input, Tags, Upload, Accordion, Modal…
    preview.js        ← preview nháp (Desktop / Mobile)
    pages/            ← About, Projects, Portfolio, Site settings, Login
    vendor/           ← Preact + htm (13KB, đã vendor sẵn, không dùng CDN)
content/              ← dữ liệu website mà CMS đọc và ghi
  site.json           ← email, LinkedIn, CV, menu, footer, SEO
  about.json          ← hero, experiences, skills, education, contact
  portfolio.json      ← intro, featured, banner TM System, more projects
  projects.json       ← toàn bộ case study (general, research, demo)
assets/uploads/…      ← ảnh upload từ CMS (tự tạo khi Save)
```

## Cài đặt

1. **Copy** hai thư mục `admin/` và `content/` vào gốc repo `hello-tommiez.github.io`, rồi commit và push.
2. Mở `admin/config.js` và kiểm tra `owner`, `repo`, `branch`, `allowedUsers`.
3. Vào `https://hello-tommiez.github.io/admin/`.

> Nếu site dùng Jekyll (mặc định của GitHub Pages), thư mục `admin/` vẫn được phục vụ bình thường. Nếu site build bằng Vite/Next/Astro…, đặt `admin/` và `content/` vào thư mục static (`public/`), và cho CMS ghi vào đúng đường dẫn đó bằng cách đổi `contentDir`/`uploadsDir` trong `config.js` (ví dụ `public/content`).

## Tạo token để đăng nhập

1. Mở GitHub → **Settings → Developer settings → Fine-grained tokens → Generate new token**
   (https://github.com/settings/personal-access-tokens/new).
2. **Repository access**: *Only select repositories* → `hello-tommiez.github.io`.
3. **Permissions → Repository permissions → Contents**: *Read and write*.
4. Đặt hạn dùng (ví dụ 90 ngày), Generate, copy token và dán vào trang đăng nhập CMS.

Token chỉ lưu trong trình duyệt (`sessionStorage`, hoặc `localStorage` nếu tick "Ghi nhớ trên máy này") và chỉ gửi tới `api.github.com`. CMS từ chối đăng nhập nếu tài khoản không nằm trong `allowedUsers` hoặc không có quyền ghi vào repo.

## Cho website đọc dữ liệu

Website public chỉ cần fetch các file JSON:

```js
const about = await fetch('/content/about.json').then((r) => r.json());
const { items: projects } = await fetch('/content/projects.json').then((r) => r.json());
// ảnh: đường dẫn trong repo, ví dụ "assets/uploads/projects/qvid/hero-xxxx.webp" → src="/assets/uploads/…"
```

Schema xem trong `admin/js/seed.js` (đây cũng là dữ liệu ban đầu trong `content/`).

## Chạy thử local

```bash
node .claude/serve.mjs
```

Mở http://localhost:8788/admin/?demo — **chế độ demo** đọc `content/*.json` local, không cần token, và Save không ghi gì lên GitHub.

## Ghi chú

- **Media / Graphic**: thiết kế chưa có layout nên hai mục này đang để "sắp có".
- Xoá ảnh trong CMS chỉ gỡ khỏi nội dung; file cũ vẫn nằm trong `assets/uploads/`.
- Nếu Save báo "Repo vừa có commit khác", chỉ cần bấm Save lại.
