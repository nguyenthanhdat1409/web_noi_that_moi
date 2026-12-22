// Shared by the preview routes, middleware and exit bar. The URL timestamp
// identifies the preview navigation, never grants access on its own.
export const PREVIEW_SECONDS = 30 * 60;
export const PREVIEW_PARAM = 'lf-preview';
export const PREVIEW_COOKIE = 'lf-preview';
export const PREVIEW_HEADER = 'x-lf-preview-until';
export const BYPASS_COOKIE = '__prerender_bypass';

export function validDeadline(value: string | null) {
  const remaining = Number(value) - Date.now();
  return remaining > 0 && remaining <= PREVIEW_SECONDS * 1000;
}

export function previewScope(pathname: string, deadline: string) {
  return deadline + ':' + pathname;
}
