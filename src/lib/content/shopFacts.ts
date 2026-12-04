// Thông tin cửa hàng chuẩn (bug sheet #2, #3) + hàm sửa chữ cũ trong nội dung CMS (dùng ở migration dữ liệu).
export const FOUNDED_YEAR = '2005';
export const ADDRESS_VI = '67 Xuân Thuỷ, Phường An Khánh, TP.HCM';
export const ADDRESS_EN = '67 Xuan Thuy, An Khanh Ward, Ho Chi Minh City';

const VI = /67 Xuân Th(?:ủ|uỷ)y((?:, Phường An Khánh)?(?:, Thảo Điền)?(?:,? (?:Quận 2|Q\.2))?(?:,? (?:TP\.HCM|TP\. Hồ Chí Minh))?)/g;
const EN = /67 Xuan Thuy((?:, An Khanh Ward)?(?:, Thao Dien)?(?:, District 2)?(?:,? (?:Ho Chi Minh City|HCMC))?)/g;

/**
 * Sửa một chuỗi: năm thành lập 2016 → 2005; địa chỉ "67 Xuân Thủy, Thảo Điền, Quận 2…" → địa chỉ chuẩn
 * ("67 Xuân Thủy" đứng một mình chỉ sửa chính tả "Thuỷ" để câu ngắn không bị dài ra); tên đường "Xuân Thủy" → "Xuân Thuỷ".
 */
export function fixShopFacts(s: string): string {
  return s
    .replace(VI, (_m, rest: string) => (rest ? ADDRESS_VI : '67 Xuân Thuỷ'))
    .replace(EN, (_m, rest: string) => (rest ? ADDRESS_EN : '67 Xuan Thuy'))
    .replace(/Xuân Thủy/g, 'Xuân Thuỷ')
    .replace(/(?<![\d.])2016(?!\d)/g, FOUNDED_YEAR);
}

/** Áp dụng fixShopFacts cho mọi chuỗi trong một object JSON (bỏ qua id, khoá kỹ thuật). Trả về số chuỗi đã đổi. */
export function fixShopFactsDeep(value: unknown): { value: unknown; changed: number } {
  let changed = 0;
  const walk = (v: unknown, key?: string): unknown => {
    if (typeof v === 'string') {
      if (key === 'id' || key === 'blockType' || key === 'href' || key === 'url') return v;
      const out = fixShopFacts(v);
      if (out !== v) changed++;
      return out;
    }
    if (Array.isArray(v)) return v.map((x) => walk(x));
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x, k)]));
    return v;
  };
  return { value: walk(value), changed };
}
