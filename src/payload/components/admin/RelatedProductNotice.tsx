'use client';

import { useConfig, useFormFields, useTranslation } from '@payloadcms/ui';
import { useEffect, useState } from 'react';

export default function RelatedProductNotice() {
  const value = useFormFields(([fields]) => fields.relatedProducts?.value);
  const ids = Array.isArray(value) ? value.map(item => Number(item?.id ?? item)).filter(Number.isSafeInteger).join(',') : '';
  const { config: { routes: { api } } } = useConfig();
  const en = useTranslation().i18n.language === 'en';
  const [notice, setNotice] = useState('');
  useEffect(() => {
    setNotice('');
    if (!ids) return;
    const controller = new AbortController();
    const params = new URLSearchParams({ 'where[id][in]': ids, 'where[_status][equals]': 'published', depth: '0', limit: '1', 'select[id]': 'true' });
    fetch(api + '/products?' + params, { signal: controller.signal, cache: 'no-store' })
      .then(async response => {
        if (!response.ok) throw new Error();
        const { totalDocs } = await response.json();
        if (!controller.signal.aborted && totalDocs < new Set(ids.split(',')).size)
          setNotice(en ? 'A linked product is no longer published. Please replace it.' : 'Có sản phẩm đã gỡ hoặc chưa đăng. Hãy chọn sản phẩm khác.');
      }).catch(() => {
        if (!controller.signal.aborted) setNotice(en ? 'Could not verify products.' : 'Chưa kiểm tra được sản phẩm.');
      });
    return () => controller.abort();
  }, [api, ids, en]);
  const message = ids ? notice : en ? 'This post has no related products.' : 'Bài này chưa gắn sản phẩm liên quan.';
  return message ? <p role="status" style={{ color: 'var(--theme-warning-750)' }}>{message}</p> : null;
}
