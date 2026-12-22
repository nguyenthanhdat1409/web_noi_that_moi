'use client';
import {
  Button,
  useAuth,
  useConfig,
  useDocumentInfo,
  useEditDepth,
  useForm,
  useFormBackgroundProcessing,
  useFormModified,
  useFormProcessing,
  useLocale,
} from '@payloadcms/ui';
import { formatAdminURL } from 'payload/shared';
import { missingFields } from './model';
import { useProduct } from './useProduct';

function jumpToField(button: HTMLElement, path: string) {
  const tabs = button.closest('form')?.querySelector('.product-editor-tabs');
  if (!tabs) return;
  const variant = path.startsWith('variant');
  tabs.querySelectorAll<HTMLButtonElement>('.tabs-field__tab-button')[variant ? 2 : 0]?.click();
  requestAnimationFrame(() => {
    const key = path.replaceAll('.', '__');
    const target = tabs.querySelector<HTMLElement>(`#quick-${key}, #field-${key}`);
    target?.scrollIntoView({ block: 'center' });
    const input = target?.matches('input') ? target : target?.querySelector<HTMLElement>('input:not([type=hidden]),button');
    input?.focus({ preventScroll: true });
  });
}

function SaveAndAdd() {
  const {
    config: { routes },
  } = useConfig();
  const { id, uploadStatus } = useDocumentInfo();
  const { code } = useLocale();
  const { submit } = useForm();
  const modified = useFormModified();
  const processing = useFormProcessing();
  const saving = useFormBackgroundProcessing();
  const depth = useEditDepth();
  const { user } = useAuth();
  if (depth > 1 || !(user as { roles?: string[] } | null)?.roles?.includes('admin')) return null;

  async function save() {
    if (modified || !id) {
      const action = formatAdminURL({
        apiRoute: routes.api,
        path: `/products${id ? '/' + id : ''}?locale=${code}&depth=0&fallback-locale=null&draft=true`,
      });
      const result = await submit({
        action,
        method: id ? 'PATCH' : 'POST',
        overrides: { _status: 'draft' },
        skipValidation: true,
      });
      if (!result?.res.ok) return;
    }
    // Tải form trống cả khi đang ở URL tạo mới, sau khi Payload xác nhận đã lưu.
    window.location.assign(formatAdminURL({ adminRoute: routes.admin, path: `/collections/products/create?locale=${code}` }));
  }

  return (
    <>
      <Button
        type="button"
        buttonStyle="secondary"
        disabled={processing || saving || uploadStatus === 'uploading'}
        onClick={save}
      >
        Lưu và thêm sản phẩm khác
      </Button>
      <small>Thay đổi sẽ được lưu vào bản nháp.</small>
    </>
  );
}

export function Checklist() {
  const missing = missingFields(useProduct());
  return (
    <section>
      <strong>Còn thiếu gì để xuất bản?</strong>
      {missing.length ? (
        <ul style={{ paddingInlineStart: 18 }}>
          {missing.map(({ path, label }) => (
            <li key={path}>
              <button
                className="btn--unstyled"
                type="button"
                style={{ textAlign: 'left', textDecoration: 'underline', paddingBlock: 5 }}
                onClick={(event) => jumpToField(event.currentTarget, path)}
              >
                {label}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p>Đã đủ thông tin chính.</p>
      )}
      <SaveAndAdd />
    </section>
  );
}
