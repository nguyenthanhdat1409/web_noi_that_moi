import React from 'react';
import { Icon } from '../admin/icons';
import { STOCK_LABEL, stockOf, type Product } from './data';

export function StatusBadges({ product, compact }: { product: Product; compact?: boolean }) {
  const stock = stockOf(product);
  return (
    <span className={`lf-pm-badges${compact ? ' lf-pm-badges--compact' : ''}`}>
      <span className={`lf-pm-tag lf-pm-tag--${stock}`}>{STOCK_LABEL[stock]}</span>
      {product.featured ? (
        <span className="lf-pm-tag lf-pm-tag--featured">
          <Icon name="star" size={11} /> Nổi bật
        </span>
      ) : null}
      {product._status === 'draft' ? <span className="lf-pm-tag lf-pm-tag--draft">Bản nháp</span> : null}
    </span>
  );
}
