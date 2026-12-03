// Cấu hình CMS — sửa cho khớp repo GitHub Pages của bạn.
export default {
  // Repo chứa website (GitHub Pages)
  owner: 'hello-tommiez',
  repo: 'hello-admin',
  branch: 'main',

  // Nơi CMS đọc/ghi dữ liệu và ảnh (đường dẫn trong repo)
  contentDir: 'content',
  uploadsDir: 'assets/uploads',

  // URL website public (nút "Xem website" + preview link)
  siteUrl: 'https://hello-tommiez.github.io/hello-admin',

  // Chỉ cho các tài khoản GitHub này đăng nhập. Để [] = ai có quyền push vào repo đều vào được.
  allowedUsers: ['hello-tommiez'],
};
