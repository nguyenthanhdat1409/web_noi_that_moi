import { expect, it } from 'vitest';
import { rankedIds, priorities } from './roomOrder';

for (const room of Object.keys(priorities) as (keyof typeof priorities)[]) {
  it('orders ' + room + ' before pagination and retains ties', () => {
    const tree = Object.fromEntries(priorities[room].map((slug, i) => [slug, [i + 1]]));
    const rows = [{ id: 9 }, { id: 2, categories: [2] }, { id: 1, categories: [2, 1] }, { id: 3, categories: [{ id: 1 }] }];
    expect(rankedIds(room, tree, rows)).toEqual([1, 3, 2, 9]);
  });
}

it('places cabinets selected from the CMS collection between altars and lamps', () => {
  const rows = [{ id: 1, categories: [10] }, { id: 2 }, { id: 3, categories: [11] }];
  expect(rankedIds('phong-tho', { den: [10], 'ban-tho': [11] }, rows, new Set([2]))).toEqual([3, 2, 1]);
});
