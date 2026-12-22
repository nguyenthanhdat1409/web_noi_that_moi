import React from 'react';
import { emailEnv, isMockEmail } from '../email/env';
import type { EmailSettingsDoc } from '../email/settings';
import { EmailTestButton } from './EmailTestButton';

// Khung trạng thái đầu trang "Cấu hình email": đang gửi thật hay mock, webhook đã cấu hình chưa + nút gửi thử.
const box: React.CSSProperties = {
  border: '1px solid var(--lf-line, #e5e7eb)',
  borderRadius: 'var(--lf-radius, 8px)',
  boxShadow: 'var(--lf-shadow-xs)',
  padding: '14px 16px',
  margin: '0 0 24px',
  background: 'var(--lf-surface, #fafafa)',
  fontSize: 13,
  lineHeight: 1.7,
};
const ok = { color: 'var(--lf-success, #166534)', fontWeight: 600 };
const warn = { color: 'var(--lf-warning, #b45309)', fontWeight: 600 };

const staffEvents = [
  ['order', 'orderCreatedStaff', 'đơn hàng'],
  ['appointment', 'appointmentCreatedStaff', 'lịch hẹn'],
  ['lead', 'leadCreatedStaff', 'yêu cầu tư vấn'],
] as const;

export function EmailSettingsStatus({ data = {} }: { data?: EmailSettingsDoc }) {
  const mock = isMockEmail();
  const webhook = Boolean(emailEnv.webhookSecret.trim());
  const from = data.fromEmail || emailEnv.defaultFrom;
  const address = (from.match(/<([^<>]+)>\s*$/)?.[1] ?? from).trim();
  const validSender = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(address) && !/@resend\.dev$/i.test(address);
  const missingRecipients = staffEvents
    .filter(([event, key]) => data[key]?.enabled !== false && !data.notifyAdmins &&
      !data.staffRecipients?.some((r) => r.email && (!r.events?.length || r.events.includes(event))))
    .map(([, , label]) => label);
  return (
    <div style={box}>
      {mock ? (
        <div role="alert" style={{ color: '#991b1b', fontWeight: 600 }}>
          Giả lập – chưa gửi. {emailEnv.apiKey ? 'EMAIL_MOCK=true đang bật.' : 'Thiếu RESEND_API_KEY.'}
          {' '}Email chỉ lưu trong Lịch sử email.
        </div>
      ) : null}
      {data.enabled === false ? <div style={warn}>Đã tắt gửi email tự động. Email thử vẫn được xử lý.</div> : null}
      {data.enabled !== false && missingRecipients.length > 0 ? (
        <div style={warn}>
          Chưa có người nhận nội bộ cố định cho {missingRecipients.join(', ')}. Hãy thêm email nội bộ hoặc bật gửi cho Admin.
        </div>
      ) : null}
      <div>
        Kênh gửi: <strong>{mock ? 'Mock' : 'Resend'}</strong>
        {' · '}RESEND_API_KEY: {emailEnv.apiKey ? 'đã khai báo' : 'còn thiếu'}
      </div>
      <div>
        Webhook trạng thái (đã đến / đã mở / bounce):{' '}
        {webhook ? (
          <span style={ok}>đã khai báo RESEND_WEBHOOK_SECRET</span>
        ) : (
          <span style={warn}>chưa có RESEND_WEBHOOK_SECRET</span>
        )}{' '}
        – URL: <code>{emailEnv.serverUrl}/api/webhooks/resend</code>
      </div>
      <div>
        Người gửi {data.fromEmail ? 'trong cấu hình' : 'mặc định (EMAIL_FROM)'}: <code>{from}</code>
        {!validSender ? <div style={warn}>Hãy đặt Email người gửi hoặc EMAIL_FROM bằng địa chỉ thuộc tên miền đã xác minh trên Resend.</div> : null}
      </div>
      <div>Kiểm tra này chỉ đọc cấu hình tại chỗ. Hãy xác minh tên miền và webhook trên Resend. “Đã gửi” chưa xác nhận thư đã đến.</div>
      <div>
        Xem mẫu giao diện:{' '}
        {[
          ['StaffNotification', 'Thông báo nội bộ'],
          ['OrderConfirmation', 'Xác nhận đơn hàng'],
          ['CustomerNotification', 'Thông báo cho khách'],
        ].map(([tpl, label], i) => (
          <React.Fragment key={tpl}>
            {i ? ' · ' : null}
            <a href={`/api/email-logs/preview?template=${tpl}`} target="_blank" rel="noreferrer" style={{ textDecoration: 'underline' }}>
              {label}
            </a>
          </React.Fragment>
        ))}
      </div>
      <EmailTestButton mock={mock} />
    </div>
  );
}

export default EmailSettingsStatus;
