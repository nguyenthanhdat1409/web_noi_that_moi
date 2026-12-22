'use client';
import { RadioGroupField } from '@payloadcms/ui';
import { MoneyField } from '../MoneyField';
import type { NumberFieldClientComponent, RadioFieldClientComponent } from 'payload';
import { canBuyDirect, priceBounds, priceMode, validateProductPrice } from '../../../lib/priceMode';
import { money } from '../products/shared';
import { hasVariantPrice, showPriceField } from './model';
import { useProduct } from './useProduct';

export const PriceTypeField: RadioFieldClientComponent = (props) => {
  const product = useProduct();
  // Giá trị suy ra chỉ để hiển thị. Không ghi đè sản phẩm cũ khi vừa mở form.
  return <RadioGroupField {...props} field={{ ...props.field, required: true }} value={priceMode(product)} />;
};

// Cập nhật cùng nhịp với nút chọn, giữ giá trị trong form khi ẩn ô.
export const ProductMoney: NumberFieldClientComponent = (props) => {
  const product = useProduct();
  const visible = showPriceField(product, props.field.name, props.path?.startsWith('variants.'));
  return visible ? <MoneyField {...props} /> : null;
};

export function PricePreview() {
  const product = useProduct();
  const mode = priceMode(product);
  const error = validateProductPrice(product);
  const { min, max } = priceBounds(product);
  const price = mode === 'contact' ? 'Liên hệ tư vấn' : min === max ? money(min) : `${money(min)} – ${money(max)}`;

  return (
    <div aria-live="polite" style={{ padding: 12, background: 'var(--theme-elevation-50)', borderRadius: 6 }}>
      {mode === 'range' && hasVariantPrice(product) && (
        <>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            <label>
              Giá từ <input readOnly value={money(min)} />
            </label>
            <label>
              Giá đến <input readOnly value={money(max)} />
            </label>
          </div>
          <p>Tự tính theo giá bán của các biến thể. Sửa trong tab Kích cỡ / màu.</p>
        </>
      )}
      {error ? (
        <strong style={{ color: 'var(--theme-error-600)' }}>{error}</strong>
      ) : (
        <>
          Khách sẽ thấy: <strong>{price}</strong> và nút {canBuyDirect(product) ? 'Thêm vào giỏ' : 'Nhận báo giá'}
        </>
      )}
    </div>
  );
}
