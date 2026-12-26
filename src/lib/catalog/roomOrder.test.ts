import { expect, it } from 'vitest';
import { roomPageIds, roomRanks } from './roomOrder';

it('orders dining tables, chairs and cabinets across pages without duplicating products', () => {
  const ranks = roomRanks('phong-an', { 'ban-an': [1, 11], 'ghe-an': [2], 'tu-chen': [3], 'tu-ke': [3, 4] });
  const rows = [[], [3], [2], [11], [2, 1], [4], [99]].map((categories, id) => ({ id, categories }));
  expect(roomPageIds(rows, ranks, 0, 3)).toEqual([3, 4, 2]);
  expect(roomPageIds(rows, ranks, 3, 3)).toEqual([1, 5, 0]);
  expect(roomPageIds(rows, ranks, 0, 7)).toEqual([3, 4, 2, 1, 5, 0, 6]);
});

it('puts desks before bookshelves', () => {
  const ranks = roomRanks('phong-lam-viec', { 'ban-lam-viec': [1], 'ke-sach-tu-sach': [2] });
  expect(roomPageIds([{ id: 1, categories: [2] }, { id: 2, categories: [{ id: 1 }] }], ranks, 0, 2)).toEqual([2, 1]);
});

it('puts wooden beds before upholstered beds and bedside cabinets', () => {
  const ranks = roomRanks('phong-ngu', { 'giuong-go': [1], 'giuong-boc-vai': [2], 'tu-dau-giuong-tu-hoc-keo': [3] });
  const rows = [3, 2, 1].map(id => ({ id, categories: [id] }));
  expect(roomPageIds(rows, ranks, 0, 3)).toEqual([1, 2, 3]);
  expect(roomRanks('phong-khach', { 'giuong-go': [1] }).size).toBe(0);
});
