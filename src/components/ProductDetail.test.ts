// @vitest-environment happy-dom
import * as React from 'react';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ProductDetail from './ProductDetail';
import { LocaleProvider } from './i18n/LocaleProvider';
import LanguageSwitcher from './i18n/LanguageSwitcher';
import type { ProductDetailView } from '@/lib/product';

vi.mock('next/navigation', () => ({ useRouter: () => ({}), usePathname: () => location.pathname }));
const { register, openBooking } = vi.hoisted(() => ({ register: vi.fn(), openBooking: vi.fn() }));
vi.mock('./Booking', () => ({ useBooking: () => ({ open: openBooking }), useBookingProduct: register }));
vi.mock('./CmsImage', () => ({ default: () => null }));
vi.mock('./wishlist/WishlistHeart', () => ({ default: () => null }));
vi.mock('./cart/CartProvider', async () => {
  const { CART_DICT } = await import('@/lib/cart/i18n');
  return { useCart: () => ({ t: CART_DICT.vi, hydrated: false }) };
});

let root: Root;
let host: HTMLElement;
let observeActions: (bottom: number, isIntersecting: boolean) => void;
const product: ProductDetailView = {
  id: '42', slug: 'giuong', name: 'Giường', code: 'C485', material: '', status: 'Có sẵn tại showroom',
  images: ['a', 'b', 'c'].map((id) => ({ src: '/' + id + '.webp', thumb: '/' + id + '-sm.webp', alt: id })),
  variants: [
    { code: 'A', size: '160 cm', price: 15000000, inStock: true },
    { code: 'B', size: '180 cm', price: 18000000, inStock: true },
  ],
};
const site = { phone: '0902317767', phoneDisplay: '0902 317 767', zalo: '#zalo' };
const find = (selector: string) => host.querySelector<HTMLElement>(selector)!;
const click = (selector: string) => act(() => find(selector).click());
const mount = () => act(() => root.render(createElement(ProductDetail, { p: product, site })));

beforeEach(() => {
  vi.stubGlobal('React', React);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('IntersectionObserver', class {
    constructor(private callback: IntersectionObserverCallback) {}
    observe(element: Element) {
      if (element.matches('.pd-actions')) observeActions = (bottom, isIntersecting) => {
        const entry = { boundingClientRect: { bottom }, isIntersecting } as IntersectionObserverEntry;
        this.callback([entry], this as unknown as IntersectionObserver);
      };
    }
    disconnect() {}
    unobserve() {}
  });
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('Product detail', () => {
  it('loads full media only in the dialog and keeps the chosen slide after closing', () => {
    mount();
    expect(find('.pd-viewer')).toBeNull();
    expect(find('.pd-main img').getAttribute('src')).toContain('w=1080');
    click('.pd-enlarge');
    expect(find('dialog[open] img').getAttribute('src')).toBe('/a.webp');
    click('.pd-viewer-tools button');
    expect(find('.pd-viewer-stage').dataset.zoomed).toBe('true');
    act(() => { find('dialog').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true })); });
    expect(find('dialog img').getAttribute('src')).toBe('/c.webp');
    expect(find('.pd-viewer-stage').dataset.zoomed).toBe('false');
    act(() => { find('dialog').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })); });
    expect(find('dialog img').getAttribute('src')).toBe('/a.webp');
    act(() => {
      for (const [event, x] of [['pointerdown', 170], ['pointerup', 60]] as const) {
        find('.pd-viewer-stage').dispatchEvent(new PointerEvent(event, { clientX: x, isPrimary: true, button: 0, bubbles: true }));
      }
    });
    expect(find('dialog img').getAttribute('src')).toBe('/b.webp');
    // Native dialog Escape dispatches cancel.
    act(() => { find('dialog').dispatchEvent(new Event('cancel', { cancelable: true })); });
    expect(find('dialog')).toBeNull();
    expect(find('.pd-main img').getAttribute('alt')).toBe('b');
  });

  it('shows a short English notice only when both description fields are empty', () => {
    const render = (shortDescription?: string) => {
      const children = createElement(ProductDetail, { p: { ...product, shortDescription }, site });
      const provider = { locale: 'en' as const, children };
      act(() => root.render(createElement(LocaleProvider, provider)));
    };
    render();
    expect(find('.pd-short').textContent).toContain('English description');
    render('Walnut bed');
    expect(find('.pd-short').textContent).toBe('Walnut bed');
  });

  it('registers the selected variant for both direct and generic booking buttons', () => {
    mount();
    click('.pd-opt button:last-child');
    expect(register).toHaveBeenLastCalledWith('Giường – B', '42', 'B');
    click('.pd-actions > button.btn-ghost');
    expect(openBooking).toHaveBeenCalledWith('Giường – B', { name: 'Giường – B', productId: '42', variantCode: 'B' });
  });

  it('waits until all actions pass the top, reflects size and price, and hides on return', () => {
    mount();
    act(() => observeActions(950, false));
    expect(find('.pd-mbar')).toBeNull();
    click('.pd-opt button:last-child');
    act(() => observeActions(5, true));
    expect(find('.pd-mbar')).toBeNull();
    act(() => observeActions(-1, false));
    expect(find('.pd-selection').textContent).toContain('180 cm');
    expect(find('.pd-selection').textContent).toContain('18.000.000₫');
    click('.pd-opt button:first-child');
    expect(find('.pd-selection').textContent).toContain('160 cm');
    expect(find('.pd-selection').textContent).toContain('15.000.000₫');
    act(() => observeActions(1, true));
    expect(find('.pd-mbar')).toBeNull();
  });
});

describe('Header language switch', () => {
  it.each([
    ['vi', '/san-pham/giuong', 'en', '/en/products/giuong'],
    ['en', '/en/products/giuong', 'vi', '/san-pham/giuong'],
  ] as const)('marks %s, saves the other language for one year and preserves filters', (locale, from, target, to) => {
    history.replaceState(null, '', from + '?page=2&lf-preview=123#size');
    const cookie = vi.spyOn(document, 'cookie', 'set');
    const children = createElement(LanguageSwitcher, { showBoth: true });
    const provider = { locale, children };
    act(() => root.render(createElement(LocaleProvider, provider)));
    expect(host.textContent).toBe('VI|EN');
    expect(find('[aria-current]').textContent).toBe(locale.toUpperCase());
    const link = find('a');
    link.addEventListener('click', (event) => event.preventDefault());
    click('a');
    expect(link.getAttribute('href')).toBe(to + '?page=2#size');
    expect(cookie).toHaveBeenCalledWith(`lf-locale=${target}; path=/; max-age=31536000; samesite=lax`);
  });
});
