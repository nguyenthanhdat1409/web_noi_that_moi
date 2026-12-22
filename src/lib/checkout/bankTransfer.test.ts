import { describe, expect, it } from 'vitest';
import { approvedBank, vietQrUrl } from './bankTransfer';

const bank = { approved: true, bankName: 'vcb', accountName: 'NGUYEN VAN A', accountNumber: '0135 792 468' };
const code = 'LF-261222-F939';

describe('Chuyển khoản và VietQR', () => {
  it.each([
    { approved: false }, { approved: undefined }, { accountName: ' ' }, { accountName: 'CÔNG TY DEMO' },
    { bankName: 'Unknown' }, { accountNumber: '0000 0000 0000' }, { accountNumber: '0000 0000 0000 (demo)' },
    { accountNumber: '123x4567' }, { transferNote: 'Tài khoản DEMO' }, { transferNote: 'Không chuyển tiền.' },
  ])('không hiện hướng dẫn và QR khi %j', (change) => {
    const invalid = { ...bank, ...change };
    expect(approvedBank(invalid)).toBeNull();
    expect(vietQrUrl(invalid, code, 28_900_000)).toBeNull();
  });

  it('giữ số 0 đầu tài khoản, đúng ngân hàng, số tiền, mã đơn và không gửi tên khách', () => {
    const url = new URL(vietQrUrl(bank, code, 28_900_000)!);
    expect(url.origin).toBe('https://img.vietqr.io');
    expect(url.pathname).toBe('/image/Vietcombank-0135792468-qr_only.png');
    expect(Object.fromEntries(url.searchParams)).toEqual({ amount: '28900000', addInfo: code });
  });

  it('bỏ QR khi thiếu mã đơn hoặc tổng tiền không hợp lệ', () => {
    for (const total of [0, -1, 1.5, NaN, Infinity, 1e13]) expect(vietQrUrl(bank, code, total)).toBeNull();
    expect(vietQrUrl(bank, '', 200_000)).toBeNull();
  });
});
