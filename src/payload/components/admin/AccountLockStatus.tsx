import type { UIFieldServerComponent } from 'payload';
import { AccountLockStatusClient } from './AccountLockStatusClient';

/**
 * Payload luôn render nút "Mở khóa tài khoản" (#force-unlock) trên trang chi tiết user,
 * kể cả khi tài khoản không bị khóa. `lockUntil` là field ẩn (không gửi xuống client),
 * nên đọc ở server rồi truyền trạng thái khóa cho component client.
 */
export const AccountLockStatus: UIFieldServerComponent = async ({ id, collectionSlug, payload, i18n }) => {
  let lockUntil: string | null = null;

  if (id) {
    try {
      const doc = (await payload.findByID({
        collection: collectionSlug as 'users',
        id,
        depth: 0,
        overrideAccess: true,
        showHiddenFields: true,
        select: { lockUntil: true },
      })) as { lockUntil?: string | null };
      if (doc?.lockUntil && new Date(doc.lockUntil).getTime() > Date.now()) lockUntil = doc.lockUntil;
    } catch {
      lockUntil = null;
    }
  }

  return <AccountLockStatusClient lockUntil={lockUntil} lang={i18n?.language === 'en' ? 'en' : 'vi'} />;
};

export default AccountLockStatus;
