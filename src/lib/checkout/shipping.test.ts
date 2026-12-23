import { describe, expect, it } from 'vitest';
import { checkoutSchema } from './schema';
import { shippingFee, shippingZones } from './shipping';

const destination = { province: 'Thành phố Hồ Chí Minh', district: 'Quận 1', ward: 'Bến Nghé', street: '10 Nguyễn Huệ' };

describe('delivery and installation', () => {
  it('applies the inclusive threshold only to the specified districts', () => {
    const zones = shippingZones({});
    for (const district of ['District 1', 'Q.12', 'Quận Bình Thạnh']) {
      expect(shippingFee(zones, { ...destination, district }, 999_999)).toBeNull();
      expect(shippingFee(zones, { ...destination, district }, 1_000_000)).toBe(0);
    }
    for (const district of ['Củ Chi', 'Hóc Môn', 'Quận 13']) {
      expect(shippingFee(zones, { ...destination, district }, 5_000_000)).toBeNull();
    }
    expect(shippingFee(zones, { ...destination, province: 'Hà Nội' }, 5_000_000)).toBeNull();
  });

  it('respects overrides, including free, unpriced and disabled defaults', () => {
    const zone = { province: 'TP.HCM', district: 'Q1' };
    const zones = shippingZones({ zones: [{ ...zone, fee: 120000, freeFrom: 2000000 }] });
    expect(shippingFee(zones, destination, 1000000)).toBe(120000);
    expect(shippingFee(zones, destination, 2000000)).toBe(0);
    expect(shippingFee(shippingZones({ zones: [zone] }), destination, 2000000)).toBeNull();
    expect(shippingFee(shippingZones({ zones: [{ ...zone, fee: 0 }] }), destination, 100)).toBe(0);
    expect(shippingZones({ useDefaultPolicy: false })).toEqual([]);
  });

  it('uses the structured destination for the saved address and ignores injected fees', () => {
    const body = { name: 'Nguyễn An', phone: '0912345678', address: 'Other address', destination,
      paymentMethod: 'cod', lines: [{ productId: '1', qty: 1 }], expectedTotal: 100, checkoutKey: '1234567890123456', shippingFee: 0 };
    const data = checkoutSchema.parse(body);
    expect(data.address).toBe('10 Nguyễn Huệ, Bến Nghé, Quận 1, Thành phố Hồ Chí Minh');
    expect(data).not.toHaveProperty('shippingFee');
    expect(checkoutSchema.safeParse({ ...body, destination: { ...destination, ward: ' ' } }).success).toBe(false);
  });
});
