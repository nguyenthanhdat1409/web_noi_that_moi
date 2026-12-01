'use client';
import { useConfig, useDocumentInfo, useEditDepth } from '@payloadcms/ui';
import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';

// Tạo người dùng xong → quay về danh sách người dùng, người mới nhất lên đầu.
// Payload mặc định chuyển sang trang chi tiết /users/:id (và hiện toast "thành công" ở đó).
// Ở trang tạo mới: khi lưu thành công (lastUpdateTime đổi) → đặt cờ trong sessionStorage.
// Ở trang chi tiết vừa được chuyển tới: thấy cờ → xoá cờ và replace sang trang danh sách.
// Toast thành công vẫn hiện vì Toaster nằm ở layout admin, không mất khi chuyển trang.
const FLAG = 'users:redirect-to-list-after-create';

export function UsersRedirectAfterCreate() {
  const { id, lastUpdateTime, collectionSlug } = useDocumentInfo();
  const depth = useEditDepth();
  const {
    config: {
      routes: { admin: adminRoute },
    },
  } = useConfig();
  const router = useRouter();
  const initialUpdateTime = useRef(lastUpdateTime);

  // Trang tạo mới (không phải drawer): đánh dấu khi lưu thành công.
  useEffect(() => {
    if (id || depth > 1) return;
    if (lastUpdateTime && lastUpdateTime !== initialUpdateTime.current) {
      try {
        window.sessionStorage.setItem(FLAG, '1');
      } catch {
        /* ignore */
      }
    }
  }, [id, depth, lastUpdateTime]);

  // Trang chi tiết vừa tạo: chuyển về danh sách, mới nhất lên đầu.
  useEffect(() => {
    if (!id || depth > 1) return;
    let pending = false;
    try {
      pending = window.sessionStorage.getItem(FLAG) === '1';
      if (pending) window.sessionStorage.removeItem(FLAG);
    } catch {
      /* ignore */
    }
    if (pending) {
      router.replace(`${adminRoute}/collections/${collectionSlug ?? 'users'}?sort=-createdAt&page=1`);
    }
  }, [id, depth, adminRoute, collectionSlug, router]);

  return null;
}
