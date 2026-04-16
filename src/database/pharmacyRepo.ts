import { Pharmacy } from '../types';
import { getDB } from './db';

export function getAllPharmacies(): Pharmacy[] {
  return getDB().getAllSync<Pharmacy>(
    `SELECT * FROM pharmacies ORDER BY name ASC`
  );
}

export function getFilteredPharmacies(is24h?: boolean, district?: string): Pharmacy[] {
  const conditions: string[] = [];
  const params: (string | number)[] = [];

  if (is24h) conditions.push('is_24h = 1');
  if (district && district !== 'all') {
    conditions.push('district = ?');
    params.push(district);
  }

  const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';
  return getDB().getAllSync<Pharmacy>(
    `SELECT * FROM pharmacies ${where} ORDER BY rating DESC`,
    params
  );
}

export function addPharmacy(p: Omit<Pharmacy, 'id' | 'created_at'>): number {
  const result = getDB().runSync(
    `INSERT INTO pharmacies (name, address, district, latitude, longitude, phone, is_24h, opening_hours, rating)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [p.name, p.address, p.district, p.latitude, p.longitude, p.phone, p.is_24h, p.opening_hours, p.rating]
  );
  return result.lastInsertRowId ?? 0;
}

export function updatePharmacy(p: Pharmacy): void {
  getDB().runSync(
    `UPDATE pharmacies SET name=?, address=?, district=?, phone=?, is_24h=?, rating=? WHERE id=?`,
    [p.name, p.address, p.district, p.phone, p.is_24h, p.rating, p.id]
  );
}

export function deletePharmacy(id: number): void {
  getDB().runSync(`DELETE FROM pharmacies WHERE id = ?`, [id]);
}

export function addFavourite(pharmacyId: number): void {
  getDB().runSync(`INSERT OR IGNORE INTO favourites (pharmacy_id) VALUES (?)`, [pharmacyId]);
}

export function removeFavourite(pharmacyId: number): void {
  getDB().runSync(`DELETE FROM favourites WHERE pharmacy_id = ?`, [pharmacyId]);
}

export function getFavourites(): Pharmacy[] {
  return getDB().getAllSync<Pharmacy>(
    `SELECT p.* FROM pharmacies p
     INNER JOIN favourites f ON p.id = f.pharmacy_id
     ORDER BY f.added_at DESC`
  );
}