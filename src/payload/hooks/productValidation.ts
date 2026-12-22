import { ValidationError, type CollectionBeforeChangeHook } from 'payload';
import { priceMode, validateProductPrice } from '../../lib/priceMode';

const id = (v: unknown) => (v && typeof v === 'object' && 'id' in v ? v.id : v);
export const validateProduct: CollectionBeforeChangeHook = ({ data, originalDoc, req }) => {
  const product = { ...originalDoc, ...data };
  if (product.deletedAt) return data;
  const mode = priceMode(product);
  const errors: { path: string; message: string }[] = [];
  const publishing = product._status === 'published';
  if (publishing) {
    if (!id(product.featuredImage)) errors.push({ path: 'featuredImage', message: 'Chọn ảnh đại diện trước khi đăng lên web.' });
    if (!product.categories?.length) errors.push({ path: 'categories', message: 'Chọn ít nhất một danh mục trước khi đăng lên web.' });
    if (product.primaryCategory && !product.categories?.some((c: unknown) => String(id(c)) === String(id(product.primaryCategory)))) {
      errors.push({ path: 'primaryCategory', message: 'Danh mục chính phải thuộc các danh mục đã chọn.' });
    }
    data.priceType = mode;
  }
  const message = validateProductPrice(product);
  if (message && (publishing || message.includes('khuyến mãi'))) {
    const index = message.match(/^Biến thể (\d+)/)?.[1];
    const path = index ? `variants.${Number(index) - 1}.salePrice` : message.includes('khuyến mãi') ? 'salePrice' : mode === 'range' ? 'priceTo' : 'price';
    errors.push({ path, message });
  }
  if (errors.length) throw new ValidationError({ collection: 'products', errors, req });
  return data;
};
