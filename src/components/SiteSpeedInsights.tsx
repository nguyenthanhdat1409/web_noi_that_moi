'use client';

import { SpeedInsights } from '@vercel/speed-insights/next';
import { stripQuery } from '@/lib/speedInsights';

/** Số liệu tốc độ thật của khách (Vercel → Speed Insights). Chỉ gắn ở website, không gắn ở /admin để đỡ tốn hạn mức. */
export default function SiteSpeedInsights() {
  return <SpeedInsights beforeSend={stripQuery} />;
}
