import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Bỏ chữ "Website thương hiệu:" / "Brand website:" trước link web của Mền gối nhung và Black or White
// (chữ do 20261229_120000_brand_collections tạo). Giữ link: đó là nội dung duy nhất, xoá hết thì web ẩn thương hiệu.
// Chỉ đổi khi đoạn đầu vẫn đúng chữ đó và ngay sau là link. Sửa cả bản phiên bản vì form admin đọc từ đó.
// (Không kèm file .json snapshot: migration chỉ đổi dữ liệu.)
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    UPDATE product_collections_locales l SET description = l.description #- '{root,children,0,children,0}'
    FROM product_collections c
    WHERE l._parent_id = c.id AND c.slug IN ('men-goi-nhung', 'black-or-white')
      AND trim(l.description #>> '{root,children,0,children,0,text}') IN ('Website thương hiệu:', 'Brand website:')
      AND l.description #>> '{root,children,0,children,1,type}' = 'link';

    UPDATE _product_collections_v_locales l SET version_description = l.version_description #- '{root,children,0,children,0}'
    FROM _product_collections_v v
    WHERE l._parent_id = v.id AND v.version_slug IN ('men-goi-nhung', 'black-or-white')
      AND trim(l.version_description #>> '{root,children,0,children,0,text}') IN ('Website thương hiệu:', 'Brand website:')
      AND l.version_description #>> '{root,children,0,children,1,type}' = 'link';`)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  payload.logger.warn('20261230_110000_brand_website_label: down() is a no-op')
}
