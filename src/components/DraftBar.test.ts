// @vitest-environment happy-dom
import * as React from 'react';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import DraftBar from './DraftBar';

vi.mock('next/navigation', () => ({
  usePathname: () => location.pathname,
  useSearchParams: () => new URLSearchParams(location.search),
}));

let host: HTMLElement;
let root: Root;
const render = () => act(() => root.render(React.createElement(DraftBar)));
const replace = vi.fn();

beforeEach(() => {
  vi.stubGlobal('React', React);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.useFakeTimers();
  vi.spyOn(window.location, 'replace').mockImplementation(replace);
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  history.replaceState(null, '', '/san-pham/ghe?lf-preview=' + (Date.now() + 1800000) + '&page=2');
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  replace.mockReset();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('offers an exit to the clean public page and auto-exits at the original deadline', () => {
  render();
  const exit = '/api/exit-preview?path=' + encodeURIComponent('/san-pham/ghe?page=2');
  expect(host.querySelector('a')?.getAttribute('href')).toBe(exit);
  act(() => { vi.advanceTimersByTime(1799999); });
  expect(replace).not.toHaveBeenCalled();
  act(() => { vi.advanceTimersByTime(1); });
  expect(replace).toHaveBeenCalledWith(exit);
});

it('unmounts the banner and exits when the shared layout navigates to another page', () => {
  render();
  history.replaceState(null, '', '/gio-hang');
  render();
  expect(host.querySelector('.draft-bar')).toBeNull();
  expect(replace).toHaveBeenCalledWith('/api/exit-preview?path=%2Fgio-hang');
  act(() => { vi.advanceTimersByTime(1800000); });
  expect(replace).toHaveBeenCalledTimes(1);
});
