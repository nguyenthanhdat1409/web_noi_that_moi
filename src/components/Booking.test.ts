// @vitest-environment happy-dom
import * as React from 'react';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { BookingProvider, useBooking } from './Booking';

const slots = (full: boolean) => ['09:00', '10:00'].map((time) => ({ time, full }));
const days = [
  { iso: '2026-12-30', dow: 3, slots: slots(false) },
  { iso: '2026-12-31', dow: 4, slots: slots(true) },
  { iso: '2027-01-01', dow: 5, slots: slots(false) },
];
let root: Root;
let host: HTMLElement;
const $ = <T extends HTMLElement>(s: string) => host.querySelector<T>(s)!;
const click = (el: HTMLElement) => act(async () => el.click());
const Open = () => createElement('button', { id: 'open', onClick: () => open() });
let open: () => void;
const Grab = () => { open = useBooking().open; return createElement(Open); };

beforeEach(async () => {
  vi.stubGlobal('React', React);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ days }) })));
  host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);
  await act(async () => root.render(createElement(BookingProvider, null, createElement(Grab))));
  await click($('#open'));
});
afterEach(() => { act(() => root.unmount()); host.remove(); vi.unstubAllGlobals(); });

it('chọn ngày bằng danh sách riêng, ngày hết chỗ không chọn được', async () => {
  expect(host.querySelector('select')).toBeNull();
  expect($('.sortm-value').textContent).toBe('Hôm nay · 30/12/2026');
  await click($('.sortm-btn'));
  const options = [...host.querySelectorAll<HTMLElement>('[role=option]')];
  expect(options).toHaveLength(3);
  expect(options[1].getAttribute('aria-disabled')).toBe('true');
  await click(options[1]);
  expect($('.sortm-value').textContent).toBe('Hôm nay · 30/12/2026');
  await click(options[2]);
  expect($('.sortm-value').textContent).toBe('T6 · 01/01/2027');
  expect(host.querySelector('[role=listbox]')).toBeNull();
});

it('Esc đóng danh sách trước, lần sau mới đóng cửa sổ đặt lịch', async () => {
  await click($('.sortm-btn'));
  const esc = (el: Element) => act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); });
  await esc($('[role=listbox]'));
  expect(host.querySelector('[role=listbox]')).toBeNull();
  expect($('[role=dialog]')).not.toBeNull();
  await esc(document.body);
  expect(host.querySelector('[role=dialog]')).toBeNull();
});
