// @vitest-environment happy-dom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ProductImportHelp } from './ProductImportHelp';

const info = vi.hoisted(() => vi.fn());
vi.mock('@payloadcms/ui', () => ({ useDocumentInfo: info }));
vi.mock('./ImportTools', () => ({ ImportTools: () => 'Công cụ ghép cột' }));

const preview = {
  id: 12,
  updatedAt: 'version1',
  status: 'checked',
  dryRun: true,
  publishMode: 'published',
  failed: 1,
  details: {
    rows: [{}, {}, {}, {}],
    results: [
      { row: 2, code: 'A', action: 'would-create' },
      { row: 3, code: 'B', action: 'failed' },
      { row: 4, code: 'C', action: 'skipped' },
      { row: 5, code: 'D', action: 'would-update', changes: [{ field: 'Giá', before: '120', after: '150' }] },
    ],
  },
};
const done = {
  ...preview,
  status: 'partial',
  dryRun: false,
  updated: 1,
  updatedAt: 'version2',
  details: { results: [] },
};
let root: Root;
let host: HTMLDivElement;
const request = vi.fn();
const approve = vi.fn();
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('fetch', request.mockReset());
  vi.stubGlobal('confirm', approve.mockReset().mockReturnValue(true));
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
async function render(data: unknown, path?: string) {
  info.mockReturnValue({ data, collectionSlug: path ? 'product-imports' : undefined });
  await act(async () => root.render(createElement(ProductImportHelp, { path })));
}
function click(label: string) {
  const button = Array.from(host.querySelectorAll('button')).find((b) => b.textContent?.includes(label));
  if (!button) throw new Error(label);
  button.click();
}

it('submits only selected changes with the reviewed version and locks stale previews', async () => {
  await render(preview, 'help');
  expect(host.querySelector('del')?.textContent).toBe('120');
  expect(host.querySelector('ins')?.textContent).toBe('150');
  expect(host.querySelector('a[download]')?.getAttribute('href')).toBe('/api/product-imports/12/errors');
  const boxes = host.querySelectorAll<HTMLInputElement>('input[type=checkbox]');
  expect(boxes).toHaveLength(2);
  act(() => boxes[0].click());
  approve.mockReturnValueOnce(false);
  act(() => click('Xác nhận nhập 1 dòng'));
  expect(request).not.toHaveBeenCalled();
  request.mockResolvedValueOnce(Response.json({ message: 'Đã thay đổi' }, { status: 409 }));
  await act(async () => click('Xác nhận nhập 1 dòng'));
  expect(request).toHaveBeenCalledWith('/api/product-imports/12/confirm', {
    method: 'POST',
    headers: { 'x-confirm-import': 'version1', 'Content-Type': 'application/json' },
    body: '{"rows":[5]}',
  });
  expect(host.querySelector('[role=alert]')?.textContent).toContain('Đã thay đổi');
  expect(boxes[1].disabled).toBe(true);
});

it('polls a running import and rolls back using the final version', async () => {
  vi.useFakeTimers();
  await render(
    { ...done, status: 'checked', details: { results: [], progress: { running: true, total: 2, done: 1 } } },
    'help',
  );
  expect(host.querySelector('progress')?.value).toBe(1);
  request.mockResolvedValueOnce(Response.json(done));
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1500);
  });
  request
    .mockResolvedValueOnce(Response.json({}))
    .mockResolvedValueOnce(
      Response.json({ ...done, details: { rollback: { restored: 1, conflicts: ['SP-12'] } } }),
    );
  await act(async () => click('Hoàn tác đợt nhập'));
  expect(request).toHaveBeenNthCalledWith(
    2,
    '/api/product-imports/12/rollback',
    expect.objectContaining({ method: 'POST', headers: { 'x-confirm-import': 'version2' } }),
  );
  expect(host.textContent).toContain('SP-12');
  expect(host.textContent).not.toContain('Hoàn tác đợt nhập');
  await act(async () => {
    await vi.advanceTimersByTimeAsync(4000);
  });
  expect(request).toHaveBeenCalledTimes(3);
});

it('reserves import tools for creation and builds filtered downloads', async () => {
  request.mockResolvedValue(Response.json({ categories: [{ slug: 'ban', title: 'Bàn' }] }));
  await render(undefined);
  expect(host.textContent).not.toContain('Công cụ ghép cột');
  const selects = host.querySelectorAll('select');
  act(() => {
    ['create', 'price', 'ban'].forEach((value, i) => {
      selects[i].value = value;
      selects[i].dispatchEvent(new Event('change', { bubbles: true }));
    });
  });
  const links = host.querySelectorAll('a[download]');
  expect(links[0].getAttribute('href')).toBe('/api/product-imports/sample?kind=create');
  expect(links[1].getAttribute('href')).toBe('/api/product-imports/export?kind=price&category=ban&q=&page=1');
  await render({}, 'help');
  expect(host.textContent).toContain('Công cụ ghép cột');
});
