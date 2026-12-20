'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from '@payloadcms/ui';

// Payload quản lý form đăng nhập. Chỉ gắn nút vào ô có sẵn, không sao chép giá trị mật khẩu.
export function LoginPasswordToggle() {
  const { i18n } = useTranslation();
  const [input, setInput] = useState<HTMLInputElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const field = document.querySelector<HTMLInputElement>('.login__form #field-password');
    if (!field) return;
    setInput(field);
    return () => {
      field.type = 'password';
    };
  }, []);

  if (!input?.parentElement) return null;
  const label = i18n.language === 'en' ? (visible ? 'Hide password' : 'Show password') : visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu';

  return createPortal(
    <button
      className="lf-password-toggle"
      type="button"
      aria-label={label}
      title={label}
      aria-controls={input.id}
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => {
        input.type = visible ? 'password' : 'text';
        setVisible(!visible);
      }}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
        <circle cx="12" cy="12" r="3" />
        {visible && <path d="M3 3l18 18" />}
      </svg>
    </button>,
    input.parentElement,
  );
}
