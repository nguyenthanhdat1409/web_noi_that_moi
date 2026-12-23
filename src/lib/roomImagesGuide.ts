export const guides = {
  hero: ['Banner trang chủ', 'Home banner', 2400, 1150],
  desktop: ['Bìa phòng máy tính', 'Desktop room cover', 2400, 1100],
  mobile: ['Bìa phòng điện thoại', 'Mobile room cover', 1200, 900],
  tile: ['Thẻ phòng trang chủ', 'Home room tile', 1600, 1200],
  product: ['Ảnh sản phẩm', 'Product image', 1600, 2000],
  collection: ['Bộ sưu tập', 'Collection', 1200, 900],
  post: ['Bìa bài viết', 'Post cover', 2400, 1350],
  style: ['Bìa phong cách', 'Style cover', 2400, 1500],
  showroom: ['Showroom', 'Showroom', 1600, 1000],
  seo: ['Ảnh chia sẻ', 'Social preview', 1200, 630],
  logo: ['Logo', 'Logo', 640, 240],
  generic: ['Ảnh minh họa', 'Image', 1600, 1200],
} as const;
export type Guide = keyof typeof guides;

export function imageGuide(scope: string, field: string): Guide {
  if (scope === 'room-images') return field.endsWith('Mobile') ? 'mobile' : field.endsWith('Card') ? 'tile' : 'desktop';
  if (field === 'showroomImage') return 'showroom';
  if (field === 'moitLogo') return 'logo';
  if (scope === 'seo') return 'seo';
  if (scope === 'products') return 'product';
  if (scope === 'hero') return 'hero';
  if (scope === 'styles') return 'style';
  if (scope === 'spaces' || scope === 'navigation') return 'tile';
  if (scope === 'posts' || scope === 'banner' || scope === 'cta') return 'post';
  if (scope === 'product-collections' || scope === 'featuredCollections') return 'collection';
  return 'generic';
}

export function imageWarnings(guide: Guide, w: number, h: number, bytes: number, en: boolean) {
  const [, , width, height] = guides[guide];
  const warnings = [];
  if (w && h) {
    if (w < h && width > height) warnings.push(en ? 'Portrait image' : 'Ảnh dọc');
    if (w < width || h < height) warnings.push(en ? 'Below recommended resolution' : 'Ảnh nhỏ hơn khuyến nghị');
    if (guide === 'mobile' && w < 1600) warnings.push(en ? 'Under 1600 px wide. Use a separate desktop cover' : 'Rộng dưới 1600 px. Nên dùng bìa riêng cho máy tính');
    if (Math.abs((w / h) / (width / height) - 1) > .04) warnings.push(en ? 'Aspect ratio differs' : 'Khác tỷ lệ đề xuất');
  }
  if (bytes >= 2 * 1024 * 1024) warnings.push(en ? 'File ≥ 2 MB' : 'Tệp từ 2 MB trở lên');
  return warnings;
}
