import * as migration_20261130_021007_initial from './20261130_021007_initial';
import * as migration_20261130_022131_email from './20261130_022131_email';
import * as migration_20261130_065812_s3_storage from './20261130_065812_s3_storage';
import * as migration_20261201_012100_cart_checkout from './20261201_012100_cart_checkout';
import * as migration_20261201_034659_updated_by from './20261201_034659_updated_by';
import * as migration_20261201_054150_catalog_filters from './20261201_054150_catalog_filters';
import * as migration_20261202_162623_order_stock_ledger from './20261202_162623_order_stock_ledger';
import * as migration_20261202_171332_menu_brand_links from './20261202_171332_menu_brand_links';
import * as migration_20261203_034433_footer_moit_logo from './20261203_034433_footer_moit_logo';
import * as migration_20261207_090000_catalog_categories_cr from './20261207_090000_catalog_categories_cr';
import * as migration_20261208_044114_home_rooms_cr from './20261208_044114_home_rooms_cr';
import * as migration_20261208_071541_menu_header_cr from './20261208_071541_menu_header_cr';
import * as migration_20261208_160230_content_fixes from './20261208_160230_content_fixes';
import * as migration_20261209_030352_product_sort_flags from './20261209_030352_product_sort_flags';
import * as migration_20261209_030604_room_images_admin from './20261209_030604_room_images_admin';
import * as migration_20261209_135654_product_best_seller from './20261209_135654_product_best_seller';
import * as migration_20261209_142534_categories_list_columns from './20261209_142534_categories_list_columns';
import * as migration_20261210_063011_sheet_21_39_content from './20261210_063011_sheet_21_39_content';
import * as migration_20261212_095246_order_phone_normalize from './20261212_095246_order_phone_normalize';
import * as migration_20261217_075208_room_images from './20261217_075208_room_images';
import * as migration_20261218_141558_sheet_63_68_contact_footer_policies from './20261218_141558_sheet_63_68_contact_footer_policies';
import * as migration_20261222_100647_shop_release from './20261222_100647_shop_release';
import * as migration_20261222_160839_shop_waves34 from './20261222_160839_shop_waves34';
import * as migration_20261223_032208_shipping_warranty from './20261223_032208_shipping_warranty';
import * as migration_20261226_143000_product_import_jobs from './20261226_143000_product_import_jobs';
import * as migration_20261229_014725_sheet_142_151 from './20261229_014725_sheet_142_151';
import * as migration_20261229_081500_tu_tivi from './20261229_081500_tu_tivi';
import * as migration_20261229_100000_tu_tivi_nhom_tu from './20261229_100000_tu_tivi_nhom_tu';
import * as migration_20261229_110000_style_collections from './20261229_110000_style_collections';
import * as migration_20261229_120000_brand_collections from './20261229_120000_brand_collections';
import * as migration_20261229_130000_home_cta_products from './20261229_130000_home_cta_products';
import * as migration_20261230_090000_rename_ban_goc_tuong_da from './20261230_090000_rename_ban_goc_tuong_da';
import * as migration_20261230_110000_brand_website_label from './20261230_110000_brand_website_label';
import * as migration_20261230_160000_home_hero_three_slides from './20261230_160000_home_hero_three_slides';
import * as migration_20261231_090000_product_lead_time from './20261231_090000_product_lead_time';
import * as migration_20261231_100000_policy_pages from './20261231_100000_policy_pages';

export const migrations = [
  {
    up: migration_20261130_021007_initial.up,
    down: migration_20261130_021007_initial.down,
    name: '20261130_021007_initial',
  },
  {
    up: migration_20261130_022131_email.up,
    down: migration_20261130_022131_email.down,
    name: '20261130_022131_email',
  },
  {
    up: migration_20261130_065812_s3_storage.up,
    down: migration_20261130_065812_s3_storage.down,
    name: '20261130_065812_s3_storage',
  },
  {
    up: migration_20261201_012100_cart_checkout.up,
    down: migration_20261201_012100_cart_checkout.down,
    name: '20261201_012100_cart_checkout',
  },
  {
    up: migration_20261201_034659_updated_by.up,
    down: migration_20261201_034659_updated_by.down,
    name: '20261201_034659_updated_by',
  },
  {
    up: migration_20261201_054150_catalog_filters.up,
    down: migration_20261201_054150_catalog_filters.down,
    name: '20261201_054150_catalog_filters',
  },
  {
    up: migration_20261202_162623_order_stock_ledger.up,
    down: migration_20261202_162623_order_stock_ledger.down,
    name: '20261202_162623_order_stock_ledger',
  },
  {
    up: migration_20261202_171332_menu_brand_links.up,
    down: migration_20261202_171332_menu_brand_links.down,
    name: '20261202_171332_menu_brand_links',
  },
  {
    up: migration_20261203_034433_footer_moit_logo.up,
    down: migration_20261203_034433_footer_moit_logo.down,
    name: '20261203_034433_footer_moit_logo',
  },
  {
    up: migration_20261207_090000_catalog_categories_cr.up,
    down: migration_20261207_090000_catalog_categories_cr.down,
    name: '20261207_090000_catalog_categories_cr',
  },
  {
    up: migration_20261208_044114_home_rooms_cr.up,
    down: migration_20261208_044114_home_rooms_cr.down,
    name: '20261208_044114_home_rooms_cr',
  },
  {
    up: migration_20261208_071541_menu_header_cr.up,
    down: migration_20261208_071541_menu_header_cr.down,
    name: '20261208_071541_menu_header_cr',
  },
  {
    up: migration_20261208_160230_content_fixes.up,
    down: migration_20261208_160230_content_fixes.down,
    name: '20261208_160230_content_fixes',
  },
  {
    up: migration_20261209_030352_product_sort_flags.up,
    down: migration_20261209_030352_product_sort_flags.down,
    name: '20261209_030352_product_sort_flags',
  },
  {
    up: migration_20261209_030604_room_images_admin.up,
    down: migration_20261209_030604_room_images_admin.down,
    name: '20261209_030604_room_images_admin',
  },
  {
    up: migration_20261209_135654_product_best_seller.up,
    down: migration_20261209_135654_product_best_seller.down,
    name: '20261209_135654_product_best_seller',
  },
  {
    up: migration_20261209_142534_categories_list_columns.up,
    down: migration_20261209_142534_categories_list_columns.down,
    name: '20261209_142534_categories_list_columns',
  },
  {
    up: migration_20261210_063011_sheet_21_39_content.up,
    down: migration_20261210_063011_sheet_21_39_content.down,
    name: '20261210_063011_sheet_21_39_content',
  },
  {
    up: migration_20261212_095246_order_phone_normalize.up,
    down: migration_20261212_095246_order_phone_normalize.down,
    name: '20261212_095246_order_phone_normalize',
  },
  {
    up: migration_20261217_075208_room_images.up,
    down: migration_20261217_075208_room_images.down,
    name: '20261217_075208_room_images',
  },
  {
    up: migration_20261218_141558_sheet_63_68_contact_footer_policies.up,
    down: migration_20261218_141558_sheet_63_68_contact_footer_policies.down,
    name: '20261218_141558_sheet_63_68_contact_footer_policies',
  },
  {
    up: migration_20261222_100647_shop_release.up,
    down: migration_20261222_100647_shop_release.down,
    name: '20261222_100647_shop_release',
  },
  {
    up: migration_20261222_160839_shop_waves34.up,
    down: migration_20261222_160839_shop_waves34.down,
    name: '20261222_160839_shop_waves34',
  },
  {
    up: migration_20261223_032208_shipping_warranty.up,
    down: migration_20261223_032208_shipping_warranty.down,
    name: '20261223_032208_shipping_warranty',
  },
  {
    up: migration_20261226_143000_product_import_jobs.up,
    down: migration_20261226_143000_product_import_jobs.down,
    name: '20261226_143000_product_import_jobs',
  },
  {
    up: migration_20261229_014725_sheet_142_151.up,
    down: migration_20261229_014725_sheet_142_151.down,
    name: '20261229_014725_sheet_142_151',
  },
  {
    up: migration_20261229_081500_tu_tivi.up,
    down: migration_20261229_081500_tu_tivi.down,
    name: '20261229_081500_tu_tivi',
  },
  {
    up: migration_20261229_100000_tu_tivi_nhom_tu.up,
    down: migration_20261229_100000_tu_tivi_nhom_tu.down,
    name: '20261229_100000_tu_tivi_nhom_tu',
  },
  {
    up: migration_20261229_110000_style_collections.up,
    down: migration_20261229_110000_style_collections.down,
    name: '20261229_110000_style_collections',
  },
  {
    up: migration_20261229_120000_brand_collections.up,
    down: migration_20261229_120000_brand_collections.down,
    name: '20261229_120000_brand_collections',
  },
  {
    up: migration_20261229_130000_home_cta_products.up,
    down: migration_20261229_130000_home_cta_products.down,
    name: '20261229_130000_home_cta_products',
  },
  {
    up: migration_20261230_090000_rename_ban_goc_tuong_da.up,
    down: migration_20261230_090000_rename_ban_goc_tuong_da.down,
    name: '20261230_090000_rename_ban_goc_tuong_da',
  },
  {
    up: migration_20261230_110000_brand_website_label.up,
    down: migration_20261230_110000_brand_website_label.down,
    name: '20261230_110000_brand_website_label',
  },
  {
    up: migration_20261230_160000_home_hero_three_slides.up,
    down: migration_20261230_160000_home_hero_three_slides.down,
    name: '20261230_160000_home_hero_three_slides',
  },
  {
    up: migration_20261231_090000_product_lead_time.up,
    down: migration_20261231_090000_product_lead_time.down,
    name: '20261231_090000_product_lead_time',
  },
  {
    up: migration_20261231_100000_policy_pages.up,
    down: migration_20261231_100000_policy_pages.down,
    name: '20261231_100000_policy_pages',
  },
];
