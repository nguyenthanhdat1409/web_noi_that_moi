import { enqueueImport, resumeImport } from '../import/queue';
import { rollbackEndpoint } from '../import/rollback';
import { exportEndpoints } from '../import/exportExcel';
import path from 'path';
import { fileURLToPath } from 'url';
import { APIError, type CollectionConfig, type Endpoint, type Where } from 'payload';
import { isAdmin, isAdminUser } from '../access';
import { buildTemplate, runProductImport, importCheckedFile, type CheckedFile, type ImportResult } from '../import/productExcel';

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

// Lịch sử import sản phẩm từ Excel. Mỗi bản ghi = 1 đợt import, giữ lại file gốc + kết quả từng dòng.
// Chỉ cho xác nhận bản đã kiểm tra. Không nhận lại file, nội dung dòng hoặc chế độ từ client.
const confirmImport: Endpoint = {
  path: '/:id/confirm',
  method: 'post',
  handler: async (req) => {
    if (!isAdminUser(req)) return Response.json({ message: 'Không có quyền.' }, { status: 403 });
    const id = Number(req.routeParams?.id);
    if (!Number.isSafeInteger(id) || id <= 0) return Response.json({ message: 'Mã đợt không hợp lệ.' }, { status: 400 });
    const collection = 'product-imports' as const;
    const doc = await req.payload.findByID({ collection, id, depth: 0 });
    const snapshot = doc.details as CheckedFile | null;
    const conflict = () => Response.json({ message: 'Đợt này không thể xác nhận. Hãy tải lại trang để xem kết quả.' }, { status: 409 });
    if (doc.status !== 'checked' || !doc.dryRun || !doc.totalRows || !(doc.created || doc.updated) ||
        req.headers.get('x-confirm-import') !== doc.updatedAt || !Array.isArray(snapshot?.rows) ||
        !Array.isArray(snapshot.results) || snapshot.rows.length !== doc.totalRows) return conflict();

    const explicit = req.headers.get('content-type')?.includes('application/json');
    if (explicit || doc.totalRows > 3) {
      let selection: unknown;
      if (explicit) {
        try { selection = (await req.json?.())?.rows; }
        catch { return Response.json({ message: 'Danh sách dòng không hợp lệ.' }, { status: 400 }); }
      } else {
        if (doc.failed) return conflict();
        selection = snapshot.results.filter(r => r.action === 'would-create' || r.action === 'would-update').map(r => r.row);
      }
      const queued = await enqueueImport(req.payload, id, doc.updatedAt, selection, Number(req.user?.id));
      return queued ? Response.json({ status: 'queued' }, { status: 202 }) : conflict();
    }
    if (doc.failed) return conflict();

    // Một lần nhận việc cho cả nhiều tab / nhiều máy chủ. Không tự chạy lại khi kết nối bị ngắt.
    const claimed = await req.payload.db.updateOne({
      collection,
      where: { id: { equals: id }, dryRun: { equals: true }, status: { equals: 'checked' } },
      options: { atomic: true },
      data: { dryRun: false },
    });
    if (!claimed) return conflict();

    let result: ImportResult;
    try {
      result = await importCheckedFile(req.payload, snapshot, {
        mode: doc.mode, publish: doc.publishMode === 'published', dryRun: false, user: req.user,
      });
    } catch (error) {
      req.payload.logger.error(error);
      result = {
        status: 'failed', totalRows: doc.totalRows, created: 0, updated: 0, failed: 1, skipped: 0, details: [],
        errors: [{ row: 0, message: 'Không thể kiểm tra lại dữ liệu. Hãy tạo đợt mới.' }],
      };
    }
    const { errors, ...summary } = result;
    await req.payload.update({
      collection, id, depth: 0, overrideAccess: true,
      data: { ...summary, details: { ...snapshot, results: result.details }, rowErrors: errors, dryRun: false },
    });
    return Response.json({ status: result.status });
  },
};

export const ProductImports: CollectionConfig = {
  slug: 'product-imports',
  labels: {
    singular: { vi: 'Đợt import sản phẩm', en: 'Product import' },
    plural: { vi: 'Lịch sử import', en: 'Product imports' },
  },
  admin: {
    group: { vi: 'Sản phẩm', en: 'Catalog' },
    useAsTitle: 'filename',
    defaultColumns: ['filename', 'status', 'created', 'updated', 'failed', 'importedBy', 'createdAt'],
    description: {
      vi: 'Tải file Excel theo mẫu để tạo / cập nhật hàng loạt sản phẩm. Mỗi đợt được lưu lại cùng file gốc và kết quả.',
      en: 'Upload an Excel file (template) to create / update products in bulk. Each run keeps the original file and results.',
    },
    components: {
      beforeList: ['/payload/components/ProductImportHelp#ProductImportHelp'],
    },
  },
  defaultSort: '-createdAt',
  disableDuplicate: true,
  disableBulkEdit: true,
  access: {
    read: isAdmin,
    create: isAdmin,
    update: () => false,
    delete: ({ req }) => isAdminUser(req) ? { or: [{ dryRun: { equals: true } }, { status: { not_equals: 'checked' } }] } as Where : false,
  },
  upload: {
    // Lưu cạnh thư mục media (Docker: MEDIA_DIR=/app/media → /app/media/imports). Khi bật S3 thì lưu lên S3 (prefix imports/).
    staticDir: process.env.MEDIA_DIR
      ? path.join(process.env.MEDIA_DIR, 'imports')
      : path.resolve(dirname, '../../../media/imports'),
    // Một số trình duyệt/HĐH gửi .xlsx dưới dạng zip hoặc octet-stream; đuôi file được kiểm tra lại trong hook.
    mimeTypes: [XLSX, 'application/zip', 'application/x-zip-compressed', 'application/octet-stream'],
    disableLocalStorage: false,
  },
  endpoints: [
    confirmImport, resumeImport,
    rollbackEndpoint,
    ...exportEndpoints,
    {
      // GET /api/product-imports/template → tải file Excel mẫu
      path: '/template',
      method: 'get',
      handler: async (req) => {
        if (!isAdminUser(req)) return Response.json({ message: 'Không có quyền.' }, { status: 403 });
        const buf = await buildTemplate(req.payload);
        return new Response(new Uint8Array(buf), {
          headers: {
            'Content-Type': XLSX,
            'Content-Disposition': 'attachment; filename="mau-import-san-pham.xlsx"',
            'Cache-Control': 'no-store',
          },
        });
      },
    },
  ],
  fields: [
    {
      name: 'operation', type: 'text', virtual: true, admin: { hidden: true },
    },
    {
      name: 'help',
      type: 'ui',
      admin: { components: { Field: '/payload/components/ProductImportHelp#ProductImportHelp' } },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'mode',
          type: 'select',
          required: true,
          defaultValue: 'upsert',
          label: { vi: 'Chế độ', en: 'Mode' },
          options: [
            { value: 'upsert', label: { vi: 'Tạo mới + cập nhật theo mã', en: 'Create + update by code' } },
            { value: 'create', label: { vi: 'Chỉ tạo mới (bỏ qua mã đã có)', en: 'Create only' } },
            { value: 'update', label: { vi: 'Chỉ cập nhật mã đã có', en: 'Update only' } },
          ],
          admin: { width: '50%' },
        },
        {
          name: 'publishMode',
          type: 'select',
          required: true,
          defaultValue: 'draft',
          label: { vi: 'Trạng thái sản phẩm', en: 'Product status' },
          options: [
            { value: 'published', label: { vi: 'Xuất bản ngay', en: 'Publish' } },
            { value: 'draft', label: { vi: 'Lưu bản nháp', en: 'Save as draft' } },
          ],
          admin: { width: '50%' },
        },
      ],
    },
    {
      name: 'dryRun',
      type: 'checkbox',
      defaultValue: true,
      label: { vi: 'Chỉ kiểm tra (không ghi dữ liệu)', en: 'Validate only (dry run)' },
      admin: { readOnly: true, description: { vi: 'Lưu chỉ kiểm tra. Hãy xem kết quả trước khi xác nhận import.', en: 'Save to check, then review and confirm.' } },
    },
    { name: 'note', type: 'textarea', label: { vi: 'Ghi chú', en: 'Note' } },

    // ---- Kết quả (tự điền khi import) ----
    {
      name: 'status',
      type: 'select',
      label: { vi: 'Kết quả', en: 'Result' },
      options: [
        { value: 'success', label: { vi: 'Thành công', en: 'Success' } },
        { value: 'partial', label: { vi: 'Thành công một phần', en: 'Partial' } },
        { value: 'failed', label: { vi: 'Thất bại', en: 'Failed' } },
        { value: 'checked', label: { vi: 'Đã kiểm tra (chưa ghi)', en: 'Checked (dry run)' } },
      ],
      admin: { readOnly: true, position: 'sidebar' },
    },
    { name: 'totalRows', type: 'number', label: { vi: 'Số dòng', en: 'Rows' }, admin: { readOnly: true, position: 'sidebar' } },
    { name: 'created', type: 'number', label: { vi: 'Tạo mới', en: 'Created' }, admin: { readOnly: true, position: 'sidebar' } },
    { name: 'updated', type: 'number', label: { vi: 'Cập nhật', en: 'Updated' }, admin: { readOnly: true, position: 'sidebar' } },
    { name: 'skipped', type: 'number', label: { vi: 'Bỏ qua', en: 'Skipped' }, admin: { readOnly: true, position: 'sidebar' } },
    { name: 'failed', type: 'number', label: { vi: 'Lỗi', en: 'Failed' }, admin: { readOnly: true, position: 'sidebar' } },
    {
      name: 'importedBy',
      type: 'relationship',
      relationTo: 'users',
      label: { vi: 'Người import', en: 'Imported by' },
      admin: { readOnly: true, position: 'sidebar' },
    },
    {
      name: 'rowErrors',
      type: 'array',
      label: { vi: 'Lỗi theo dòng', en: 'Row errors' },
      labels: { singular: { vi: 'Lỗi', en: 'Error' }, plural: { vi: 'Lỗi', en: 'Errors' } },
      admin: { hidden: true },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'row', type: 'number', label: { vi: 'Dòng', en: 'Row' }, admin: { width: '15%' } },
            { name: 'code', type: 'text', label: { vi: 'Mã SP', en: 'Code' }, admin: { width: '20%' } },
            { name: 'message', type: 'text', label: { vi: 'Nội dung', en: 'Message' }, admin: { width: '65%' } },
          ],
        },
      ],
    },
    {
      name: 'details',
      type: 'json',
      label: { vi: 'Chi tiết từng dòng', en: 'Row details' },
      admin: { hidden: true },
    },
  ],
  hooks: {
    beforeChange: [
      async ({ data, req, operation }) => {
        if (operation !== 'create') {
          if (req.file) throw new APIError('Không thể thay file của đợt import đã chạy. Hãy tạo đợt import mới.', 400);
          return data;
        }
        const buffer = req.file?.data;
        if (!buffer) throw new APIError('Chưa chọn file Excel (.xlsx).', 400);
        if (!/\.xlsx$/i.test(req.file?.name ?? '')) throw new APIError('Chỉ nhận file Excel .xlsx (tải file mẫu để làm theo).', 400);
        const scope = data.operation === 'price' || data.operation === 'images' ? data.operation : undefined;
        const mode = scope ? 'update' : data.mode === 'create' || data.mode === 'update' ? data.mode : 'upsert';
        const publishMode = data.publishMode === 'published' ? 'published' : 'draft';
        const { errors, rows, details, ...rest } = await runProductImport(req.payload, buffer, {
          mode, operation: scope, publish: publishMode === 'published', dryRun: true, user: req.user,
        });
        return {
          ...data,
          ...rest,
          mode,
          publishMode,
          dryRun: true,
          details: { rows, results: details },
          rowErrors: errors,
          importedBy: req.user?.collection === 'users' ? req.user.id : undefined,
        };
      },
    ],
  },
};
