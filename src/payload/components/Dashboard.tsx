import { Gutter } from '@payloadcms/ui';
import type { Payload, TypedUser } from 'payload';
import React, { Suspense } from 'react';
import { Icon } from './admin/icons';
import { DashboardInsights, Skeleton as InsightsSkeleton } from './dashboard/DashboardInsights';
import { getDashboardStats, parseDashboardQuery, type DashboardStats } from '../dashboard/stats';
import { approvedBank } from '../../lib/checkout/bankTransfer';
import { isMockEmail } from '../email/env';

type Props = { payload: Payload; user?: TypedUser | null };

const AVAILABILITY: Record<string, string> = {
  'in-stock': 'Có sẵn',
  new: 'Mới về',
  'made-to-order': 'Đặt làm',
};

const TZ = 'Asia/Ho_Chi_Minh';
const vnd = (n: number) => new Intl.NumberFormat('vi-VN').format(n) + ' ₫';

function greeting() {
  const h = Number(new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', hour12: false }).format(new Date()));
  if (h < 11) return 'Chào buổi sáng';
  if (h < 14) return 'Chào buổi trưa';
  if (h < 18) return 'Chào buổi chiều';
  return 'Chào buổi tối';
}

type MediaDoc = { url?: string | null; alt?: string | null; sizes?: { thumbnail?: { url?: string | null }; card?: { url?: string | null } } };
type ProductDoc = {
  id: number | string;
  name?: string;
  code?: string;
  price?: number | null;
  availability?: string;
  _status?: string;
  featuredImage?: MediaDoc | number | string | null;
};

function imageUrl(img: ProductDoc['featuredImage']) {
  if (!img || typeof img !== 'object') return null;
  return img.sizes?.card?.url || img.sizes?.thumbnail?.url || img.url || null;
}

const alertStyle = { background: '#fef2f2', color: '#991b1b', border: '1px solid #fca5a5', borderRadius: 8, padding: '12px 16px', marginBottom: 16 };

// Hướng dẫn chuyển khoản có thể chứa dữ liệu demo ở riêng một ngôn ngữ.
export async function BankWarning({ payload }: Pick<Props, 'payload'>) {
  const checks = await Promise.all((['vi', 'en'] as const).map(async (locale) => {
    try {
      const settings = await payload.findGlobal({
        slug: 'site-settings', locale, fallbackLocale: 'vi', depth: 0, select: { bankTransfer: true },
      });
      return approvedBank(settings.bankTransfer) ? null : locale;
    } catch {
      return 'unknown';
    }
  }));
  if (checks.every((result) => result === null)) return null;

  return (
    <div role="alert" style={alertStyle}>
      {checks.includes('unknown') ? (
        <strong>Không thể kiểm tra cấu hình chuyển khoản.</strong>
      ) : (
        <strong>Chuyển khoản và VietQR đang tắt trên trang {checks.filter(Boolean).map((locale) => locale === 'vi' ? 'tiếng Việt' : 'tiếng Anh').join(' và ')}.</strong>
      )}{' '}
      Hãy kiểm tra thông tin, xoá dữ liệu demo và xác minh tài khoản trong{' '}
      <a href="/admin/globals/site-settings" style={{ color: 'inherit', textDecoration: 'underline' }}>Thông tin showroom → Thanh toán</a>.
    </div>
  );
}

export function Dashboard({ payload, user }: Props) {
  if (!user) return null;
  const roles = ((user as { roles?: string[] | null }).roles ?? []) as string[];
  const isAdmin = roles.includes('admin');

  const today = new Intl.DateTimeFormat('vi-VN', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());
  const firstName = ((user as { name?: string }).name ?? '').trim().split(/\s+/).pop() || '';

  return (
    <Gutter className="dashboard lf-dash">
      {isMockEmail() ? (
        <div role="alert" style={alertStyle}>
          <strong>Email đang ở chế độ giả lập.</strong> Showroom và khách hàng sẽ không nhận được email thông báo.
          Hãy kiểm tra trực tiếp đơn hàng, lịch hẹn và yêu cầu tư vấn.{' '}
          {isAdmin ? <a href="/admin/globals/email-settings" style={{ color: 'inherit', textDecoration: 'underline' }}>Kiểm tra cấu hình email</a> : null}
        </div>
      ) : null}
      {isAdmin ? (
        <Suspense fallback={null}>
          <BankWarning payload={payload} />
        </Suspense>
      ) : null}
      <section className="lf-dash__hero">
        <div className="lf-dash__hero-text">
          <span className="lf-eyebrow">{today}</span>
          <h1>
            {greeting()}
            {firstName ? `, ${firstName}` : ''}
          </h1>
          <p>{isAdmin ? 'Tổng quan hoạt động của toàn bộ showroom hôm nay.' : 'Các khách hàng, lịch hẹn và đơn hàng được giao cho bạn.'}</p>
          <div className="lf-dash__actions">
            {isAdmin ? (
              <a className="lf-btn lf-btn--primary" href="/admin/collections/products/create">
                <Icon name="plus" size={16} /> Thêm sản phẩm
              </a>
            ) : null}
            <a className={`lf-btn ${isAdmin ? 'lf-btn--light' : 'lf-btn--primary'}`} href="/admin/collections/orders/create">
              <Icon name="bag" size={16} /> Tạo đơn hàng
            </a>
            <a className="lf-btn lf-btn--light" href="/admin/collections/appointments/create">
              <Icon name="calendar" size={16} /> Đặt lịch hẹn
            </a>
          </div>
        </div>
        <div className="lf-dash__hero-media" aria-hidden="true" />
      </section>

      {/* Phần lời chào hiện ngay; số liệu + sản phẩm (truy vấn DB) đổ về sau, không chặn cả trang. */}
      <Suspense fallback={<InsightsSkeleton />}>
        <DashboardData payload={payload} user={user} />
      </Suspense>
    </Gutter>
  );
}

async function DashboardData({ payload, user }: { payload: Payload; user: TypedUser }) {
  // Số liệu ban đầu (bộ lọc mặc định 7 ngày) và sản phẩm gần đây truy vấn SONG SONG (trước đây chạy lần lượt);
  // đổi bộ lọc / làm mới do DashboardInsights đảm nhận.
  const [initial, products] = await Promise.all([
    getDashboardStats(payload, user, parseDashboardQuery({})).catch((err) => {
      payload.logger.error({ err, msg: 'Dashboard query failed' });
      return null as DashboardStats | null;
    }),
    payload
      .find({
        collection: 'products',
        sort: '-updatedAt',
        limit: 6,
        depth: 1,
        draft: true,
        overrideAccess: false,
        user,
        // Chỉ các trường thẻ sản phẩm dùng; ảnh chỉ lấy URL cỡ card / thumbnail.
        select: { name: true, code: true, price: true, availability: true, _status: true, featuredImage: true },
        populate: { media: { url: true, sizes: { card: { url: true }, thumbnail: { url: true } } } },
      })
      .then((res) => res.docs as unknown as ProductDoc[])
      .catch((err) => {
        payload.logger.error({ err, msg: 'Dashboard products query failed' });
        return [] as ProductDoc[];
      }),
  ]);

  return (
    <>
      <DashboardInsights initial={initial} initialError={!initial} />


      {products.length ? (
        <section className="lf-card lf-dash__products">
          <header className="lf-card__head">
            <div>
              <h3>Sản phẩm cập nhật gần đây</h3>
              <p>Bấm vào sản phẩm để chỉnh sửa</p>
            </div>
            <a className="lf-link" href="/admin/collections/products?sort=-updatedAt">
              Tất cả sản phẩm <Icon name="arrowRight" size={14} />
            </a>
          </header>
          <div className="lf-products">
            {products.map((p) => {
              const src = imageUrl(p.featuredImage);
              return (
                <a key={p.id} className="lf-product" href={`/admin/collections/products/${p.id}`}>
                  <span className="lf-product__img">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {src ? <img src={src} alt="" loading="lazy" /> : <Icon name="image" size={28} />}
                    {p._status === 'draft' ? <span className="lf-chip lf-chip--draft">Bản nháp</span> : null}
                  </span>
                  <span className="lf-product__body">
                    <strong>{p.name}</strong>
                    <small>
                      {p.code}
                      {p.availability ? ` · ${AVAILABILITY[p.availability] ?? p.availability}` : ''}
                    </small>
                    <span className="lf-product__price">{typeof p.price === 'number' && p.price > 0 ? vnd(p.price) : 'Liên hệ'}</span>
                  </span>
                </a>
              );
            })}
          </div>
        </section>
      ) : null}
    </>
  );
}

export default Dashboard;
