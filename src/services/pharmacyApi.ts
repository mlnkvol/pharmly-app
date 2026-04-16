import { supabase } from '../../lib/supabase';

export type PharmacyRow = {
  id: number;
  source_id: string;
  name: string;
  name_en: string | null;
  lat: number;
  lng: number;
  address: string | null;
  address_en: string | null;
  district: string | null;
  phone: string | null;
  opening_hours: string | null;
  is_24h: boolean;
  rating: number | null;
  updated_at: string;
};

export type AvgMedicinePrice = {
  name: string;
  avg_price: number;
};

export type RatingDistribution = {
  rating: number;
  count: number;
};

export type DistrictDistribution = {
  district: string;
  count: number;
};

type MedicineJoinRow = {
  price: number | string;
  medicines:
    | {
        name: string;
        name_en?: string | null;
      }
    | {
        name: string;
        name_en?: string | null;
      }[]
    | null;
};

type PharmacyRatingRow = {
  rating: number | string | null;
};

type PharmacyDistrictRow = {
  district: string | null;
};

export async function getCachedPharmacies(): Promise<PharmacyRow[]> {
  return [];
}

export async function fetchAllPharmaciesFromSupabase(): Promise<PharmacyRow[]> {
  const allRows: PharmacyRow[] = [];
  let from = 0;
  const pageSize = 1000;

  while (true) {
    const { data, error } = await supabase
      .from('pharmacies')
      .select(
        `
        id,
        source_id,
        name,
        name_en,
        lat,
        lng,
        address,
        address_en,
        district,
        phone,
        opening_hours,
        is_24h,
        rating,
        updated_at
        `
      )
      .order('name', { ascending: true })
      .range(from, from + pageSize - 1);

    if (error) {
      console.error('fetchAllPharmaciesFromSupabase error:', error);
      throw error;
    }

    if (!data || data.length === 0) {
      break;
    }

    allRows.push(...(data as PharmacyRow[]));

    if (data.length < pageSize) {
      break;
    }

    from += pageSize;
  }

  return allRows;
}

export async function getAverageMedicinePrices(): Promise<AvgMedicinePrice[]> {
  const { data, error } = await supabase.from('pharmacy_medicines').select(`
      price,
      medicines!inner (
        name,
        name_en
      )
    `);

  if (error) {
    console.error('getAverageMedicinePrices error:', error);
    return [];
  }

  const grouped = new Map<string, { sum: number; count: number }>();

  for (const row of (data || []) as MedicineJoinRow[]) {
    let medicineName = '';

    if (Array.isArray(row.medicines)) {
      medicineName = row.medicines[0]?.name || '';
    } else {
      medicineName = row.medicines?.name || '';
    }

    const price = Number(row.price);

    if (!medicineName || Number.isNaN(price)) {
      continue;
    }

    const current = grouped.get(medicineName) || { sum: 0, count: 0 };
    current.sum += price;
    current.count += 1;
    grouped.set(medicineName, current);
  }

  return Array.from(grouped.entries())
    .map(([name, stats]) => ({
      name,
      avg_price: Math.round(stats.sum / stats.count),
    }))
    .sort((a, b) => b.avg_price - a.avg_price)
    .slice(0, 10);
}

export async function getRatingDistribution(): Promise<RatingDistribution[]> {
  const { data, error } = await supabase.from('pharmacies').select('rating');

  if (error) {
    console.error('getRatingDistribution error:', error);
    return [];
  }

  const grouped = new Map<number, number>();

  for (const row of (data || []) as PharmacyRatingRow[]) {
    const rawRating = Number(row.rating);

    if (Number.isNaN(rawRating) || rawRating <= 0) {
      continue;
    }

    const rounded = Math.round(rawRating);
    grouped.set(rounded, (grouped.get(rounded) || 0) + 1);
  }

  return Array.from(grouped.entries())
    .map(([rating, count]) => ({ rating, count }))
    .sort((a, b) => a.rating - b.rating);
}

export async function getDistrictDistribution(): Promise<DistrictDistribution[]> {
  const { data, error } = await supabase.from('pharmacies').select('district');

  if (error) {
    console.error('getDistrictDistribution error:', error);
    return [];
  }

  const grouped = new Map<string, number>();

  for (const row of (data || []) as PharmacyDistrictRow[]) {
    let district = (row.district || 'Невідомий район').trim();

    district = district
      .replace(/район/gi, '')
      .replace(/р-н/gi, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (!district) {
      district = 'Невідомий';
    }

    grouped.set(district, (grouped.get(district) || 0) + 1);
  }

  return Array.from(grouped.entries())
    .map(([district, count]) => ({ district, count }))
    .sort((a, b) => b.count - a.count);
}