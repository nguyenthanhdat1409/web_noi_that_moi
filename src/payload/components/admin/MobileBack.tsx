'use client';
import { Link, useConfig, useStepNav, useTranslation } from '@payloadcms/ui';
import { Icon } from './icons';

export function MobileBack() {
  const { stepNav } = useStepNav();
  const { config } = useConfig();
  const { i18n } = useTranslation();
  const parent = [...stepNav].reverse().find((step) => step.url);
  return (
    <Link className="lf-mobile-back" href={parent?.url || config.routes.admin} aria-label={i18n.language === 'en' ? 'Back' : 'Quay lại'}>
      <Icon name="arrowRight" />
    </Link>
  );
}
