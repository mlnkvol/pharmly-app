import { supabase } from '../../lib/supabase';

export type Medicine = {
  id: number;
  name: string;
  inn: string | null;
  requires_rx: number;
  manufacturer?: string | null;
  form?: string | null;
  dosage?: string | null;
};

export type PharmacyMedicine = {
  id: number;
  pharmacy_id: number;
  medicine_id: number;
  price: number;
  in_stock: number;
  pharmacy_name: string;
  address: string;
  latitude: number;
  longitude: number;
  is_24h: number;
  medicine_name: string;
};

export async function searchMedicines(query: string): Promise<Medicine[]> {
  if (!query.trim()) return [];

  const q = query.trim();

  const { data, error } = await supabase
    .from('medicines')
    .select('id, name, inn, requires_rx, manufacturer, form, dosage')
    .or(`name.ilike.%${q}%,inn.ilike.%${q}%`)
    .order('name', { ascending: true })
    .limit(50);

  if (error) {
    console.error('searchMedicines error:', error);
    return [];
  }

  return (data || []).map((m: any) => ({
    id: m.id,
    name: m.name,
    inn: m.inn,
    requires_rx: m.requires_rx ? 1 : 0,
    manufacturer: m.manufacturer,
    form: m.form,
    dosage: m.dosage,
  }));
}

export async function searchPharmaciesWithMedicine(
  medicineId: number,
  inStockOnly = true,
  district?: string
): Promise<PharmacyMedicine[]> {
  let query = supabase
    .from('pharmacy_medicines')
    .select(`
      id,
      pharmacy_id,
      medicine_id,
      price,
      in_stock,
      pharmacies!inner (
        id,
        name,
        address,
        lat,
        lng,
        is_24h,
        district
      ),
      medicines!inner (
        id,
        name
      )
    `)
    .eq('medicine_id', medicineId)
    .order('price', { ascending: true });

  if (inStockOnly) {
    query = query.eq('in_stock', true);
  }

  if (district && district !== 'all') {
    query = query.eq('pharmacies.district', district);
  }

  const { data, error } = await query;

  if (error) {
    console.error('searchPharmaciesWithMedicine error:', error);
    return [];
  }

  return (data || []).map((row: any) => ({
    id: row.id,
    pharmacy_id: row.pharmacy_id,
    medicine_id: row.medicine_id,
    price: Number(row.price),
    in_stock: row.in_stock ? 1 : 0,
    pharmacy_name: row.pharmacies?.name || 'Аптека',
    address: row.pharmacies?.address || 'Адресу не вказано',
    latitude: row.pharmacies?.lat || 0,
    longitude: row.pharmacies?.lng || 0,
    is_24h: row.pharmacies?.is_24h ? 1 : 0,
    medicine_name: row.medicines?.name || '',
  }));
}

export async function searchPharmaciesByText(query: string): Promise<any[]> {
  if (!query.trim()) return [];

  const q = query.trim();

  const { data, error } = await supabase
    .from('pharmacies')
    .select('id, name, address, district, lat, lng, is_24h')
    .or(`name.ilike.%${q}%,address.ilike.%${q}%,district.ilike.%${q}%`)
    .order('name', { ascending: true })
    .limit(30);

  if (error) {
    console.error('searchPharmaciesByText error:', error);
    return [];
  }

  return (data || []).map((p: any) => ({
    ...p,
    latitude: p.lat,
    longitude: p.lng,
  }));
}