/**
 * Gắn thời điểm cập nhật vào URL file media (?v=...). Payload giữ nguyên tên file khi cắt ảnh / đổi tiêu điểm,
 * nên nếu URL không đổi thì CDN và trình duyệt tiếp tục trả ảnh cũ. URL mới = ảnh mới hiện ngay, cache vẫn để dài được.
 */
export function versionedMediaUrl(url: string, updatedAt: unknown): string {
  if (!url.startsWith('/api/media/file/')) return url;
  const version = typeof updatedAt === 'string' ? Date.parse(updatedAt) : NaN;
  if (Number.isNaN(version)) return url;
  return `${url}${url.includes('?') ? '&' : '?'}v=${version}`;
}
