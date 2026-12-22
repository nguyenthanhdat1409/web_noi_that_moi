const utc = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
const escape = (s: string) => s.replace(/\\/g, '\\\\').replace(/\r\n?|\n/g, '\\n').replace(/[;,]/g, '\\$&');

// Fold content lines at 75 UTF-8 octets without splitting Vietnamese characters.
function fold(line: string) {
  let bytes = 0;
  let out = '';
  const encoder = new TextEncoder();
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (bytes + size > 75) { out += '\r\n '; bytes = 1; }
    bytes += size;
    out += char;
  }
  return out;
}

export function calendarFile(start: number, title: string, address: string, product: string, stamp = Date.now()) {
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Linh Furniture//Showroom//EN', 'BEGIN:VEVENT',
    `UID:${start}-${stamp}@linhfurniture.com`, `DTSTAMP:${utc(stamp)}`, `DTSTART:${utc(start)}`,
    `DTEND:${utc(start + 3600000)}`, `SUMMARY:${escape(title)}`, `LOCATION:${escape(address)}`,
    `DESCRIPTION:${escape(product)}`, 'END:VEVENT', 'END:VCALENDAR', '',
  ].map(fold).join('\r\n');
}
