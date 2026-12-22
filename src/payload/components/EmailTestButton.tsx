'use client';
import { useAuth } from '@payloadcms/ui';
import React, { useState } from 'react';

// Ô nhập email + nút "Gửi email thử" (dùng cấu hình người gửi đã lưu).
export function EmailTestButton({ mock }: { mock: boolean }) {
  const { user } = useAuth();
  const [to, setTo] = useState<string>((user?.email as string) || '');
  const [state, setState] = useState<{ busy: boolean; msg?: string; ok?: boolean }>({ busy: false });

  const send = async () => {
    setState({ busy: true });
    try {
      const res = await fetch('/api/globals/email-settings/test', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to, mock }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.message || `Lỗi ${res.status}`);
      setState({
        busy: false,
        ok: true,
        msg: json.mock
          ? 'Đã xếp hàng tạo bản giả lập, chưa gửi email. Xem nội dung ở Lịch sử email.'
          : 'Đã đưa email thử vào hàng đợi. Kiểm tra hộp thư và trang Lịch sử email.',
      });
    } catch (err) {
      setState({ busy: false, ok: false, msg: (err as Error).message });
    }
  };

  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginTop: 10 }}>
      <input
        type="email"
        value={to}
        onChange={(e) => setTo(e.target.value)}
        placeholder="email@vidu.com"
        style={{ padding: '6px 10px', borderRadius: 'var(--lf-radius-sm, 4px)', border: '1px solid var(--lf-line-2, #d1d5db)', minWidth: 240, background: 'var(--theme-input-bg, #fff)', color: 'inherit' }}
      />
      <button
        type="button"
        onClick={send}
        disabled={state.busy || !to}
        style={{ padding: '6px 14px', borderRadius: 'var(--lf-radius-sm, 4px)', border: 'none', fontWeight: 500, cursor: 'pointer', background: 'var(--lf-wood, #111)', color: '#fff' }}
      >
        {state.busy ? 'Đang xử lý…' : mock ? 'Tạo email giả lập' : 'Gửi email thử'}
      </button>
      <a href="/admin/collections/email-logs" style={{ fontSize: 13, textDecoration: 'underline' }}>
        Xem lịch sử email
      </a>
      {state.msg ? <div style={{ width: '100%', fontSize: 13, color: state.ok ? '#166534' : '#b91c1c' }}>{state.msg}</div> : null}
    </div>
  );
}

export default EmailTestButton;
