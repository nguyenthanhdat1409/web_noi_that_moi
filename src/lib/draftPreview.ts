import { draftMode, headers } from 'next/headers';
import { PREVIEW_HEADER, validDeadline } from './draftPreviewScope';
import { cache } from 'react';
import { hasRole } from '@/payload/access';
import { getPayloadClient } from './cms';

// Cookie preview có thể còn sau khi đăng xuất. Chỉ dùng chung kết quả trong
// một request giữa layout, metadata và trang, không cache phiên qua các request.
export const isDraftPreview = cache(async (): Promise<boolean> => {
  // Giữ ISR cho trang công khai: chỉ đọc headers khi Next đã bật draft mode.
  if (!(await draftMode()).isEnabled) return false;

  const requestHeaders = await headers();
  if (!validDeadline(requestHeaders.get(PREVIEW_HEADER))) return false;
  try {
    const payload = await getPayloadClient();
    const { user } = await payload.auth({ headers: requestHeaders });
    return user?.collection === 'users' && hasRole(user, 'admin');
  } catch {
    return false;
  }
});
