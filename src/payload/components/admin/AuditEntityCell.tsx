'use client';
import { useConfig, useTranslation } from '@payloadcms/ui';
import { getTranslation } from '@payloadcms/translations';
import type { DefaultCellComponentProps, TextFieldClient } from 'payload';

export function AuditEntityCell({ cellData }: DefaultCellComponentProps<TextFieldClient>) {
  const { config } = useConfig();
  const { i18n } = useTranslation();
  const collection = config.collections.find(({ slug }) => slug === cellData);
  return <span>{collection ? getTranslation(collection.labels.singular, i18n) : cellData}</span>;
}
