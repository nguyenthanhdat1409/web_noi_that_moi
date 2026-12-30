/**
 * TẠM THỜI (góp ý cửa hàng 30/12/2026): thương hiệu có website riêng → mọi link tới trang /thuong-hieu/<slug> trên web
 * (menu, trang Thương hiệu, ô Mền gối nhung ở trang chủ…) mở thẳng website đó ở tab mới. Xem components/i18n/Link.tsx.
 * Trang /thuong-hieu/<slug> vẫn còn. Muốn dẫn vào trang của mình như cũ: xoá dòng tương ứng ở đây.
 */
export const BRAND_SITES: Readonly<Record<string, string>> = {
  '/thuong-hieu/men-goi-nhung': 'https://mengoinhung.com/',
  // Website này chưa chạy được https.
  '/thuong-hieu/black-or-white': 'http://blackorwhite.vietazco.com/',
};
