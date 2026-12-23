import { expect, it } from 'vitest';
import { lookupInput, publicOrder } from './lookup';

const input = { orderNumber: 'LF-260101-A123', phone: '0900000001' };
const order = { orderNumber: input.orderNumber, customer: { phone: '+84900000001', address: 'Private' }, status: 'new', paymentStatus: 'pending', items: [{ quantity: 2, product: { name: 'Chair', id: 12 }, description: 'Private' }] };

it('requires both fields, normalizes VN numbers and returns minimal public data', () => {
  expect(lookupInput({ orderNumber: 'lf-260101-a123', phone: '+84 900 000 001' })).toEqual(input);
  expect(publicOrder(order, input)).toEqual({ status: 'new', paymentStatus: 'pending', items: [{ name: 'Chair', quantity: 2 }] });
  expect(publicOrder(order, { ...input, phone: '0900000002' })).toBeNull();
  expect(publicOrder(order, { ...input, orderNumber: 'LF-260101-A124' })).toBeNull();
  expect(publicOrder(undefined, input)).toBeNull();
});
it.each([null, {}, { ...input, phone: 1 }, { ...input, orderNumber: {} }, { ...input, orderNumber: 'LF-' }])('rejects malformed queries', raw => {
  expect(lookupInput(raw)).toBeNull();
});
