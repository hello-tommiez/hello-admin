// Cấu hình CMS — sửa cho khớp repo GitHub Pages của bạn.
export default {
  // Repo chứa website (GitHub Pages)
  owner: 'hello-tommiez',
  repo: 'hello-admin',
  branch: 'main',

  // Nơi CMS GHI dữ liệu (đường dẫn trong repo). Thư mục này chỉ CMS tạo trên GitHub —
  // KHÔNG để trong folder code local, nên upload code thủ công sẽ không ghi đè dữ liệu đã nhập.
  dataDir: 'data',
  // Dữ liệu mặc định (đi kèm code). CMS/website chỉ dùng khi dataDir chưa có file.
  contentDir: 'content',
  // Thư mục ảnh upload từ CMS
  uploadsDir: 'assets/uploads',

  // URL website public (nút "Xem website" + preview link)
  siteUrl: 'https://hello-tommiez.github.io/hello-admin',

  // Chỉ cho các tài khoản GitHub này đăng nhập. Để [] = ai có quyền push vào repo đều vào được.
  allowedUsers: ['hello-tommiez'],
};
