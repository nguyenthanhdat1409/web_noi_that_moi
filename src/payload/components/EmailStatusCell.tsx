'use client';
import React from 'react';
import type { DefaultCellComponentProps } from 'payload';

// Badge trạng thái email trong danh sách "Lịch sử email".
const STYLE: Record<string, { label: string; bg: string; fg: string }> = {
  queued: { label: 'Đang chờ', bg: '#e5e7eb', fg: '#374151' },
  mock: { label: 'Giả lập – chưa gửi', bg: '#fee2e2', fg: '#991b1b' },
  sent: { label: 'Đã gửi', bg: '#dbeafe', fg: '#1e40af' },
  delivery_delayed: { label: 'Chậm phát', bg: '#fef3c7', fg: '#92400e' },
  delivered: { label: 'Đã đến', bg: '#ccfbf1', fg: '#115e59' },
  opened: { label: 'Đã mở', bg: '#dcfce7', fg: '#166534' },
  clicked: { label: 'Đã bấm link', bg: '#bbf7d0', fg: '#14532d' },
  bounced: { label: 'Bounce', bg: '#fee2e2', fg: '#991b1b' },
  complained: { label: 'Báo spam', bg: '#fee2e2', fg: '#991b1b' },
  failed: { label: 'Lỗi', bg: '#fee2e2', fg: '#991b1b' },
  skipped: { label: 'Bỏ qua', bg: '#f3f4f6', fg: '#6b7280' },
};

export function EmailStatusCell({ cellData, rowData }: DefaultCellComponentProps) {
  const status = rowData?.provider === 'mock' ? 'mock' : String(cellData ?? '—');
  const s = STYLE[status] ?? { label: status, bg: '#f3f4f6', fg: '#374151' };
  return (
    <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: 999, fontSize: 12, fontWeight: 600, background: s.bg, color: s.fg, whiteSpace: 'nowrap' }}>
      {s.label}
    </span>
  );
}

export default EmailStatusCell;
