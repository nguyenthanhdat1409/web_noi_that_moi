import { expect, it } from 'vitest';
import { chooseRows } from './queue';
import type { CheckedFile } from './productExcel';
import { changesFor } from './changes';

const snapshot: CheckedFile = {
  rows: [2, 3, 4, 5].map(row => ({ row, values: { code: String(row) } })),
  results: [
    { row: 2, code: '2', action: 'would-create' },
    { row: 3, code: '3', action: 'would-update' },
    { row: 4, code: '4', action: 'failed', message: 'Giá không hợp lệ' },
    { row: 5, code: '5', action: 'skipped' },
  ],
};

it('rejects missing, duplicate, failed, skipped or injected row selections', () => {
  for (const invalid of [null, [], ['2'], [2, 2], [2, 4], [5], [9], [{ row: 2 }], [2.5]]) {
    expect(chooseRows(snapshot, invalid)).toBeNull();
  }
});

it('keeps original rows for error export and only applies the chosen changes', () => {
  const state = chooseRows(snapshot, [3])!;
  expect(state.progress).toEqual({ done: 0, total: 1, running: true });
  expect(state.results.map(r => r.action)).toEqual(['skipped', 'would-update', 'failed', 'skipped']);
  expect(state.rows).toEqual(snapshot.rows);
  expect(snapshot.results[0].action).toBe('would-create');
});

it('shows only meaningful field changes on a published product', () => {
  const old = { price: 100000, _status: 'published', specs: [{ id: 1, label: 'Dài', value: '80' }] };
  expect(changesFor(old, { ...old, _status: 'draft', specs: [{ label: 'Dài', value: '80' }] })).toEqual([]);
  const [price] = changesFor(old, { price: 150000 });
  expect(price.before).toContain('100.000');
  expect(price.after).toContain('150.000');
});
