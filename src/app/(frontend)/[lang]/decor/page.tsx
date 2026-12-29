import type { Metadata } from 'next';
import { RoomListing, roomMetadata } from '@/components/CategoryPage';
import { localeOf, type LangProps } from '@/lib/i18n/page';

// ISR 60 giây; draft mode (xem trước) render động.
export const revalidate = 60;

export async function generateMetadata({ params }: LangProps): Promise<Metadata> {
  return roomMetadata('phong-tho', await localeOf(params));
}

export default async function Page({ params }: LangProps) {
  return <RoomListing slug="phong-tho" locale={await localeOf(params)} />;
}
