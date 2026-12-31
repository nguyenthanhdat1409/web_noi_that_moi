/* eslint-disable @typescript-eslint/no-explicit-any */
// Seed dữ liệu mẫu từ nội dung đang hard-code (src/data/*, components).
// Chạy: npm run seed  (idempotent – chạy lại nhiều lần không tạo trùng).
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getPayload, type Payload } from 'payload';
import config from '../../payload.config';
import { PRODUCT_GROUPS } from '../../data/catalog';
import { HOURS, HOURS_TEXT, MEGA, NAV, SITE } from '../../data/site';
import { COLLECTIONS, HERO_PICKS, JOURNAL, PRODUCTS, SPACES, STYLES } from '../../data/home';
import {
  BANK_TRANSFER,
  DEMO_APPOINTMENTS,
  DEMO_COLLECTIONS,
  DEMO_EMAIL_DOMAIN,
  DEMO_LEADS,
  DEMO_ORDERS,
  DEMO_PAGES,
  DEMO_POSTS,
  DEMO_PRODUCTS,
  type DemoProduct,
} from './demo-data';
import { paragraphs, richDoc } from './lexical';

const dirname = path.dirname(fileURLToPath(import.meta.url));
const IMAGES_DIR = path.resolve(dirname, '../../../public/images');

// Mọi lệnh đều bỏ qua access control, không ghi audit log và không gửi email.
const OPTS = { overrideAccess: true, context: { skipAudit: true, skipEmails: true } } as const;

type ID = number | string;
type Stats = Record<string, { created: number; updated: number }>;
const stats: Stats = {};
const track = (key: string, op: 'created' | 'updated') => {
  stats[key] ??= { created: 0, updated: 0 };
  stats[key][op]++;
};

// Tìm theo một trường duy nhất; có thì cập nhật, chưa có thì tạo.
async function upsert(
  payload: Payload,
  collection: string,
  field: string,
  value: string,
  data: Record<string, any>,
  extra: { trash?: boolean; draft?: boolean } = {},
): Promise<any> {
  const found = await payload.find({
    collection: collection as any,
    where: { [field]: { equals: value } },
    limit: 1,
    depth: 0,
    locale: 'vi',
    ...(extra.trash ? { trash: true } : {}),
    ...OPTS,
  });
  const existing = found.docs[0] as any;
  if (existing) {
    const doc = await payload.update({
      collection: collection as any,
      id: existing.id,
      data: extra.trash && existing.deletedAt ? { ...data, deletedAt: null } : data,
      locale: 'vi',
      depth: 0,
      ...(extra.trash ? { trash: true } : {}),
      ...OPTS,
    } as any);
    track(collection, 'updated');
    return doc;
  }
  const doc = await payload.create({ collection: collection as any, data, locale: 'vi', depth: 0, ...OPTS } as any);
  track(collection, 'created');
  return doc;
}

// ---------- 1. Users ----------
async function seedUsers(payload: Payload) {
  const users = [
    { email: 'admin@linhfurniture.local', password: 'admin123', name: 'Admin', roles: ['admin'] },
    { email: 'sale@linhfurniture.local', password: 'sale123', name: 'Nhân viên Sale', roles: ['sale'] },
  ];
  const out: Record<string, ID> = {};
  for (const u of users) {
    const found = await payload.find({ collection: 'users', where: { email: { equals: u.email } }, limit: 1, depth: 0, ...OPTS });
    const existing = found.docs[0] as any;
    let doc: any;
    if (existing) {
      // Không đặt lại mật khẩu nếu user đã tồn tại (giữ mật khẩu người dùng đã đổi).
      doc = await payload.update({ collection: 'users', id: existing.id, data: { name: u.name, roles: u.roles } as any, depth: 0, ...OPTS });
      track('users', 'updated');
    } else {
      doc = await payload.create({ collection: 'users', data: u as any, depth: 0, ...OPTS });
      track('users', 'created');
    }
    out[u.roles[0]] = doc.id;
  }
  return out as { admin: ID; sale: ID };
}

// ---------- 2. Media ----------
function buildAltMap() {
  const alts = new Map<string, string>();
  const add = (img: string | undefined, alt: string | undefined) => {
    if (!img || !alt) return;
    const file = path.basename(img);
    if (!alts.has(file)) alts.set(file, alt);
  };
  PRODUCTS.forEach((p) => add(p.img, p.alt || p.name));
  HERO_PICKS.forEach((p) => add(p.img, p.alt));
  add(COLLECTIONS.main.img, COLLECTIONS.main.alt);
  COLLECTIONS.small.forEach((c) => add(c.img, c.alt));
  STYLES.forEach((s) => add(s.img, s.alt));
  SPACES.forEach((s) => add(s.img, s.alt));
  add(JOURNAL.main.img, JOURNAL.main.alt);
  JOURNAL.side.forEach((j) => add(j.img, j.alt));
  MEGA.forEach((m) => add(m.img, `${m.title} – ${SITE.name}`));
  add('/images/logo.png', SITE.name);
  add('/images/hero.webp', "Không gian nội thất gỗ Đông Dương tại showroom Linh's Furniture Thảo Điền");
  return alts;
}

async function seedMedia(payload: Payload) {
  const alts = buildAltMap();
  const files = fs
    .readdirSync(IMAGES_DIR)
    .filter((f) => /\.(webp|png)$/i.test(f))
    .sort();
  const byFile = new Map<string, ID>();
  for (const file of files) {
    const alt = alts.get(file) || file.replace(/\.[^.]+$/, '');
    const found = await payload.find({ collection: 'media', where: { filename: { equals: file } }, limit: 1, depth: 0, ...OPTS });
    const existing = found.docs[0] as any;
    if (existing) {
      if (existing.alt !== alt) {
        await payload.update({ collection: 'media', id: existing.id, data: { alt }, locale: 'vi', depth: 0, ...OPTS });
      }
      track('media', 'updated');
      byFile.set(file, existing.id);
      continue;
    }
    const doc = await payload.create({
      collection: 'media',
      filePath: path.join(IMAGES_DIR, file),
      data: { alt },
      locale: 'vi',
      depth: 0,
      ...OPTS,
    });
    track('media', 'created');
    byFile.set(file, doc.id);
  }
  return (img?: string): ID | undefined => (img ? byFile.get(path.basename(img)) : undefined);
}

// ---------- 3. Categories (theo loại – src/data/catalog.ts) ----------
async function seedCategories(payload: Payload) {
  const bySlug = new Map<string, ID>();
  for (const [i, group] of PRODUCT_GROUPS.entries()) {
    const parent = await upsert(payload, 'categories', 'slug', group.slug, { title: group.title, slug: group.slug, order: i, showInMegaMenu: true, parent: null });
    bySlug.set(group.slug, parent.id);
    await payload.update({ collection: 'categories', id: parent.id, locale: 'en', data: { title: group.en }, ...OPTS } as any);
    for (const [j, item] of group.items.entries()) {
      const child = await upsert(payload, 'categories', 'slug', item.slug, { title: item.title, slug: item.slug, parent: parent.id, order: j, showInMegaMenu: true });
      bySlug.set(item.slug, child.id);
      await payload.update({ collection: 'categories', id: child.id, locale: 'en', data: { title: item.en }, ...OPTS } as any);
    }
  }
  return { bySlug };
}

// ---------- 4. Products ----------
type Media = (img?: string) => ID | undefined;

// Gỗ sơn màu: 4–6 tuần tuỳ mẫu. Còn lại (gỗ tự nhiên): xác nhận khi nhận đơn.
const LEAD_PREFIX: Record<DemoProduct['availability'], { vi: string; en: string }> = {
  'in-stock': { vi: 'Có sẵn – giao 2–3 ngày; đặt làm thêm: ', en: 'In stock – delivered in 2–3 days; made to order: ' },
  new: { vi: 'Hàng mới về – giao 3–5 ngày; đặt làm: ', en: 'New arrival – delivered in 3–5 days; made to order: ' },
  'made-to-order': { vi: '', en: '' },
};
const leadTimeOf = (p: DemoProduct, locale: 'vi' | 'en') => {
  if (p.leadTime) return p.leadTime;
  const time = /sơn màu/i.test(p.material)
    ? { vi: '4–6 tuần tuỳ theo mẫu', en: '4–6 weeks depending on the design' }
    : /gỗ/i.test(p.material)
      ? { vi: 'xác nhận khi nhận đơn, tuỳ chất liệu gỗ', en: 'confirmed when you order, depending on the wood' }
      : { vi: 'xác nhận khi nhận đơn', en: 'confirmed when you order' };
  const text = LEAD_PREFIX[p.availability][locale] + time[locale];
  return text.charAt(0).toUpperCase() + text.slice(1);
};
const CLOSING: Record<DemoProduct['availability'], string> = {
  'in-stock':
    'Sản phẩm đang có sẵn tại showroom 67 Xuân Thủy, Thảo Điền – mời bạn ghé xem trực tiếp màu gỗ. Miễn phí giao hàng và lắp đặt nội thành TP.HCM.',
  new: 'Hàng mới về showroom tháng này, số lượng có hạn. Có thể đặt làm thêm theo kích thước và màu gỗ yêu cầu.',
  'made-to-order':
    'Sản phẩm nhận đặt làm theo kích thước và màu gỗ yêu cầu, đặt cọc 50% khi ký bản vẽ. Đặt lịch để xem mẫu và chọn gỗ trực tiếp tại showroom.',
};
const SPEC_LABELS_EN = ['Dimensions', 'Material', 'Finish', 'Warranty', 'Lead time'];

const specRows = (p: DemoProduct) => [
  { label: 'Kích thước', value: p.size },
  { label: 'Chất liệu', value: p.material },
  { label: 'Hoàn thiện', value: p.finish },
  ...(p.warranty ? [{ label: 'Bảo hành', value: p.warranty }] : []),
  { label: 'Thời gian đặt làm', value: leadTimeOf(p, 'vi') },
];

async function seedProducts(payload: Payload, media: Media, cats: Awaited<ReturnType<typeof seedCategories>>) {
  const byCode = new Map<string, ID>();
  for (const [i, p] of DEMO_PRODUCTS.entries()) {
    const images = p.images.map((img) => media(img)).filter((v): v is ID => v !== undefined);
    const doc = await upsert(
      payload,
      'products',
      'code',
      p.code,
      {
        code: p.code,
        name: p.name,
        slug: p.slug,
        material: p.material,
        price: p.price,
        salePrice: p.salePrice ?? null,
        availability: p.availability,
        featured: Boolean(p.featured),
        sortOrder: i,
        shortDescription: p.short,
        description: paragraphs([...p.desc, CLOSING[p.availability]]),
        specs: specRows(p),
        featuredImage: images[0] ?? null,
        gallery: images,
        variants: (p.variants ?? []).map((v) => ({
          code: v.code,
          size: v.size ?? null,
          color: v.color ?? null,
          material: v.material ?? null,
          price: v.price,
          salePrice: v.salePrice ?? null,
          inStock: v.inStock ?? p.availability !== 'made-to-order',
        })),
        categories: p.categories.map((c) => cats.bySlug.get(c)).filter((v): v is ID => v !== undefined),
        seo: { title: `${p.name} ${p.code} | Linh's Furniture`, description: p.short, image: images[0] ?? null },
        _status: 'published',
      },
      { trash: true },
    );
    // Bản tiếng Anh: giữ id các dòng specs để không ghi đè bản tiếng Việt.
    const rows: Array<{ id: string; value: string }> = doc.specs ?? [];
    await payload.update({
      collection: 'products',
      id: doc.id,
      locale: 'en',
      data: {
        name: p.nameEn,
        material: p.materialEn,
        slug: p.slug,
        ...(p.shortEn ? { shortDescription: p.shortEn } : {}),
        ...(p.descEn ? { description: paragraphs(p.descEn) } : {}),
        specs: rows.map((r, j) => ({
          id: r.id,
          label: j === rows.length - 1 ? 'Lead time' : (SPEC_LABELS_EN[j] ?? ''),
          value: j === 1 ? p.materialEn : j === rows.length - 1 ? leadTimeOf(p, 'en') : r.value,
        })),
        seo: { title: `${p.nameEn} ${p.code} | Linh's Furniture`, description: p.shortEn ?? null },
        _status: 'published',
      } as any,
      depth: 0,
      ...OPTS,
    });
    byCode.set(p.code, doc.id);
  }
  return { byCode };
}

// Sau khi có bộ sưu tập: gắn bộ sưu tập + 3 sản phẩm liên quan (cùng danh mục con, rồi cùng phòng).
async function linkProducts(payload: Payload, byCode: Map<string, ID>, collections: Map<string, ID>) {
  for (const p of DEMO_PRODUCTS) {
    const child = p.categories[p.categories.length - 1];
    const room = p.categories[0];
    const others = DEMO_PRODUCTS.filter((o) => o.code !== p.code);
    // Danh mục ít sản phẩm: bổ sung bằng món cùng bộ sưu tập, rồi món nổi bật.
    const sameCollection = DEMO_COLLECTIONS.filter((c) => c.products.includes(p.code)).flatMap((c) => c.products);
    const related = [
      ...new Set([
        ...others.filter((o) => o.categories.includes(child)),
        ...others.filter((o) => o.categories[0] === room),
        ...others.filter((o) => sameCollection.includes(o.code)),
        ...others.filter((o) => o.featured),
      ]),
    ]
      .slice(0, 3)
      .map((o) => byCode.get(o.code));
    const cols = DEMO_COLLECTIONS.filter((c) => c.products.includes(p.code)).map((c) => collections.get(c.slug));
    await payload.update({
      collection: 'products',
      id: byCode.get(p.code)!,
      locale: 'vi',
      data: { relatedProducts: related.filter(Boolean), collections: cols.filter(Boolean), _status: 'published' } as any,
      depth: 0,
      ...OPTS,
    });
  }
}

// ---------- 5. Product collections ----------
async function seedCollections(payload: Payload, media: Media, byCode: Map<string, ID>) {
  const bySlug = new Map<string, ID>();
  for (const c of DEMO_COLLECTIONS) {
    const doc = await upsert(
      payload,
      'product-collections',
      'slug',
      c.slug,
      {
        title: c.title,
        slug: c.slug,
        kicker: c.kicker,
        description: paragraphs(c.description),
        coverImage: media(c.cover) ?? null,
        products: c.products.map((code) => byCode.get(code)).filter(Boolean),
        featured: c.featured,
        seo: { title: `${c.title} | Linh's Furniture`, description: c.description[0] },
        _status: 'published',
      },
      { trash: true },
    );
    bySlug.set(c.slug, doc.id);
  }
  return bySlug;
}

// ---------- 6. Posts & pages ----------
async function seedPosts(payload: Payload, media: Media, authorId: ID, byCode: Map<string, ID>) {
  const out: ID[] = [];
  for (const post of DEMO_POSTS) {
    const doc = await upsert(
      payload,
      'posts',
      'slug',
      post.slug,
      {
        title: post.title,
        slug: post.slug,
        category: post.category,
        excerpt: post.excerpt,
        coverImage: media(post.cover) ?? null,
        coverCutout: Boolean(post.cutout),
        content: richDoc(post.content),
        relatedProducts: post.related.map((code) => byCode.get(code)).filter(Boolean),
        author: authorId,
        publishedAt: post.publishedAt,
        seo: { title: `${post.title} | Linh's Furniture`, description: post.excerpt, image: media(post.cover) ?? null },
        _status: 'published',
      },
      { trash: true },
    );
    out.push(doc.id);
  }
  return out;
}

async function seedPages(payload: Payload) {
  for (const page of DEMO_PAGES) {
    await upsert(
      payload,
      'pages',
      'slug',
      page.slug,
      {
        title: page.title,
        slug: page.slug,
        pageType: 'policy',
        policyType: page.policyType,
        layout: [{ blockType: 'richText', content: richDoc(page.content), width: 'narrow' }],
        seo: { title: `${page.title} | Linh's Furniture`, description: page.seoDescription },
        _status: 'published',
      },
      { trash: true },
    );
  }
}

// ---------- 7. Globals ----------
async function updateGlobal(payload: Payload, slug: string, data: Record<string, any>) {
  await payload.updateGlobal({ slug: slug as any, data, locale: 'vi', depth: 0, ...OPTS } as any);
  track(`global:${slug}`, 'updated');
}

async function seedGlobals(
  payload: Payload,
  ctx: {
    media: (img?: string) => ID | undefined;
    products: Awaited<ReturnType<typeof seedProducts>>;
    collections: Map<string, ID>;
    posts: ID[];
  },
) {
  const { media, products, collections, posts } = ctx;

  await updateGlobal(payload, 'site-settings', {
    name: SITE.name,
    company: SITE.company,
    taxId: SITE.taxId,
    promo: SITE.promo,
    phone: SITE.phone,
    phoneDisplay: SITE.phoneDisplay,
    email: SITE.email,
    zalo: SITE.zalo,
    facebook: SITE.facebook,
    instagram: SITE.instagram,
    address: SITE.address,
    addressShort: SITE.addressShort,
    maps: SITE.maps,
    geo: { lat: SITE.geo.lat, lng: SITE.geo.lng },
    openingHours: [1, 2, 3, 4, 5, 6, 0].map((d) => {
      const h = HOURS[d];
      return { dayOfWeek: String(d), open: h?.open ?? null, close: h?.close ?? null, closed: !h };
    }),
    hoursText: HOURS_TEXT,
    bankTransfer: BANK_TRANSFER,
  });

  await updateGlobal(payload, 'email-settings', {
    enabled: true,
    fromName: SITE.name,
    replyTo: SITE.email,
    staffRecipients: [{ email: SITE.email }],
    notifyAdmins: false,
    notifyAssignee: true,
  });

  await updateGlobal(payload, 'navigation', {
    mainNav: NAV.map((n) => ({ label: n.label, href: n.href })),
    megaMenu: MEGA.map((m) => ({
      title: m.title,
      href: m.href,
      image: media(m.img) ?? null,
      items: m.items.map((item) => (typeof item === 'string' ? { label: item } : { label: item.label, href: item.href })),
    })),
  });

  await updateGlobal(payload, 'footer', {
    about: 'Nội thất gỗ phong cách Đông Dương, có sẵn và đặt làm theo yêu cầu. Thảo Điền.',
    columns: [
      {
        title: 'Sản phẩm',
        links: [['Tất cả sản phẩm', '/san-pham'], ...PRODUCT_GROUPS.map((g) => [g.title, `/danh-muc/${g.slug}`])].map(([label, href]) => ({ label, href })),
      },
      {
        title: "Về Linh's & hỗ trợ",
        links: [
          ['Về chúng tôi', '/ve-chung-toi'],
          ['Liên hệ', '/lien-he'],
          ['Chính sách thanh toán', '/chinh-sach/thanh-toan'],
          ['Giao hàng & lắp đặt', '/chinh-sach/giao-hang-lap-dat'],
          ['Đổi trả', '/chinh-sach/doi-tra'],
          ['Bảo hành', '/chinh-sach/bao-hanh'],
        ].map(([label, href]) => ({ label, href })),
      },
    ],
    copyright: `${SITE.company} · MST ${SITE.taxId} · © {year} ${SITE.name}`,
    socialLinks: [
      { platform: 'facebook', url: SITE.facebook, label: "Facebook Linh's Furniture" },
      { platform: 'instagram', url: SITE.instagram, label: 'Instagram linhfurniture67' },
      { platform: 'zalo', url: SITE.zalo, label: 'Zalo' },
    ],
  });

  const tab = (label: string, pick: (p: DemoProduct) => boolean) => ({
    label,
    products: DEMO_PRODUCTS.filter(pick)
      .slice(0, 8)
      .map((p) => products.byCode.get(p.code))
      .filter(Boolean),
  });
  const styleHref = (name: string) =>
    `/phong-cach/${name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/\s+/g, '-')}`;
  const [mainCol, ...smallCols] = DEMO_COLLECTIONS.slice(0, 3).map((c) => collections.get(c.slug));

  const layout = [
    {
      blockType: 'hero',
      kicker: 'Nội thất gỗ · Thảo Điền, Quận 2',
      heading: 'Nội thất gỗ mang *hồn Đông Dương*',
      subheading:
        'Gỗ trầm màu, tay nắm đồng, đường chạm mềm – làm ra để sống cùng bạn nhiều năm. Showroom tại 67 Xuân Thủy, Thảo Điền, Quận 2.',
      backgroundImage: media('hero.webp') ?? null,
      slides: [
        { img: 'cafe727.webp', alt: 'Không gian phòng khách nội thất gỗ Đông Dương' },
        { img: 'bed.webp', alt: 'Phòng ngủ gỗ tự nhiên tại showroom Thảo Điền' },
        { img: 'ban851.webp', alt: "Bộ bàn ăn gỗ tự nhiên Linh's Furniture" },
      ]
        .filter((s) => media(s.img))
        .map((s) => ({ image: media(s.img), alt: s.alt })),
      buttons: [
        { action: 'link', label: 'Khám phá sản phẩm', href: '/san-pham', style: 'primary' },
        { action: 'booking', label: 'Đặt lịch xem showroom', style: 'text' },
      ],
      picksHeading: 'Sản phẩm nổi bật',
      picks: HERO_PICKS.map((h) => products.byCode.get(h.code)).filter(Boolean),
    },
    {
      blockType: 'featuredCollections',
      anchor: 'bo-suu-tap',
      kicker: 'Bộ sưu tập',
      heading: 'Bộ sưu tập nổi bật',
      intro: 'Mỗi bộ sưu tập là một cách sống: chọn một bộ, xem trọn những món đi cùng nhau.',
      mainLinkLabel: 'Khám phá bộ sưu tập',
      main: {
        source: 'collection',
        collection: mainCol,
        title: COLLECTIONS.main.name,
        kicker: COLLECTIONS.main.kicker,
        image: media(COLLECTIONS.main.img) ?? null,
        alt: COLLECTIONS.main.alt,
        href: COLLECTIONS.main.href,
        cutout: false,
      },
      small: COLLECTIONS.small.map((c, i) => ({
        source: 'collection',
        collection: smallCols[i],
        title: c.name,
        kicker: c.kicker,
        image: media(c.img) ?? null,
        alt: c.alt,
        href: c.href,
        cutout: c.cutout,
        imagePosition: c.pos,
      })),
    },
    {
      blockType: 'styles',
      kicker: 'Phong cách nội thất',
      heading: 'Bạn thuộc về *phong cách* nào?',
      intro: 'Chọn một phong cách để xem không gian mẫu và những sản phẩm được dùng trong đó.',
      items: STYLES.map((s) => ({ name: s.name, desc: s.desc, image: media(s.img) ?? null, alt: s.alt, href: styleHref(s.name) })),
    },
    {
      blockType: 'spaces',
      kicker: 'Không gian',
      heading: 'Khám phá không gian',
      viewAll: { label: 'Tất cả sản phẩm', href: '/san-pham', newTab: false },
      items: SPACES.map((s) => ({
        // Không gian trỏ tới trang phòng (phòng không còn là danh mục) → không gắn danh mục.
        category: null,
        name: s.name,
        href: s.href,
        image: media(s.img) ?? null,
        alt: s.alt,
        cutout: s.cutout,
      })),
    },
    {
      blockType: 'featuredProducts',
      heading: 'Sản phẩm nổi bật',
      viewAll: { label: 'Xem tất cả', href: '/san-pham', newTab: false },
      tabs: [
        tab('Nổi bật', (p) => Boolean(p.featured)),
        tab('Mới về', (p) => p.availability === 'new'),
        tab('Có sẵn tại showroom', (p) => p.availability === 'in-stock'),
      ],
    },
    {
      blockType: 'journal',
      kicker: 'Cảm hứng',
      heading: 'Không gian sống',
      viewAll: { label: 'Tất cả bài viết', href: '/cam-hung', newTab: false },
      posts: posts.slice(0, 3),
    },
    {
      blockType: 'brandStory',
      kicker: "Về Linh's Furniture",
      heading: 'Giữ nét đẹp nhà Việt xưa, *vừa vặn* căn hộ hôm nay',
      text: "Ở Thảo Điền, Quận 2, Linh's theo đuổi một thẩm mỹ: gỗ trầm, đường chạm tiết chế, tay nắm đồng ấm. Mỗi món đồ được làm để dùng lâu, và có thể làm lại theo đúng kích thước nhà bạn.",
      image: media('c780.webp') ?? null,
      alt: "Giường gỗ phản nan trưng bày tại showroom Linh's Furniture, 67 Xuân Thủy, Thảo Điền",
      facts: [
        { value: 'Mở cả tuần', label: 'Ghé 67 Xuân Thuỷ' },
        { value: 'Gỗ tự nhiên', label: 'Ghi rõ trên từng sản phẩm' },
        { value: 'Theo yêu cầu', label: 'Đổi kích thước, màu gỗ' },
      ],
      link: { label: 'Câu chuyện của chúng tôi', href: '/ve-chung-toi', newTab: false },
    },
  ];

  await updateGlobal(payload, 'homepage', {
    layout,
    seo: {
      title: "Nội thất gỗ Đông Dương Quận 2 | Showroom Thảo Điền | Linh's Furniture",
      description:
        'Showroom nội thất gỗ tự nhiên tại 67 Xuân Thủy, Thảo Điền, Quận 2 TP.HCM. Giường, tủ, bàn ăn, bàn thờ phong cách Đông Dương – có sẵn và đặt làm theo kích thước.',
      image: media('hero.webp') ?? null,
    },
    _status: 'published',
  });
}

// ---------- 8. Leads & appointment (chỉ khi chưa có lead nào) ----------
async function seedLeads(payload: Payload, saleId: ID, byCode: Map<string, ID>) {
  const { totalDocs } = await payload.count({ collection: 'leads', ...OPTS });
  if (totalDocs > 0) {
    console.log(`  leads: đã có ${totalDocs} lead – bỏ qua dữ liệu mẫu`);
    return;
  }
  const lead1 = await payload.create({
    collection: 'leads',
    data: {
      type: 'showroom-booking',
      name: 'Nguyễn Thị Mai',
      phone: '0901234567',
      email: 'mai.nguyen@example.com',
      message: 'Muốn xem bàn ăn chân xéo và tư vấn kích thước cho căn hộ 2 phòng ngủ.',
      product: byCode.get('C852'),
      preferredTime: '10:00',
      preferredDate: new Date(Date.now() + 3 * 24 * 3600 * 1000).toISOString(),
      source: 'website',
      status: 'booked',
      assignedTo: saleId,
      notes: [{ note: 'Đã gọi xác nhận lịch hẹn, khách quan tâm gỗ căm xe.' }],
    } as any,
    depth: 0,
    ...OPTS,
  });
  track('leads', 'created');
  await payload.create({
    collection: 'leads',
    data: {
      type: 'quote',
      name: 'Trần Văn Hùng',
      phone: '0912345678',
      message: 'Báo giá tủ sơn màu 4 cánh, màu xanh rêu.',
      product: byCode.get('C819'),
      productText: 'Tủ sơn màu C819 (xanh rêu)',
      source: 'zalo',
      status: 'new',
    } as any,
    depth: 0,
    ...OPTS,
  });
  track('leads', 'created');

  const at = new Date(Date.now() + 3 * 24 * 3600 * 1000);
  at.setUTCHours(3, 0, 0, 0); // 10:00 giờ Việt Nam
  await payload.create({
    collection: 'appointments',
    data: {
      lead: lead1.id,
      customerName: 'Nguyễn Thị Mai',
      phone: '0901234567',
      scheduledAt: at.toISOString(),
      product: byCode.get('C852'),
      status: 'confirmed',
      assignedTo: saleId,
      note: 'Khách đến xem bàn ăn C852 tại showroom.',
    } as any,
    depth: 0,
    ...OPTS,
  });
  track('appointments', 'created');
}

// ---------- 9. CRM demo: lead / lịch hẹn / đơn hàng (đánh dấu bằng email @demo.local) ----------
// Ngày giờ theo giờ Việt Nam (UTC+7), tính từ hôm nay.
const VN_OFFSET = 7 * 3600 * 1000;
function vnDate(inDays: number, time = '12:00') {
  const vnNow = new Date(Date.now() + VN_OFFSET);
  const [h, m] = time.split(':').map(Number);
  return new Date(Date.UTC(vnNow.getUTCFullYear(), vnNow.getUTCMonth(), vnNow.getUTCDate() + inDays, h - 7, m)).toISOString();
}

async function seedDemoCrm(payload: Payload, users: { admin: ID; sale: ID }, byCode: Map<string, ID>) {
  const demo = await payload.count({ collection: 'leads', where: { email: { contains: DEMO_EMAIL_DOMAIN } }, ...OPTS });
  if (demo.totalDocs > 0) {
    console.log(`  CRM demo: đã có ${demo.totalDocs} lead ${DEMO_EMAIL_DOMAIN} – bỏ qua`);
    return;
  }
  const all = await payload.count({ collection: 'leads', ...OPTS });
  if (all.totalDocs >= 5) {
    console.log(`  CRM demo: đã có ${all.totalDocs} lead thật – không thêm dữ liệu demo`);
    return;
  }
  const admin = await payload.findByID({ collection: 'users', id: users.admin, depth: 0, ...OPTS });
  const sale = await payload.findByID({ collection: 'users', id: users.sale, depth: 0, ...OPTS });
  const as = (assigned: boolean) => ({ ...OPTS, user: (assigned ? sale : admin) as any, depth: 0 });

  const leadIds = new Map<string, ID>();
  for (const l of DEMO_LEADS) {
    const [first, ...rest] = l.steps;
    let doc: any = await payload.create({
      collection: 'leads',
      data: {
        type: l.type,
        name: l.name,
        phone: l.phone,
        email: l.email,
        message: l.message,
        product: l.product ? byCode.get(l.product) : null,
        productText: l.productText ?? null,
        preferredDate: l.preferredInDays !== undefined ? vnDate(l.preferredInDays) : null,
        preferredTime: l.preferredTime ?? null,
        source: l.source,
        status: first.status,
        assignedTo: l.assigned ? users.sale : null,
        notes: first.note ? [{ note: first.note }] : [],
      } as any,
      ...as(l.assigned),
    });
    track('leads', 'created');
    // Đi qua từng trạng thái để có lịch sử trạng thái + ghi chú chăm sóc.
    for (const step of rest) {
      doc = await payload.update({
        collection: 'leads',
        id: doc.id,
        data: {
          status: step.status,
          notes: [...(doc.notes ?? []), ...(step.note ? [{ note: step.note }] : [])],
        } as any,
        ...as(l.assigned),
      });
    }
    leadIds.set(l.key, doc.id);
  }

  for (const a of DEMO_APPOINTMENTS) {
    await payload.create({
      collection: 'appointments',
      data: {
        lead: a.lead ? leadIds.get(a.lead) : null,
        customerName: a.customerName,
        phone: a.phone,
        scheduledAt: vnDate(a.inDays, a.time),
        product: a.product ? byCode.get(a.product) : null,
        status: a.status,
        assignedTo: a.assigned ? users.sale : null,
        note: a.note,
      } as any,
      ...as(a.assigned),
    });
    track('appointments', 'created');
  }

  for (const o of DEMO_ORDERS) {
    // Tạo bằng tài khoản admin để hook ghi nhận người xác nhận thanh toán; đơn giá để trống → hook lấy giá sản phẩm.
    await payload.create({
      collection: 'orders',
      data: {
        lead: o.lead ? leadIds.get(o.lead) : null,
        customer: o.customer,
        items: o.items.map((it) => ({ product: byCode.get(it.product), variantCode: it.variantCode ?? null, quantity: it.quantity })),
        shippingFee: o.shippingFee ?? 0,
        discount: o.discount ?? 0,
        paymentMethod: o.paymentMethod,
        transferReference: o.transferReference ?? null,
        paymentStatus: o.paymentStatus,
        status: o.status,
        assignedTo: o.assigned ? users.sale : null,
        notes: o.notes,
      } as any,
      ...OPTS,
      user: admin as any,
      depth: 0,
    });
    track('orders', 'created');
  }
}

async function run() {
  const payload = await getPayload({ config });
  console.log('Seeding...');
  const users = await seedUsers(payload);
  console.log('  ✓ users');
  const media = await seedMedia(payload);
  console.log('  ✓ media');
  const cats = await seedCategories(payload);
  console.log('  ✓ categories');
  const products = await seedProducts(payload, media, cats);
  console.log('  ✓ products');
  const collections = await seedCollections(payload, media, products.byCode);
  console.log('  ✓ product-collections');
  await linkProducts(payload, products.byCode, collections);
  console.log('  ✓ products: bộ sưu tập + sản phẩm liên quan');
  const posts = await seedPosts(payload, media, users.admin, products.byCode);
  console.log('  ✓ posts');
  await seedPages(payload);
  console.log('  ✓ pages');
  await seedGlobals(payload, { media, products, collections, posts });
  console.log('  ✓ globals');
  await seedLeads(payload, users.sale, products.byCode);
  await seedDemoCrm(payload, users, products.byCode);
  console.log('  ✓ leads/appointments/orders');

  const counts: string[] = [];
  for (const c of ['products', 'product-collections', 'posts', 'pages', 'media', 'leads', 'appointments', 'orders']) {
    const { totalDocs } = await payload.count({ collection: c as any, ...OPTS });
    counts.push(`${c}=${totalDocs}`);
  }
  console.log(`\nTổng số: ${counts.join(', ')}`);

  console.log('\nKết quả:');
  for (const [k, v] of Object.entries(stats)) console.log(`  ${k.padEnd(24)} created ${v.created}, updated ${v.updated}`);
}

try {
  await run();
  console.log('\nSeed xong.');
  process.exit(0);
} catch (err) {
  console.error('Seed lỗi:', err);
  process.exit(1);
}
