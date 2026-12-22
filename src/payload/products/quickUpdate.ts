// Sửa nhanh sản phẩm từ trang danh sách admin (Nổi bật, Tình trạng, giá trong panel, bỏ vào thùng rác…).
//
// Vì sao không PATCH /api/products thẳng: sản phẩm bật bản nháp + tự lưu. Khi sản phẩm ĐANG BÁN mà có bản nháp
// chưa xuất bản (vd. ai đó sửa dở rồi để đó), Payload lấy BẢN NHÁP làm gốc cho mọi lần lưu không phải nháp:
// sản phẩm bị chuyển thành "nháp" (mất khỏi website) và nội dung nháp – kể cả giá gõ nhầm – bị đẩy ra bản chính.
//
// Cách làm ở đây, cho từng sản phẩm:
// - Không có bản nháp dở → lưu bình thường như trước (Payload, đủ hook / quyền / nhật ký).
// - Có bản nháp dở → (1) ghi các field đơn giản trong QUICK_FIELDS thẳng vào bản đang bán (giữ nguyên nội dung,
//   trạng thái "đã xuất bản", tính lại field lọc/sắp xếp), rồi (2) áp cùng thay đổi vào bản nháp để lần xuất bản
//   sau không làm mất thay đổi. Bản nháp dở vẫn giữ nguyên để người sửa tiếp tục.
/* eslint-disable @typescript-eslint/no-explicit-any */
import { APIError, commitTransaction, initTransaction, killTransaction, type Endpoint, type Payload, type PayloadRequest } from 'payload';
import { computeDerived } from '../../lib/catalog/derived';
import { refresh } from '../plugins/publicCache';
import { validateProductPrice } from '../../lib/priceMode';
import { isAdminUser } from '../access';

/** Field được phép sửa nhanh: chỉ field đơn giản (không song ngữ, không mảng) → ghi thẳng một dòng an toàn. */
export const QUICK_FIELDS = ['featured', 'bestSeller', 'availability', 'price', 'salePrice', 'sortOrder', 'deletedAt'] as const;
const ADMIN_ONLY = new Set(['price', 'salePrice', 'deletedAt']);

type Id = number | string;

export function validateQuickData(data: unknown, admin: boolean): Record<string, unknown> {
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new APIError('Dữ liệu không hợp lệ.', 400);
  const entries = Object.entries(data as Record<string, unknown>);
  if (!entries.length) throw new APIError('Không có thay đổi nào.', 400);
  for (const [k] of entries) {
    if (!(QUICK_FIELDS as readonly string[]).includes(k)) throw new APIError(`Không sửa nhanh được trường "${k}". Mở sản phẩm để sửa.`, 400);
    if (ADMIN_ONLY.has(k) && !admin) throw new APIError('Bạn không có quyền thực hiện lệnh này.', 403);
  }
  return Object.fromEntries(entries);
}

/** Sản phẩm đang bán và có bản nháp mới hơn chưa xuất bản? */
export async function hasPendingDraft(payload: Payload, req: PayloadRequest, id: Id): Promise<boolean> {
  const main: any = await payload.findByID({ collection: 'products', id, depth: 0, draft: false, overrideAccess: true, req, trash: true } as any);
  if (main?._status !== 'published') return false;
  const { docs } = await payload.findVersions({
    collection: 'products',
    where: { parent: { equals: id } },
    sort: '-updatedAt',
    limit: 1,
    depth: 0,
    overrideAccess: true,
    req,
  });
  return (docs[0] as any)?.version?._status === 'draft';
}

export async function quickUpdateProduct(payload: Payload, req: PayloadRequest, id: Id, data: Record<string, unknown>, locale?: string) {
  const common = { collection: 'products' as const, id, req, user: req.user, overrideAccess: false, depth: 0, locale: locale as any };

  if (!(await hasPendingDraft(payload, req, id))) {
    await payload.update({ ...common, data } as any);
    return;
  }

  // (1) Bản đang bán: chỉ đổi đúng các field này, giữ nguyên phần còn lại và trạng thái đã xuất bản.
  const main: any = await payload.findByID({ collection: 'products', id, depth: 0, draft: false, overrideAccess: true, req, trash: true } as any);
  const rest = Object.fromEntries(Object.entries(data).filter(([k]) => k !== '_status'));
  const error = validateProductPrice({ ...main, ...rest });
  if (error && ('price' in rest || 'salePrice' in rest)) throw new APIError(error,400,undefined,true);
  await payload.db.updateOne({
    collection: 'products',
    id,
    data: {
      ...rest,
      ...computeDerived({ ...main, ...rest }),
      updatedAt: new Date().toISOString(),
      ...(req.user?.collection === 'users' ? { updatedBy: req.user.id } : {}),
    },
    req,
  });

  if (req.payload) refresh(req,'products');
  // (2) Bản nháp dở: áp cùng thay đổi (bỏ vào thùng rác thì không cần), qua Payload để có hook / nhật ký.
  if (!('deletedAt' in data)) await payload.update({ ...common, data, draft: true } as any);
}

export const productQuickUpdateEndpoint: Endpoint = {
  // PATCH /api/products/quick-update  body: { ids: (number|string)[], data: {...}, locale?: 'vi' | 'en' }
  path: '/quick-update',
  method: 'patch',
  handler: async (req) => {
    if (!req.user) return Response.json({ errors: [{ message: 'Bạn cần đăng nhập.' }] }, { status: 401 });
    let body: any;
    try {
      body = await req.json?.();
    } catch {
      body = null;
    }
    const ids: Id[] = Array.isArray(body?.ids) ? body.ids.filter((x: unknown) => typeof x === 'number' || typeof x === 'string').slice(0, 200) : [];
    if (!ids.length) return Response.json({ errors: [{ message: 'Chưa chọn sản phẩm.' }] }, { status: 400 });
    const locale = body?.locale === 'en' ? 'en' : 'vi';

    let data: Record<string, unknown>;
    try {
      data = validateQuickData(body?.data, isAdminUser(req));
    } catch (err) {
      const e = err as APIError;
      return Response.json({ errors: [{ message: e.message }] }, { status: e.status ?? 400 });
    }

    const errors: { id: Id; message: string }[] = [];
    for (const id of ids) {
      // Mỗi sản phẩm một transaction: lỗi ở sản phẩm này không làm hỏng sản phẩm khác, và hai bước (1)(2) đi cùng nhau.
      const shouldCommit = await initTransaction(req);
      try {
        await quickUpdateProduct(req.payload, req, id, data, locale);
        if (shouldCommit) await commitTransaction(req);
      } catch (err) {
        if (shouldCommit) await killTransaction(req);
        errors.push({ id, message: (err as Error).message || 'Không lưu được' });
      }
    }

    const { docs } = await req.payload.find({
      collection: 'products',
      where: { id: { in: ids } },
      depth: 1,
      draft: true,
      locale,
      limit: ids.length,
      pagination: false,
      req,
      user: req.user,
      overrideAccess: false,
      trash: true,
    } as any);
    const status = errors.length && errors.length === ids.length ? (errors[0].message.includes('quyền') ? 403 : 400) : 200;
    return Response.json({ docs, errors: errors.map((e) => ({ message: `#${e.id}: ${e.message}` })) }, { status });
  },
};
