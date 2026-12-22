export type BankInfo = {
  approved?: boolean | null;
  bankName?: string | null;
  accountNumber?: string | null;
  accountName?: string | null;
  transferNote?: string | null;
};

// VietQR Quick Link accepts the bank short name or NAPAS code. Only resolve known aliases.
const banks = [
  ['Vietcombank', 'VCB'], ['VietinBank', 'ICB'], ['BIDV'], ['Agribank', 'VBA'],
  ['Techcombank', 'TCB'], ['ACB'], ['MBBank', 'MB'], ['TPBank', 'TPB'],
  ['VPBank', 'VPB'], ['Sacombank', 'STB'], ['HDBank', 'HDB'], ['VIB'],
  ['SHB'], ['MSB'], ['OCB'], ['Eximbank', 'EIB'], ['SeABank', 'SEAB'],
  ['LPBank', 'LPB'], ['BacABank', 'BAB'], ['NamABank', 'NAB'], ['VietABank', 'VAB'],
];

const clean = (value: unknown) => typeof value === 'string' ? value.trim() : '';
const placeholder = /demo|\btest\b|sample|mẫu|thử nghiệm|không chuyển|khong chuyen|do not (?:pay|transfer)/i;

/** Dùng chung cho API, trang thanh toán, xác nhận đơn và email. */
export function approvedBank(input?: BankInfo | null) {
  if (input?.approved !== true) return null;
  const alias = clean(input.bankName).replace(/ +/g, '').toUpperCase();
  const bankName = banks.find((group) => group.some((name) => name.toUpperCase() === alias))?.[0];
  const accountNumber = clean(input.accountNumber).replace(/ +/g, '');
  const accountName = clean(input.accountName);
  const transferNote = clean(input.transferNote);
  if (!bankName || !/^\d{6,19}$/.test(accountNumber) || /^(\d)\1+$/.test(accountNumber)) return null;
  if (!/\p{L}.*\p{L}/u.test(accountName) || placeholder.test(accountName) || placeholder.test(transferNote)) return null;
  return { approved: true, bankName, accountNumber, accountName, transferNote };
}

export function vietQrUrl(input: BankInfo | null, orderNumber: string, total: number) {
  const bank = approvedBank(input);
  if (!bank || !/^LF-\d{6}-[A-Z0-9]{4}$/.test(orderNumber)) return null;
  if (!Number.isSafeInteger(total) || total <= 0 || total >= 1e13) return null;
  const query = new URLSearchParams({ amount: String(total), addInfo: orderNumber });
  return `https://img.vietqr.io/image/${bank.bankName}-${bank.accountNumber}-qr_only.png?${query}`;
}
