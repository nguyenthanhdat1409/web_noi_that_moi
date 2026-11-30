'use client';
import React, { useEffect, useState } from 'react';
import { DefaultListView, useListDrawerContext } from '@payloadcms/ui';
import { useSearchParams } from 'next/navigation';
import { Icon } from '../admin/icons';
import { ProductManager } from './ProductManager';

type Props = React.ComponentProps<typeof DefaultListView> & { viewType?: string };

const KEY = 'lf-products-mode';

/**
 * List view của collection Sản phẩm (admin.components.views.list.Component).
 * - Mặc định: giao diện quản lý dạng lưới ảnh / danh sách (ProductManager).
 * - Drawer chọn sản phẩm (VD: "Sản phẩm liên quan") và Thùng rác: giữ nguyên bảng mặc định
 *   của Payload để không ảnh hưởng chức năng chọn / khôi phục.
 * - Người dùng có thể chuyển sang "dạng bảng" của Payload (ghi nhớ trên trình duyệt).
 */
export function ProductsListView(props: Props) {
  const { isInDrawer } = useListDrawerContext();
  const params = useSearchParams();
  const [table, setTable] = useState<boolean | null>(null);

  useEffect(() => {
    let v = false;
    try {
      if (params?.get('view') === 'table') window.localStorage.setItem(KEY, 'table');
      v = window.localStorage.getItem(KEY) === 'table';
    } catch {
      v = params?.get('view') === 'table';
    }
    setTable(v);
  }, [params]);

  if (isInDrawer || props.viewType === 'trash') return <DefaultListView {...props} />;
  if (table === null) return <div className="lf-pm" aria-busy="true" />;

  if (table) {
    return (
      <>
        <div className="lf-pm-modebar">
          <span>Đang xem dạng bảng của Payload.</span>
          <button
            type="button"
            className="lf-link"
            onClick={() => {
              try {
                window.localStorage.removeItem(KEY);
              } catch {
                /* bỏ qua */
              }
              setTable(false);
              if (params?.get('view') === 'table') window.history.replaceState(null, '', window.location.pathname);
            }}
          >
            <Icon name="grid" size={14} /> Về giao diện quản lý bằng hình ảnh
          </button>
        </div>
        <DefaultListView {...props} />
      </>
    );
  }

  return (
    <ProductManager
      hasCreatePermission={props.hasCreatePermission}
      onTableMode={() => {
        try {
          window.localStorage.setItem(KEY, 'table');
        } catch {
          /* bỏ qua */
        }
        setTable(true);
      }}
    />
  );
}

export default ProductsListView;
