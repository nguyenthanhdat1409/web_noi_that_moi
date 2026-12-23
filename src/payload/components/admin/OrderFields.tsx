'use client';

import { ArrayField, FieldLabel, useDocumentInfo, useField, useFormFields } from '@payloadcms/ui';
import type { ArrayFieldClientComponent, NumberFieldClientComponent } from 'payload';
import { liveAmount, lockedOrder } from '../../../lib/orders/totals';

export const OrderItems: ArrayFieldClientComponent = (props) => {
  const { data } = useDocumentInfo();
  const locked = useFormFields(([fields]) => lockedOrder(fields.status?.value));
  // Reopening an order must be saved before its lines are editable again.
  return <ArrayField {...props} readOnly={props.readOnly || locked || lockedOrder(data?.status)} />;
};

const format = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 });

export const OrderTotal: NumberFieldClientComponent = (props) => {
  const { path } = useField({ potentiallyStalePath: props.path });
  const value = useFormFields(([fields]) => liveAmount(fields, path));
  return (
    <div className="field-type number read-only" style={{ flex: '1 1 auto' }}>
      <FieldLabel label={props.field.label} path={path} />
      <div className="field-type__wrap">
        <input id={`field-${path.replaceAll('.', '__')}`} type="text" readOnly value={`${format.format(value)} ₫`}
          style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }} />
      </div>
    </div>
  );
};
