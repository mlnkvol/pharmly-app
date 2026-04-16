import * as Papa from 'papaparse';
import * as FileSystem from 'expo-file-system/legacy';
import { Asset } from 'expo-asset';
import { CsvRow, Pharmacy } from '../types';
import { addPharmacy } from '../database/pharmacyRepo';

const CSV_PATH = (FileSystem.documentDirectory ?? '') + 'pharmacies_export.csv';

export async function importCsvToDatabase(): Promise<number> {
  try {
    const asset = Asset.fromModule(require('../../assets/pharmacies_import.csv'));
    await asset.downloadAsync();

    const csvUri = asset.localUri ?? asset.uri;
    const csvText = await FileSystem.readAsStringAsync(csvUri);

    const result = Papa.parse<CsvRow>(csvText, {
      header: true,
      skipEmptyLines: true,
    });

    let count = 0;

    for (const row of result.data) {
      addPharmacy({
        name: row.name,
        address: row.address,
        district: row.district,
        latitude: parseFloat(row.latitude),
        longitude: parseFloat(row.longitude),
        phone: row.phone,
        is_24h: parseInt(row.is_24h),
        opening_hours: '{}',
        rating: parseFloat(row.rating),
      });
      count++;
    }

    return count;
  } catch (err) {
    console.error('CSV import error:', err);
    return 0;
  }
}

export async function exportPharmaciesToCsv(pharmacies: Pharmacy[]): Promise<string> {
  const rows = pharmacies.map((p) => ({
    name: p.name,
    address: p.address,
    district: p.district,
    latitude: p.latitude,
    longitude: p.longitude,
    phone: p.phone,
    is_24h: p.is_24h,
    rating: p.rating,
  }));

  const csv = Papa.unparse(rows, { header: true });

  await FileSystem.writeAsStringAsync(CSV_PATH, csv, {
    encoding: FileSystem.EncodingType.UTF8,
  });

  return CSV_PATH;
}

export async function readExportedCsv(): Promise<CsvRow[]> {
  const info = await FileSystem.getInfoAsync(CSV_PATH);

  if (!info.exists) {
    return [];
  }

  const text = await FileSystem.readAsStringAsync(CSV_PATH);
  const result = Papa.parse<CsvRow>(text, {
    header: true,
    skipEmptyLines: true,
  });

  return result.data;
}

export async function deletePharmacyFromCsv(nameToDelete: string): Promise<void> {
  const rows = await readExportedCsv();
  const filtered = rows.filter((row) => row.name !== nameToDelete);
  const csv = Papa.unparse(filtered, { header: true });

  await FileSystem.writeAsStringAsync(CSV_PATH, csv, {
    encoding: FileSystem.EncodingType.UTF8,
  });
}