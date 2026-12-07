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
data/                 ← dữ liệu CMS ghi (CHỈ có trên GitHub, do CMS tạo khi Save — không để trong folder code)
content/              ← dữ liệu mặc định đi kèm code (chỉ dùng khi data/ chưa có file)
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

## Website public (About · Portfolio · Project)

Dựng theo Figma *TM · Resume - Portfolio* (About, Portfolio · Overview, Portfolio · Perfima). HTML + JS thuần, không build; đọc dữ liệu từ `content/*.json` nên mọi chỉnh sửa trong CMS hiện ra sau khi GitHub Pages build xong.

```
index.html                 ← About (home)       · content/about.json (+ projects.json cho thẻ project)
portfolio/index.html       ← Portfolio overview · content/portfolio.json + projects.json
portfolio/project/index.html  ← Project detail (?p=<slug>)
404.html                   ← GitHub Pages trả file này cho /portfolio/<slug>/ → mở đúng project
assets/site/
  site.css                 ← token + layout (desktop 1440 · tablet · mobile 390)
  site.js                  ← đọc JSON, header/footer, menu mobile, card project, escape HTML
  about.js, portfolio.js, project.js
  img/                     ← logo, icon, hình banner TM's System
```

- Link project: `/portfolio/<slug>/`. Next project = 2 project kế tiếp theo thứ tự trên trang Portfolio (featured → more).
- Màu project (`color` trong CMS) đổi toàn bộ màu nhấn của trang detail (badge, tile, ô gallery, outcome).
- Banner TM's System: nếu CMS chưa có ảnh banner thì website tự dựng banner bằng code theo thiết kế; có ảnh thì dùng ảnh.
- Đường dẫn file là tương đối (404.html tự tìm gốc site) → chạy được cả ở gốc domain lẫn trong thư mục repo, ví dụ `hello-tommiez.github.io/hello-admin/`. Nhớ để `repo` và `siteUrl` trong `admin/config.js` khớp với repo thật.

## Chạy thử local

```bash
node .claude/serve.mjs
```

Website: http://localhost:8788/ · CMS: http://localhost:8788/admin/?demo — **chế độ demo** đọc `content/*.json` local, không cần token, và Save không ghi gì lên GitHub.

## Upload code thủ công mà không mất dữ liệu CMS

- CMS ghi vào `data/*.json` trên GitHub. Folder code local **không có** thư mục `data/`, nên upload code (kể cả upload lại `content/`) không đè lên dữ liệu đã nhập.
- Website và CMS đọc `data/` trước, chỉ khi chưa có mới dùng `content/`.
- Lần đầu sau khi cập nhật, CMS hiện thông báo "Đang đọc dữ liệu từ content/…": kiểm tra lại rồi bấm **Save** một lần để tạo `data/`.
- Không tạo/upload thư mục `data/` từ máy local.

## SEO & ô xem trước khi chia sẻ link (Zalo, Facebook…)

- Zalo/Facebook/Messenger **không chạy JavaScript** khi tạo ô xem trước, chỉ đọc `<head>` tĩnh trong HTML.
- Vì vậy các trang `index.html`, `portfolio/index.html`, `portfolio/project/index.html`, `404.html` có khối `<!-- SEO:BEGIN … SEO:END -->`. Mỗi lần Save *Site settings*, CMS ghi lại khối này (cùng commit) bằng `admin/js/seo-html.js`: title, description, `og:*`, `twitter:*`, favicon; ảnh dùng URL tuyệt đối từ `siteUrl`.
- Upload code thủ công sẽ ghi đè khối này bằng bản local → sau khi upload, vào CMS sửa/Save *Site settings* một lần nếu SEO local đã cũ.
- Zalo lưu cache ô xem trước theo link: khi test, share link mới (vd. thêm `?v=2`).

## Ghi chú

- **Media / Graphic**: thiết kế chưa có layout nên hai mục này đang để "sắp có".
- Xoá ảnh trong CMS chỉ gỡ khỏi nội dung; file cũ vẫn nằm trong `assets/uploads/`.
- Nếu Save báo "Repo vừa có commit khác", chỉ cần bấm Save lại.

## Ảnh upload (tự tối ưu)

Không giới hạn dung lượng file gốc — cứ kéo thả PNG/JPG xuất từ Figma. Trước khi commit, CMS (`admin/js/image.js`) tự xử lý ngay trong trình duyệt:

- Thu nhỏ chất lượng cao về tối đa 2560px, tạo thêm các bản 1920 / 1440 / 960 / 480px, mã hoá WebP chất lượng 0.9 (trình duyệt không mã hoá được WebP → JPEG/PNG).
- Thông tin ghi trong tên file: `hero-xxx.2560x1092.e3e9f7.webp` (bản lớn nhất, lưu trong JSON) + `hero-xxx.2560x1092.e3e9f7.w960.webp`… → website dựng `srcset`/`sizes`, giữ chỗ bằng `aspect-ratio` và màu nền trung bình, nên không giật layout và mỗi thiết bị chỉ tải bản vừa đủ nét.
- Ảnh chia sẻ → 1 file JPEG 1200px; favicon / icon app → PNG 512px. GIF và SVG giữ nguyên.
- File gốc không được commit. Ảnh cũ (tên thường) vẫn hiển thị như trước.
