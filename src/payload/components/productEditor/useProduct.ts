'use client';
import { useAllFormFields } from '@payloadcms/ui';
import { reduceFieldsToValues } from 'payload/shared';
import { useMemo } from 'react';
import { editorProduct, type EditorProduct } from './model';

export function useProduct(): EditorProduct {
  const [fields] = useAllFormFields();
  return useMemo(() => editorProduct(reduceFieldsToValues(fields, true)), [fields]);
}
