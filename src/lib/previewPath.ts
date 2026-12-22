// Chỉ nhận đường dẫn nội bộ của các trang nội dung CMS.
export function validPreviewPath(path: string) {
  return /^\/(?:[\p{L}\p{N}_-]+(?:\/[\p{L}\p{N}_-]+)*\/?)?$/u.test(path) && !/^\/(admin|api|_next)(\/|$)/i.test(path);
}
