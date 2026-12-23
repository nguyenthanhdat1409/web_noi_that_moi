export type Zone = {
  province: string;
  district: string;
  fee?: number | null;
  freeFrom?: number | null;
};

const innerCity = [...Array.from({ length: 12 }, (_, i) => `Quận ${i + 1}`), 'Bình Thạnh']
  .map((district) => ({ province: 'TP.HCM', district, freeFrom: 1_000_000 }));

const normalize = (s: string) => s.trim().toLowerCase().normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[.\s]+/g, '');

export function provinceKey(value: string) {
  const key = normalize(value);
  return ['hcm', 'tphcm', 'hochiminh', 'hochiminhcity', 'tphochiminh', 'thanhphohochiminh', 'hcmc'].includes(key) ? 'hcm' : key;
}

const districtKey = (value: string) => normalize(value).replace(/^(quan|district|huyen|q(?=\d))/, '').replace(/^0+(?=\d)/, '');

export function shippingZones(config: { useDefaultPolicy?: boolean | null; zones?: Zone[] | null }): Zone[] {
  const custom = (config.zones ?? []).map(({ province, district, fee, freeFrom }) => ({ province, district, fee, freeFrom }));
  return config.useDefaultPolicy === false ? custom : [...custom, ...innerCity];
}

// null means the showroom must quote. A confirmed free delivery is explicitly zero.
export function shippingFee(zones: Zone[], destination: Pick<Zone, 'province' | 'district'>, subtotal: number) {
  const zone = zones.find((z) => provinceKey(z.province) === provinceKey(destination.province)
    && districtKey(z.district) === districtKey(destination.district));
  if (zone?.freeFrom != null && subtotal >= zone.freeFrom) return 0;
  return zone?.fee ?? null;
}
