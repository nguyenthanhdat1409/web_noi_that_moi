'use client';
// Đăng xuất admin → về TRANG CHỦ website (mặc định của Payload: /admin/logout rồi quay lại /admin/login).
// Dùng cho: mục "Đăng xuất" trong menu tài khoản (AccountMenu) và nút đăng xuất ở cuối thanh bên (admin.components.logout.Button).
// Tự đăng xuất do hết phiên (logout-inactivity) vẫn giữ màn hình đăng nhập của Payload.
import { LogOutIcon, useAuth } from '@payloadcms/ui';
import React, { useCallback, useState } from 'react';

/** Trang đích sau khi đăng xuất. */
export const AFTER_LOGOUT_URL = '/';

export function useLogoutToSite() {
  const { logOut } = useAuth();
  const [busy, setBusy] = useState(false);
  const logout = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    try {
      await logOut();
      // Tải lại toàn trang (không dùng router của admin) để rời hẳn khỏi giao diện admin.
      window.location.replace(AFTER_LOGOUT_URL);
    } catch {
      // Không gọi được API đăng xuất → dùng luồng mặc định của Payload để chắc chắn xoá phiên.
      window.location.assign('/admin/logout');
    }
  }, [busy, logOut]);
  return { logout, busy };
}

/** Thay nút đăng xuất ở cuối thanh bên của Payload. */
export function NavLogoutButton({ tabIndex = 0 }: { tabIndex?: number }) {
  const { logout, busy } = useLogoutToSite();
  return (
    <button
      type="button"
      className="nav__log-out lf-nav-logout"
      onClick={logout}
      disabled={busy}
      aria-busy={busy}
      aria-label="Đăng xuất"
      title="Đăng xuất"
      tabIndex={tabIndex}
    >
      <LogOutIcon />
      <span>{busy ? 'Đang đăng xuất…' : 'Đăng xuất'}</span>
    </button>
  );
}

export default NavLogoutButton;
