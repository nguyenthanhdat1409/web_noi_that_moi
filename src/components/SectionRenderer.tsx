import type { HomeSection } from '@/data/home';
import FeaturedProducts from './FeaturedProducts';
import { BrandStory, CollectionsStrip, DesignLines, FeaturedCollections, Hero, Journal, NewArrivals, RoomsGrid, ShopBySpace, StyleExplorer } from './HomeSections';

/** Một khối trang (trang chủ / trang tĩnh) đã map sang dữ liệu component. */
export default function SectionRenderer({ section }: { section: HomeSection }) {
  switch (section.type) {
    case 'hero': return <Hero data={section.data} />;
    case 'featuredCollections': return <FeaturedCollections data={section.data} />;
    case 'styles': return <StyleExplorer data={section.data} />;
    case 'spaces': return <ShopBySpace data={section.data} />;
    case 'featuredProducts': return <FeaturedProducts data={section.data} />;
    case 'journal': return <Journal data={section.data} />;
    case 'brandStory': return <BrandStory data={section.data} />;
    case 'newArrivals': return <NewArrivals data={section.data} />;
    case 'rooms': return <RoomsGrid data={section.data} />;
    case 'collectionsStrip': return <CollectionsStrip data={section.data} />;
    case 'designLines': return <DesignLines data={section.data} />;
    default: return null;
  }
}
