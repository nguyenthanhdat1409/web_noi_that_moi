import { HOURS, type Hours } from '@/data/site';

export const DAY_VI = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
export const DAY_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** 9 → "9:00", 9.5 → "9:30". */
export const fmtHour = (h: number) => `${Math.floor(h)}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;
/** 9 → "09:00" (định dạng schema.org). */
export const fmtHour24 = (h: number) => fmtHour(h).padStart(5, '0');

/** Trạng thái mở cửa theo giờ Việt Nam (Asia/Ho_Chi_Minh), không phụ thuộc múi giờ máy khách. */
export function getOpenStatus(now = new Date(), hours: Hours = HOURS, locale: 'vi' | 'en' = 'vi') {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(now);
  const wd = parts.find((p) => p.type === 'weekday')?.value ?? 'Mon';
  const dow = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(wd);
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? 0) + Number(parts.find((p) => p.type === 'minute')?.value ?? 0) / 60;
  const today = hours[dow];
  const isOpen = !!today && hour >= today.open && hour < today.close;
  const en = locale === 'en';
  let text: string;
  if (isOpen) text = en ? `Open now · until ${fmtHour(today!.close)} today` : `Đang mở cửa · đến ${fmtHour(today!.close)} hôm nay`;
  else if (today && hour < today.open) text = en ? `Closed · opens at ${fmtHour(today.open)} today` : `Chưa mở cửa · mở lúc ${fmtHour(today.open)} hôm nay`;
  else {
    text = en ? 'Closed' : 'Đã đóng cửa';
    for (let i = 1; i <= 7; i++) {
      const d = (dow + i) % 7;
      const next = hours[d];
      if (next) {
        text = en
          ? `Closed · opens ${fmtHour(next.open)} ${i === 1 ? 'tomorrow' : DAY_EN[d]}`
          : `Đã đóng cửa · mở lại ${fmtHour(next.open)} ${i === 1 ? 'sáng mai' : DAY_VI[d]}`;
        break;
      }
    }
  }
  return { isOpen, text, dow, hour };
}

/** Gom các ngày cùng giờ mở/đóng (theo thứ tự Thứ 2 → Chủ nhật). Ngày nghỉ bị bỏ qua. */
export function groupHours(hours: Hours) {
  const groups: { days: number[]; open: number; close: number }[] = [];
  for (const d of [1, 2, 3, 4, 5, 6, 0]) {
    const h = hours[d];
    if (!h) continue;
    const g = groups.find((x) => x.open === h.open && x.close === h.close);
    if (g) g.days.push(d);
    else groups.push({ days: [d], open: h.open, close: h.close });
  }
  return groups;
}

/** Nhãn nhóm ngày: "Thứ 2 – Thứ 7", "Chủ nhật". */
export const dayRangeLabel = (days: number[], locale: 'vi' | 'en' = 'vi') => {
  const DAY = locale === 'en' ? DAY_EN : DAY_VI;
  if (days.length === 1) return DAY[days[0]];
  const order = [1, 2, 3, 4, 5, 6, 0];
  const idx = days.map((d) => order.indexOf(d));
  const consecutive = idx.every((v, i) => i === 0 || v === idx[i - 1] + 1);
  return consecutive ? `${DAY[days[0]]} – ${DAY[days[days.length - 1]]}` : days.map((d) => DAY[d]).join(', ');
};

/** openingHoursSpecification cho JSON-LD. */
export const openingHoursSpec = (hours: Hours) =>
  groupHours(hours).map((g) => ({
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: g.days.length > 1 ? g.days.map((d) => DAY_EN[d]) : DAY_EN[g.days[0]],
    opens: fmtHour24(g.open),
    closes: fmtHour24(g.close),
  }));

/** Chuỗi giờ mở cửa ("Thứ 2 – Thứ 7: … · Chủ nhật: …") → từng dòng, mỗi nhóm ngày một dòng (bug sheet STT 27). */
export const hoursLines = (text: string) => text.split(/\s*[·•|]\s*|\n/).map((x) => x.trim()).filter(Boolean);

/**
 * Giờ mở cửa gọn cho footer (bug sheet STT 46, 51):
 * "Thứ 2 – Thứ 7: 9:00 – 19:00 · Chủ nhật: 9:00 – 18:00" → "T2–T7 9:00–19:00 · CN 9:00–18:00".
 */
export const compactHours = (text: string) =>
  text
    .replace(/Thứ\s*(\d)/g, 'T$1')
    .replace(/Chủ\s*nhật/gi, 'CN')
    .replace(/\s*[–—-]\s*/g, '–')
    .replace(/:\s+/g, ' ')
    .replace(/\s*·\s*/g, ' · ')
    .trim();
