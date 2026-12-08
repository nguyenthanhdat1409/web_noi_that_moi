// Chỉ dùng ở server. Dữ liệu sản phẩm / danh mục / bài viết / trang từ Payload CMS,
// mọi lỗi (DB tắt, CMS trống) đều rơi về dữ liệu tĩnh trong src/data/*.ts để `next build` vẫn chạy.
/* eslint-disable @typescript-eslint/no-explicit-any */
import { cache } from 'react';
import { JOURNAL, PRODUCTS } from '@/data/home';
import { DESIGN_LINES, DESIGN_LINES_MIN, MENU_MIN_PRODUCTS, OCCASIONS, PRODUCT_GROUPS, PRODUCT_MENU_EXTRAS, STATUS_LINKS, STYLE_LINKS, categoryPath, statusHref } from '@/data/catalog';
import { EMPTY_FILTERS, buildProductWhere } from './filters';
import { slug as toSlug } from '@/data/site';
import { arr, getPayloadClient, mapPost, mapProductCard, mediaAlt, mediaUrl, num, obj, str, warn, type Locale } from '../cms';
import { STATUS_CODE, STATUS_LABEL, type CardProduct, type ProductDetailView, type ProductImage } from '../product';
import { getRelatedProducts } from './related.server';

type Doc = Record<string, any>;

const published = (draft: boolean, where?: Doc): Doc | undefined => {
  if (draft) return where;
  const pub = { _status: { equals: 'published' } };
  return where ? { and: [where, pub] } : pub;
};

const q = (draft: boolean, locale: Locale) => ({
  locale,
  fallbackLocale: 'vi',
  draft,
  // Xem trước bản nháp: bỏ qua access control; bình thường chỉ đọc nội dung đã xuất bản.
  overrideAccess: draft,
});

// ---------------------------------------------------------------------------
// Danh mục
// ---------------------------------------------------------------------------

export type CategoryNode = { id: string; slug: string; title: string; parentId: string | null; description?: string; image: string; imageAlt: string; seo: Doc | null; order: number; inMenu: boolean };

/** Toàn bộ danh mục (ít bản ghi) → map theo id. null khi lỗi. */
export const getCategories = cache(async (locale: Locale = 'vi'): Promise<Map<string, CategoryNode> | null> => {
  try {
    const payload = await getPayloadClient();
    const res = await payload.find({ collection: 'categories' as any, locale, fallbackLocale: 'vi', depth: 1, limit: 500, sort: 'order', overrideAccess: false } as any);
    const map = new Map<string, CategoryNode>();
    for (const c of res.docs as Doc[]) {
      if (!str(c.slug)) continue;
      const parent = c.parent;
      map.set(String(c.id), {
        id: String(c.id),
        slug: c.slug,
        title: str(c.title) || c.slug,
        parentId: parent == null ? null : String(typeof parent === 'object' ? parent.id : parent),
        description: str(c.description),
        image: mediaUrl(c.image, 'large'),
        imageAlt: mediaAlt(c.image),
        seo: obj(c.seo),
        order: num(c.order) ?? 0,
        inMenu: c.showInMegaMenu !== false,
      });
    }
    return map;
  } catch (err) {
    warn('find(categories)', err);
    return null;
  }
});

export type ProductMenuGroup = { title: string; href: string; items: { label: string; href: string }[] };

/**
 * Menu "Sản phẩm" (mega menu máy tính + menu điện thoại): danh mục gốc theo loại → danh mục con,
 * theo "Thứ tự" và chỉ những danh mục bật "Hiện trong mega menu". CMS lỗi / trống → cấu trúc mặc định.
 */
export const getProductMenu = cache(async (locale: Locale = 'vi'): Promise<ProductMenuGroup[]> => {
  const cats = await getCategories(locale);
  const all = cats ? [...cats.values()] : [];
  const byOrder = (a: CategoryNode, b: CategoryNode) => a.order - b.order;
  const label = (c: { title: string; en: string }) => (locale === 'en' ? c.en : c.title);
  // Link phụ cuối nhóm (vd. "Tủ sơn màu" → dòng thiết kế), không phải danh mục.
  const extras = (slug: string) => (PRODUCT_MENU_EXTRAS[slug] ?? []).map((x) => ({ label: label(x), href: x.href }));
  const groups = all
    .filter((c) => !c.parentId && c.inMenu)
    .sort(byOrder)
    .map((g) => ({
      title: g.title,
      href: categoryPath(g.slug),
      items: [...all.filter((c) => c.parentId === g.id && c.inMenu).sort(byOrder).map((c) => ({ label: c.title, href: categoryPath(c.slug) })), ...extras(g.slug)],
    }));
  if (groups.length) return groups;
  return PRODUCT_GROUPS.map((g) => ({
    title: label(g),
    href: categoryPath(g.slug),
    items: [...g.items.map((c) => ({ label: label(c), href: categoryPath(c.slug) })), ...extras(g.slug)],
  }));
});

export type MenuLink = { label: string; href: string };
/** Menu "Bộ sưu tập": mỗi nhóm rỗng = ẩn nhóm. */
export type CollectionMenu = { styles: MenuLink[]; status: MenuLink[]; occasions: MenuLink[]; lines: MenuLink[] };

/**
 * Menu "Bộ sưu tập":
 *   - Phong cách: luôn hiện (trang /phong-cach/<slug>).
 *   - Theo tình trạng hàng: link /san-pham đã lọc; ẩn mục có < MENU_MIN_PRODUCTS sản phẩm.
 *   - Theo dịp / Dòng thiết kế: bộ sưu tập đã xuất bản trong CMS (slug cố định trong src/data/catalog.ts),
 *     ẩn mục có < MENU_MIN_PRODUCTS sản phẩm đã xuất bản; cả nhóm "Dòng thiết kế" ẩn khi còn < DESIGN_LINES_MIN dòng.
 *     → Chỉ cần thêm dữ liệu trong admin là menu tự hiện, không sửa code.
 * CMS lỗi → Phong cách + tình trạng hàng (không đếm được), ẩn Theo dịp / Dòng thiết kế.
 */
export const getCollectionMenu = cache(async (locale: Locale = 'vi'): Promise<CollectionMenu> => {
  const label = (c: { title: string; en: string }) => (locale === 'en' ? c.en : c.title);
  const styles = STYLE_LINKS.map((c) => ({ label: label(c), href: `/phong-cach/${c.slug}` }));
  const allStatus = STATUS_LINKS.map((c) => ({ label: label(c), href: statusHref(c.query) }));
  try {
    const payload = await getPayloadClient();
    const statusCounts = await Promise.all(
      STATUS_LINKS.map((c) =>
        payload
          .count({ collection: 'products' as any, overrideAccess: false, where: buildProductWhere({ ...EMPTY_FILTERS, avail: c.query.avail ? [c.query.avail] : [], sale: !!c.query.sale }) } as any)
          .then((r: any) => Number(r.totalDocs) || 0),
      ),
    );
    const status = allStatus.filter((_, i) => statusCounts[i] >= MENU_MIN_PRODUCTS);

    const defs = [...OCCASIONS, ...DESIGN_LINES];
    const res = await payload.find({
      collection: 'product-collections' as any,
      locale,
      fallbackLocale: 'vi',
      depth: 0,
      limit: 50,
      pagination: false,
      overrideAccess: false,
      where: { and: [{ slug: { in: defs.map((c) => c.slug) } }, { _status: { equals: 'published' } }] },
      select: { slug: true, title: true, products: true },
    } as any);
    const docs = res.docs as Doc[];
    // Chỉ đếm sản phẩm đã xuất bản.
    const ids = [...new Set(docs.flatMap((d) => (Array.isArray(d.products) ? d.products : []).map(idOf).filter((x: string | null): x is string => !!x)))];
    const live = new Set<string>();
    if (ids.length) {
      const pr = await payload.find({
        collection: 'products' as any,
        depth: 0,
        limit: ids.length,
        pagination: false,
        overrideAccess: false,
        where: { and: [{ id: { in: ids.map(Number) } }, { _status: { equals: 'published' } }] },
        select: { id: true },
      } as any);
      for (const p of pr.docs as Doc[]) live.add(String(p.id));
    }
    const bySlug = new Map(docs.map((d) => [String(d.slug), d]));
    const pick = (list: typeof defs) =>
      list
        .filter((c) => {
          const d = bySlug.get(c.slug);
          const n = d && Array.isArray(d.products) ? d.products.map(idOf).filter((x: string | null) => x && live.has(x)).length : 0;
          return n >= MENU_MIN_PRODUCTS;
        })
        .map((c) => ({ label: str(bySlug.get(c.slug)?.title) || label(c), href: `/bo-suu-tap/${c.slug}` }));
    const lines = pick(DESIGN_LINES);
    return { styles, status, occasions: pick(OCCASIONS), lines: lines.length >= DESIGN_LINES_MIN ? lines : [] };
  } catch (err) {
    warn('collection menu', err);
    return { styles, status: allStatus, occasions: [], lines: [] };
  }
});

const idOf = (v: unknown): string | null => (v == null ? null : typeof v === 'object' ? (obj(v)?.id != null ? String(obj(v)!.id) : null) : String(v));

/** Slug của danh mục + toàn bộ danh mục cha. */
function categorySlugs(ids: string[], cats: Map<string, CategoryNode> | null): string[] {
  const out = new Set<string>();
  for (const id of ids) {
    let cur = cats?.get(id);
    let guard = 0;
    while (cur && guard++ < 6) {
      out.add(cur.slug);
      cur = cur.parentId ? cats?.get(cur.parentId) : undefined;
    }
  }
  return [...out];
}

export async function getCategoryBySlug(slugs: string[], locale: Locale = 'vi') {
  const cats = await getCategories(locale);
  if (!cats) return null;
  for (const sl of slugs) {
    const found = [...cats.values()].find((c) => c.slug === sl);
    if (found) {
      const children = [...cats.values()].filter((c) => c.parentId === found.id).sort((a, b) => a.order - b.order);
      const parent = found.parentId ? cats.get(found.parentId) ?? null : null;
      return { category: found, children, parent };
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Sản phẩm
// ---------------------------------------------------------------------------

/** Danh mục của sản phẩm mẫu khi CMS không chạy (khớp với seed). */
const FALLBACK_CATS: Record<string, string[]> = {
  C815C: ['tu-ke'],
  C440: ['ban', 'ban-tra-ban-cafe'],
  C852: ['ban', 'ban-an'],
  C851: ['ban', 'ban-an'],
  C819: ['tu-ke'],
  C753F: ['ban-tho', 'ban-tho-dung'],
  C806: ['ban', 'ban-lam-viec'],
  C753H: ['ban-tho', 'ban-tho-dung'],
};

const FALLBACK_CARDS: CardProduct[] = PRODUCTS.map((p) => ({ ...p, availability: STATUS_CODE[p.status], cats: FALLBACK_CATS[p.code] ?? [] }));

/** Tất cả sản phẩm đã xuất bản dưới dạng thẻ. `fromCms=false` khi đang dùng dữ liệu mẫu. */
export const getAllProductCards = cache(async (draft = false, locale: Locale = 'vi'): Promise<{ items: CardProduct[]; fromCms: boolean }> => {
  try {
    const payload = await getPayloadClient();
    const [res, cats] = await Promise.all([
      payload.find({
        collection: 'products' as any,
        ...q(draft, locale),
        depth: 1,
        limit: 500,
        sort: 'sortOrder',
        where: published(draft),
        select: { name: true, code: true, slug: true, material: true, availability: true, price: true, salePrice: true, featuredImage: true, gallery: true, variants: true, categories: true, sortOrder: true },
      } as any),
      getCategories(locale),
    ]);
    const items = (res.docs as Doc[])
      .map((d) => {
        const card = mapProductCard(d);
        if (!card) return null;
        const ids = (Array.isArray(d.categories) ? d.categories : []).map(idOf).filter((x: string | null): x is string => !!x);
        card.cats = categorySlugs(ids, cats);
        return card;
      })
      .filter((x): x is CardProduct => !!x);
    if (!items.length) return { items: FALLBACK_CARDS, fromCms: false };
    return { items, fromCms: true };
  } catch (err) {
    warn('find(products)', err);
    return { items: FALLBACK_CARDS, fromCms: false };
  }
});

/** Sản phẩm thuộc một danh mục (gồm danh mục con). */
export async function getProductCardsByCategory(slug: string, draft = false, locale: Locale = 'vi') {
  const { items } = await getAllProductCards(draft, locale);
  return items.filter((p) => p.cats?.includes(slug));
}

export const getProductDoc = cache(async (slug: string, draft = false, locale: Locale = 'vi'): Promise<Doc | null> => {
  try {
    const payload = await getPayloadClient();
    const res = await payload.find({
      collection: 'products' as any,
      ...q(draft, locale),
      depth: 2,
      limit: 1,
      where: published(draft, { slug: { equals: slug } }),
    } as any);
    return (res.docs[0] as Doc) ?? null;
  } catch (err) {
    warn(`find(products/${slug})`, err);
    return null;
  }
});

const imageOf = (m: unknown, fallbackAlt: string): ProductImage | null => {
  const src = mediaUrl(m, 'large');
  if (!src) return null;
  return { src, thumb: mediaUrl(m, 'thumbnail') || src, alt: mediaAlt(m) || fallbackAlt };
};

export type ProductPageData = {
  view: ProductDetailView;
  /** Dài × rộng × cao (cm) có cấu trúc; phần tử undefined = chưa nhập. */
  dimensions?: (number | undefined)[];
  description: any | null;
  specs: { label: string; value: string }[];
  seo: { title?: string; description?: string; image?: string };
  crumb: { label: string; href: string } | null;
  related: CardProduct[];
  videoUrl?: string;
};

/** Dữ liệu trang chi tiết sản phẩm. null → 404. */
export async function getProductPage(slug: string, draft = false, locale: Locale = 'vi'): Promise<ProductPageData | null> {
  const doc = await getProductDoc(slug, draft, locale);

  if (!doc) {
    const { items: all } = await getAllProductCards(draft, locale);
    // CMS không chạy → trang tối giản từ dữ liệu mẫu (nếu slug khớp).
    // Đang có CMS mà không tìm thấy → 404 thật.
    if (all !== FALLBACK_CARDS) return null;
    const card = FALLBACK_CARDS.find((p) => p.href === `/san-pham/${slug}`);
    if (!card) return null;
    const img = card.img ? { src: card.img, thumb: card.img, alt: card.alt || card.name } : null;
    return {
      view: { id: card.id, slug, name: card.name, code: card.code, material: card.material, status: card.status, images: img ? [img] : [], variants: [] },
      description: null,
      specs: card.material ? [{ label: locale === 'en' ? 'Material' : 'Chất liệu', value: card.material }] : [],
      seo: {},
      crumb: null,
      related: all.filter((p) => p.id !== card.id && p.cats?.some((c) => card.cats?.includes(c))).slice(0, 4),
    };
  }

  const name = str(doc.name) || slug;
  const images: ProductImage[] = [];
  const pushImg = (m: unknown) => {
    const im = imageOf(m, name);
    if (im && !images.some((x) => x.src === im.src)) images.push(im);
    return im;
  };
  pushImg(doc.featuredImage);
  arr(doc.gallery).forEach(pushImg);

  const variants = arr(doc.variants)
    .map((v) => {
      const code = str(v.code);
      if (!code) return null;
      const image = imageOf(v.image, name) ?? undefined;
      return {
        code,
        size: str(v.size),
        color: str(v.color),
        material: str(v.material),
        price: num(v.price),
        salePrice: num(v.salePrice),
        image,
        inStock: v.inStock !== false,
        stock: num(v.stock),
      };
    })
    .filter((x): x is NonNullable<typeof x> => !!x);

  const availability = STATUS_LABEL[doc.availability as string] ? (doc.availability as string) : 'in-stock';

  // Breadcrumb: danh mục loại cụ thể nhất (mục con, vd. "Bàn ăn"), không có thì nhóm (vd. "Bàn").
  const cats = await getCategories(locale);
  const catIds = (Array.isArray(doc.categories) ? doc.categories : []).map(idOf).filter((x: string | null): x is string => !!x);
  const nodes = catIds.map((id: string) => cats?.get(id)).filter((c: CategoryNode | undefined): c is CategoryNode => !!c);
  const node = nodes.find((c: CategoryNode) => c.parentId) ?? nodes[0];
  const crumb = node ? { label: node.title, href: categoryPath(node.slug) } : null;

  // Liên quan: admin chọn trong CMS; trống → tự gợi ý (cùng danh mục / bộ sưu tập / chất liệu, giá gần, bỏ hết hàng).
  const related = await getRelatedProducts(doc, locale, draft);

  const seo = obj(doc.seo);
  return {
    view: {
      id: String(doc.id),
      slug,
      name,
      code: str(doc.code) || '',
      material: str(doc.material) || '',
      status: STATUS_LABEL[availability],
      price: num(doc.price),
      salePrice: num(doc.salePrice),
      shortDescription: str(doc.shortDescription),
      images,
      variants,
      stock: num(doc.stock),
    },
    dimensions: [num(doc.lengthCm), num(doc.widthCm), num(doc.heightCm)],
    description: hasRichText(doc.description) ? doc.description : null,
    specs: arr(doc.specs)
      .map((r) => ({ label: str(r.label) || '', value: str(r.value) || '' }))
      .filter((r) => r.label && r.value),
    seo: { title: str(seo?.title), description: str(seo?.description), image: mediaUrl(seo?.image, 'large') || images[0]?.src },
    crumb,
    related,
    videoUrl: str(doc.videoUrl),
  };
}

/** Lexical editorState có ít nhất một node con có chữ / nội dung. */
export function hasRichText(v: unknown): boolean {
  const root = obj(obj(v)?.root);
  const kids = Array.isArray(root?.children) ? root!.children : [];
  return kids.some((k: Doc) => k && (k.type !== 'paragraph' || (Array.isArray(k.children) && k.children.length > 0)));
}

// ---------------------------------------------------------------------------
// Bài viết (Cảm hứng)
// ---------------------------------------------------------------------------

export type PostCard = NonNullable<ReturnType<typeof mapPost>>;

const FALLBACK_POSTS: PostCard[] = [
  { ...JOURNAL.main, cutout: false, date: '' },
  ...JOURNAL.side.map((j) => ({ ...j, desc: '', date: '' })),
];

export const getPostCards = cache(async (draft = false, locale: Locale = 'vi'): Promise<{ items: PostCard[]; fromCms: boolean }> => {
  try {
    const payload = await getPayloadClient();
    const res = await payload.find({
      collection: 'posts' as any,
      ...q(draft, locale),
      depth: 1,
      limit: 100,
      sort: '-publishedAt',
      where: published(draft),
      select: { title: true, slug: true, category: true, excerpt: true, coverImage: true, coverCutout: true, publishedAt: true },
    } as any);
    const items = (res.docs as Doc[]).map(mapPost).filter((x): x is PostCard => !!x);
    return items.length ? { items, fromCms: true } : { items: FALLBACK_POSTS, fromCms: false };
  } catch (err) {
    warn('find(posts)', err);
    return { items: FALLBACK_POSTS, fromCms: false };
  }
});

export const getPostDoc = cache(async (slug: string, draft = false, locale: Locale = 'vi'): Promise<Doc | null> => {
  try {
    const payload = await getPayloadClient();
    const res = await payload.find({
      collection: 'posts' as any,
      ...q(draft, locale),
      depth: 2,
      limit: 1,
      where: published(draft, { slug: { equals: slug } }),
    } as any);
    return (res.docs[0] as Doc) ?? null;
  } catch (err) {
    warn(`find(posts/${slug})`, err);
    return null;
  }
});

export async function getPostPage(slug: string, draft = false, locale: Locale = 'vi') {
  const doc = await getPostDoc(slug, draft, locale);
  if (!doc) return null;
  const card = mapPost(doc);
  if (!card) return null;
  const { items: all } = await getAllProductCards(draft, locale);
  const related = arr(doc.relatedProducts)
    .map((p) => all.find((c) => c.id === String(p.id)) ?? mapProductCard(p))
    .filter((x): x is CardProduct => !!x)
    .slice(0, 4);
  const { items: posts } = await getPostCards(draft, locale);
  const seo = obj(doc.seo);
  return {
    post: { ...card, img: mediaUrl(doc.coverImage, 'large') || card.img },
    content: hasRichText(doc.content) ? doc.content : null,
    related,
    more: posts.filter((p) => p.href !== card.href).slice(0, 3),
    seo: { title: str(seo?.title), description: str(seo?.description), image: mediaUrl(seo?.image, 'large') || mediaUrl(doc.coverImage, 'large') },
    author: str(obj(doc.author)?.name),
  };
}

// ---------------------------------------------------------------------------
// Trang tĩnh (chính sách...)
// ---------------------------------------------------------------------------

export const getPageDoc = cache(async (slugsKey: string, draft = false, locale: Locale = 'vi'): Promise<Doc | null> => {
  const slugs = slugsKey.split('|').filter(Boolean);
  if (!slugs.length) return null;
  try {
    const payload = await getPayloadClient();
    const res = await payload.find({
      collection: 'pages' as any,
      ...q(draft, locale),
      depth: 2,
      limit: slugs.length,
      where: published(draft, { slug: { in: slugs } }),
    } as any);
    const docs = res.docs as Doc[];
    // Ưu tiên theo thứ tự slug truyền vào.
    for (const sl of slugs) {
      const d = docs.find((x) => x.slug === sl);
      if (d) return d;
    }
    return null;
  } catch (err) {
    warn(`find(pages/${slugsKey})`, err);
    return null;
  }
});

/** Các slug có thể có của trang chính sách /chinh-sach/<x>: "x", "chinh-sach-x". */
export const policySlugs = (x: string) => {
  const sl = toSlug(decodeURIComponent(x));
  return [sl, `chinh-sach-${sl}`].join('|');
};

// Đường dẫn chân trang → loại chính sách (khi slug trang trong CMS khác đường dẫn).
const POLICY_TYPE_BY_PATH: Array<[RegExp, string]> = [
  [/mua-hang/, 'purchase'],
  [/giao-hang|lap-dat|van-chuyen/, 'shipping'],
  [/doi-tra/, 'returns'],
  [/bao-hanh/, 'warranty'],
  [/thanh-toan/, 'payment'],
  [/bao-mat|rieng-tu/, 'privacy'],
];

/**
 * Trang chính sách cho /chinh-sach/<x>: khớp slug "x" / "chinh-sach-x",
 * rồi slug bắt đầu bằng "chinh-sach-x" (VD giao-hang → chinh-sach-giao-hang-lap-dat),
 * cuối cùng theo loại chính sách suy ra từ đường dẫn.
 */
export const getPolicyDoc = cache(async (x: string, draft = false, locale: Locale = 'vi'): Promise<Doc | null> => {
  const exact = await getPageDoc(policySlugs(x), draft, locale);
  if (exact) return exact;
  const sl = toSlug(decodeURIComponent(x));
  try {
    const payload = await getPayloadClient();
    const base = { collection: 'pages' as any, ...q(draft, locale), depth: 2, limit: 1 };
    const byPrefix = await payload.find({ ...base, where: published(draft, { slug: { like: `chinh-sach-${sl}` } }) } as any);
    const pre = (byPrefix.docs as Doc[]).find((d) => typeof d.slug === 'string' && d.slug.startsWith(`chinh-sach-${sl}`));
    if (pre) return pre;
    const type = POLICY_TYPE_BY_PATH.find(([re]) => re.test(sl))?.[1];
    if (!type) return null;
    const byType = await payload.find({ ...base, where: published(draft, { and: [{ pageType: { equals: 'policy' } }, { policyType: { equals: type } }] }) } as any);
    return (byType.docs[0] as Doc) ?? null;
  } catch (err) {
    warn(`find(pages/policy ${x})`, err);
    return null;
  }
});
