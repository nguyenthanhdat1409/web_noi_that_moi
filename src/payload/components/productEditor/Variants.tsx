'use client';
import { useAuth, useField, useFormFields, useRowLabel } from '@payloadcms/ui';
import { priceBounds, priceMode, validateProductPrice } from '../../../lib/priceMode';
import { money, type Variant } from '../products/shared';
import { suggestCode, validateVariantCode } from './model';
import { useProduct } from './useProduct';

const title = (v: Variant, index: number) => [v.size, v.color, v.material].filter(Boolean).join(' / ') || `Biến thể ${index + 1}`;

export function VariantLabel() {
  const { data, rowNumber = 0 } = useRowLabel<Variant>();
  const parent = useFormFields(([fields]) => ({
    priceType: fields.priceType?.value as string,
    price: fields.price?.value as number,
    salePrice: fields.salePrice?.value as number,
  }));
  const p = { ...parent, variants: [data] };
  const stock = data.stock === 0 || data.inStock === false ? 'Hết hàng' : data.stock == null ? 'Còn hàng' : `Còn ${data.stock}`;
  return (
    <span>
      {[title(data, rowNumber), data.code, priceMode(p) === 'contact' ? 'Liên hệ' : money(priceBounds(p).min), stock]
        .filter(Boolean)
        .join(' · ')}
    </span>
  );
}

function CodeCell({ index, suggestion, error }: { index: number; suggestion: string; error: true | string }) {
  const { path, value, setValue, disabled } = useField<string>({ path: `variants.${index}.code` });
  return (
    <td>
      <input
        id={`quick-${path.replaceAll('.', '__')}`}
        aria-label={`Mã biến thể ${index + 1}`}
        disabled={disabled}
        style={{ width: '100%' }}
        value={value ?? ''}
        onChange={(event) => setValue(event.target.value)}
      />
      {!value && suggestion && (
        <button type="button" disabled={disabled} onClick={() => setValue(suggestion)}>
          Dùng {suggestion}
        </button>
      )}
      {error !== true && <div style={{ color: 'var(--theme-error-600)' }}>{error}</div>}
    </td>
  );
}

function Amount({ path, label }: { path: string; label: string }) {
  const { value, setValue, disabled } = useField<number | null>({ path });
  return (
    <td>
      <input
        type="text"
        inputMode="numeric"
        disabled={disabled}
        aria-label={label}
        style={{ width: '100%', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}
        value={value?.toLocaleString('vi-VN') ?? ''}
        onChange={(event) => {
          const digits = event.target.value.replace(/\D/g, '');
          setValue(digits ? Number(digits) : null);
        }}
      />
    </td>
  );
}

function StockFlag({ index }: { index: number }) {
  const { value, setValue, disabled } = useField<boolean>({ path: `variants.${index}.inStock` });
  return (
    <td>
      <input
        aria-label={`Còn hàng biến thể ${index + 1}`}
        type="checkbox"
        disabled={disabled}
        checked={value !== false}
        onChange={(event) => setValue(event.target.checked)}
      />
    </td>
  );
}

export function VariantTable({ readOnly }: { readOnly?: boolean }) {
  const p = useProduct();
  const { user } = useAuth();
  const rows = p.variants ?? [];
  if (!rows.length || readOnly || !(user as { roles?: string[] } | null)?.roles?.includes('admin')) return null;
  const prices = priceMode(p) !== 'contact';
  const error = validateProductPrice(p);
  return (
    <section id="field-variantTable" style={{ overflowX: 'auto', maxWidth: '100%' }}>
      <strong>Sửa nhanh biến thể</strong>
      {error && (
        <p role="alert" style={{ color: 'var(--theme-error-600)' }}>
          {error}
        </p>
      )}
      <table style={{ width: '100%', minWidth: prices ? 690 : 440, tableLayout: 'fixed', textAlign: 'left', borderSpacing: 6 }}>
        <thead>
          <tr>
            <th>Phân loại</th>
            <th>Mã</th>
            {prices && (
              <>
                <th>Giá (₫)</th>
                <th>Khuyến mãi (₫)</th>
              </>
            )}
            <th style={{ width: 86 }}>Tồn kho</th>
            <th style={{ width: 74 }}>Còn hàng</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((v, i) => (
            <tr key={v.id ?? i}>
              <th scope="row" style={{ overflowWrap: 'anywhere' }}>
                {title(v, i)}
              </th>
              <CodeCell index={i} suggestion={suggestCode(p.code ?? '', rows, i)} error={validateVariantCode(v.code, rows)} />
              {prices && (
                <>
                  <Amount path={`variants.${i}.price`} label={`Giá biến thể ${i + 1}`} />
                  <Amount path={`variants.${i}.salePrice`} label={`Giá khuyến mãi biến thể ${i + 1}`} />
                </>
              )}
              <Amount path={`variants.${i}.stock`} label={`Tồn kho biến thể ${i + 1}`} />
              <StockFlag index={i} />
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
