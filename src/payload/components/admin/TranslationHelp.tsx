'use client';
import {
  useConfig, useDocumentInfo, useDocumentTitle, useForm, useFormBackgroundProcessing,
  useFormModified, useFormProcessing, useLocale, useTranslation,
} from '@payloadcms/ui';
import { usePathname, useSearchParams } from 'next/navigation';
import React, { useEffect, useRef, useState } from 'react';
import { availableTranslations, missingTranslations, type MissingTranslation } from './translations';

// Delegate to Payload's real tabs so validation, conditional tabs and saved tab stay in sync.
function MobileProductTabs() {
  const ref = useRef<HTMLSelectElement>(null);
  useEffect(() => {
    const select = ref.current;
    const tabs = select?.closest('form')?.querySelector('.product-editor-tabs .tabs-field__tabs');
    if (!select || !tabs) return;
    const buttons = () => Array.from(tabs.querySelectorAll<HTMLButtonElement>('.tabs-field__tab-button:not(.tabs-field__tab-button--hidden)'));
    const sync = () => {
      const options = buttons().map((button, index) => new Option(
        button.textContent ?? '', String(index), false, button.classList.contains('tabs-field__tab-button--active'),
      ));
      select.replaceChildren(...options);
      tabs.classList.toggle('lf-tabs-ready', Boolean(options.length));
    };
    const change = () => buttons()[select.selectedIndex]?.click();
    const observer = new MutationObserver(sync);
    observer.observe(tabs, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'], characterData: true });
    select.addEventListener('change', change);
    sync();
    return () => {
      observer.disconnect();
      tabs.classList.remove('lf-tabs-ready');
      select.removeEventListener('change', change);
    };
  }, []);
  return <select aria-label="Phần thông tin sản phẩm" className="lf-mobile-tabs" ref={ref} />;
}

export function TranslationHelp({ readOnly }: { readOnly?: boolean }) {
  const { collectionSlug, id, hasSavePermission, isTrashed, isInitializing, data } = useDocumentInfo();
  const { title, setDocumentTitle } = useDocumentTitle();
  const { config } = useConfig();
  const { i18n, t } = useTranslation();
  const { code } = useLocale();
  const { disabled, dispatchFields, getFields, setModified } = useForm();
  const processing = useFormProcessing();
  const saving = useFormBackgroundProcessing();
  const modified = useFormModified();
  const pathname = usePathname();
  const params = new URLSearchParams(useSearchParams().toString());
  params.set('locale', 'en');
  const product = collectionSlug === 'products';
  const english = code === 'en';
  const [missing, setMissing] = useState<MissingTranslation[] | null>(null);
  const [error, setError] = useState(false);
  const updated = data?.updatedAt;
  useEffect(() => {
    if (product && !id && title === `[${t('general:untitled')}]`) {
      setDocumentTitle(i18n.language === 'en' ? 'New product' : 'Sản phẩm mới');
    }
  }, [product, id, title, t, i18n.language, setDocumentTitle]);

  useEffect(() => {
    setMissing(null);
    setError(false);
    if (!id || !collectionSlug || isTrashed) return;
    const controller = new AbortController();
    const url = `${config.routes.api}/${collectionSlug}/${encodeURIComponent(id)}?locale=all&fallback-locale=null&depth=0&draft=true`;
    fetch(url, { credentials: 'same-origin', signal: controller.signal, cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) throw new Error();
        const doc = await res.json();
        if (!controller.signal.aborted) setMissing(missingTranslations(doc));
      })
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [id, collectionSlug, config.routes.api, isTrashed, code, updated]);

  const editable = hasSavePermission && !readOnly && !isTrashed && !disabled;
  const busy = processing || saving || isInitializing;
  function copy() {
    if (!editable || !english || busy || !missing) return;
    const available = availableTranslations(missing, getFields());
    if (!available.length) {
      setError(true);
      return;
    }
    available.forEach(({ path, value }) => dispatchFields({ type: 'UPDATE', path, value }));
    setModified(true);
    setMissing(missing.filter((item) => !available.includes(item)));
  }

  return (
    <>
      {id && !isTrashed && (
        <div className="lf-translations" aria-live="polite">
          <span>{error ? (missing ? 'Không còn ô trống có thể chép. Hãy kiểm tra lại bản dịch.' : 'Không tải được bản tiếng Anh.')
            : !missing ? 'Đang kiểm tra bản tiếng Anh…'
            : missing.length ? `Bản tiếng Anh: còn thiếu ${missing.length} ô` : 'Bản tiếng Anh: đã điền đủ'}</span>
          {editable && Boolean(missing?.length) && (english ? (
            <button className="lf-link" type="button" disabled={busy} onClick={copy}>Chép tiếng Việt vào ô trống để dịch</button>
          ) : modified || busy ? <span>Lưu thay đổi trước khi chuyển ngôn ngữ.</span> : (
            <a className="lf-link" href={`${pathname}?${params}`}>Mở bản tiếng Anh để chép từ tiếng Việt</a>
          ))}
        </div>
      )}
      {product && <MobileProductTabs />}
    </>
  );
}
