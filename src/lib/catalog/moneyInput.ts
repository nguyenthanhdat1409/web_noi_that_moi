const MAX_DIGITS = 11;

/** "15.000.000" → 15000000; trống hoặc 0 → undefined. */
export const parseMoney = (s: string): number | undefined => Number(s.replace(/\D/g, '').slice(0, MAX_DIGITS)) || undefined;

/**
 * Chấm phần nghìn ngay khi gõ: "15000000" → "15.000.000".
 * Trả kèm vị trí con trỏ sau khi định dạng (giữ nguyên số chữ số nằm trước con trỏ), để sửa giữa số không bị nhảy.
 */
export function formatMoneyInput(raw: string, caret = raw.length): { text: string; caret: number } {
  const digits = raw.replace(/\D/g, '').slice(0, MAX_DIGITS);
  if (!digits) return { text: '', caret: 0 };
  const text = new Intl.NumberFormat('vi-VN').format(Number(digits));
  const dropped = digits.length - text.replace(/\D/g, '').length; // số 0 thừa ở đầu
  let left = Math.max(0, raw.slice(0, caret).replace(/\D/g, '').length - dropped);
  let at = 0;
  while (left > 0 && at < text.length) if (/\d/.test(text[at++])) left--;
  return { text, caret: at };
}
