import { importTask } from './payload/import/queue';
import Shipping from './payload/globals/Shipping';
import { Reviews } from './payload/globals/Reviews';
import path from 'path';
import { fileURLToPath } from 'url';
import { buildConfig } from 'payload';
import { postgresAdapter } from '@payloadcms/db-postgres';
import { lexicalEditor } from '@payloadcms/richtext-lexical';
import { s3Storage } from '@payloadcms/storage-s3';
import { csrfOrigins } from './payload/csrfOrigins';
import { vi } from '@payloadcms/translations/languages/vi';
import { en } from '@payloadcms/translations/languages/en';
import sharp from 'sharp';
import { resendAdapter } from '@payloadcms/email-resend';

import { Users } from './payload/collections/Users';
import { Media } from './payload/collections/Media';
import { Categories } from './payload/collections/Categories';
import { ProductCollections } from './payload/collections/ProductCollections';
import { Products } from './payload/collections/Products';
import { ProductImports } from './payload/collections/ProductImports';
import { Pages } from './payload/collections/Pages';
import { Posts } from './payload/collections/Posts';
import { Leads } from './payload/collections/Leads';
import { Appointments } from './payload/collections/Appointments';
import { Orders } from './payload/collections/Orders';
import { AuditLogs } from './payload/collections/AuditLogs';
import { EmailLogs } from './payload/collections/EmailLogs';
import { SiteSettings } from './payload/globals/SiteSettings';
import { Navigation } from './payload/globals/Navigation';
import { RoomImages } from './payload/globals/RoomImages';
import { Footer } from './payload/globals/Footer';
import { Homepage } from './payload/globals/Homepage';
import { EmailSettings } from './payload/globals/EmailSettings';
import { sendEmailTask } from './payload/email/task';
import { emailEnv, isMockEmail } from './payload/email/env';
import { publicCache } from './payload/plugins/publicCache';
import { uploadHelp } from './payload/plugins/uploadHelp';
import { ADMIN_DATE_FORMAT, adminList } from './payload/plugins/adminList';
import { adminUX } from './payload/plugins/adminUX';
import { dashboardEndpoints } from './payload/dashboard/endpoints';

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

// Ảnh: dev lưu ổ đĩa local (thư mục /media). Khi có đủ biến S3_* (Cloudflare R2) thì tự chuyển sang S3.
// Email hệ thống của Payload (quên mật khẩu admin...) cũng gửi qua Resend khi có RESEND_API_KEY.
const fromMatch = /^(.*)<(.+)>\s*$/.exec(emailEnv.defaultFrom);
const systemEmail = isMockEmail()
  ? undefined
  : resendAdapter({
      apiKey: emailEnv.apiKey,
      defaultFromAddress: (fromMatch?.[2] ?? emailEnv.defaultFrom).trim(),
      defaultFromName: (fromMatch?.[1] ?? "Linh's Furniture").trim().replace(/^"|"$/g, ''),
    });

const useS3 = Boolean(process.env.S3_BUCKET && process.env.S3_ACCESS_KEY_ID && process.env.S3_SECRET_ACCESS_KEY);

const serverURL = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000';

export default buildConfig({
  serverURL,
  // Origin được nhận cookie đăng nhập cho lệnh ghi (xem src/payload/csrfOrigins.ts).
  csrf: csrfOrigins(serverURL),
  secret: process.env.PAYLOAD_SECRET || '',
  admin: {
    user: Users.slug,
    meta: { titleSuffix: " – Linh's Furniture Admin" },
    importMap: { baseDir: path.resolve(dirname) },
    // Giao diện "Premium Furniture": chỉ khoá theme sáng (bảng màu kem/nâu gỗ thiết kế cho nền sáng).
    theme: 'light',
    // Ngày giờ toàn admin (cột danh sách, Ngày tạo / Cập nhật lần cuối): 01/12/2026 10:03:15, giờ Asia/Ho_Chi_Minh.
    dateFormat: ADMIN_DATE_FORMAT,
    avatar: { Component: '/payload/components/admin/Avatar#Avatar' },
    components: {
      graphics: {
        Logo: '/payload/components/admin/Brand#BrandLogo',
        Icon: '/payload/components/admin/Brand#BrandIcon',
      },
      beforeNav: ['/payload/components/admin/Brand#NavBrand'],
      beforeNavLinks: ['/payload/components/admin/NavDashboardLink#NavDashboardLink'],
      afterNavLinks: ['/payload/components/admin/NavWikiLink#NavWikiLink'],
      actions: [
        '/payload/components/admin/MobileBack#MobileBack',
        '/payload/components/admin/HeaderSearch#HeaderSearch',
        '/payload/components/admin/HeaderNotifications#HeaderNotifications',
        '/payload/components/admin/AccountMenu#AccountMenu',
      ],
      beforeLogin: ['/payload/components/admin/LoginIntro#LoginIntro'],
      afterLogin: ['/payload/components/admin/LoginPasswordToggle#LoginPasswordToggle'],
      views: { dashboard: { Component: '/payload/components/Dashboard#Dashboard' } },
      // Đăng xuất → về trang chủ website thay vì màn hình đăng nhập admin.
      logout: { Button: '/payload/components/admin/Logout#NavLogoutButton' },
    },
  },
  i18n: { supportedLanguages: { vi, en }, fallbackLanguage: 'vi' },
  localization: {
    locales: [
      { code: 'vi', label: 'Tiếng Việt' },
      { code: 'en', label: 'English' },
    ],
    defaultLocale: 'vi',
    fallback: true,
  },
  collections: [Products, ProductImports, Categories, ProductCollections, Media, Pages, Posts, Leads, Appointments, Orders, EmailLogs, Users, AuditLogs],
  globals: [Shipping, Reviews, SiteSettings, Homepage, RoomImages, Navigation, Footer, EmailSettings],
  // Dashboard admin: /api/dashboard/stats (JSON) và /api/dashboard/export (Excel).
  endpoints: dashboardEndpoints,
  // Hàng đợi gửi email (Payload Jobs): job được chạy ngay sau mỗi request (next/server `after`);
  // job lỗi được thử lại bởi autoRun (máy chủ chạy liên tục: dev, Docker) hoặc Vercel Cron gọi /api/payload-jobs/run.
  jobs: {
    tasks: [sendEmailTask, importTask],
    deleteJobOnComplete: true,
    access: {
      // Vercel Cron gửi header "Authorization: Bearer <CRON_SECRET>"; admin đăng nhập cũng chạy được.
      run: ({ req }) => {
        const secret = emailEnv.cronSecret;
        if (secret && req.headers.get('authorization') === `Bearer ${secret}`) return true;
        return Boolean((req.user as { roles?: string[] } | null)?.roles?.includes('admin'));
      },
    },
    autoRun: process.env.VERCEL || process.env.JOBS_AUTORUN === 'false' ? undefined : [{ cron: '* * * * *', queue: 'default', limit: 20 }],
  },
  editor: lexicalEditor(),
  email: systemEmail,
  db: postgresAdapter({
    pool: { connectionString: process.env.DATABASE_URL || '' },
    // Dev: tự đồng bộ schema (push). Production: dùng `npm run payload migrate`.
    push: process.env.PAYLOAD_DB_PUSH !== 'false',
    migrationDir: path.resolve(dirname, 'migrations'),
  }),
  sharp,
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  plugins: [
    adminList,
    uploadHelp,
    adminUX,
    publicCache,
    s3Storage({
      enabled: useS3,
      collections: { media: true, 'product-imports': { prefix: 'imports' } },
      bucket: process.env.S3_BUCKET || '',
      config: {
        endpoint: process.env.S3_ENDPOINT,
        region: process.env.S3_REGION || 'auto',
        forcePathStyle: true,
        credentials: {
          accessKeyId: process.env.S3_ACCESS_KEY_ID || '',
          secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || '',
        },
      },
    }),
  ],
});
