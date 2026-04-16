import { FunctionsHttpError } from '@supabase/supabase-js';
import { supabase } from '../../lib/supabase';

async function printFunctionError(prefix: string, error: unknown) {
  if (error instanceof FunctionsHttpError) {
    try {
      const body = await error.context.json();
      console.error(prefix, body);
      return;
    } catch {
      try {
        const text = await error.context.text();
        console.error(prefix, text);
        return;
      } catch {
        console.error(prefix, error);
        return;
      }
    }
  }

  console.error(prefix, error);
}

export async function translatePharmacyIfNeeded(pharmacy: {
  id: number;
  name: string;
  address: string;
  name_en?: string | null;
  address_en?: string | null;
}) {
  if (pharmacy.name_en && pharmacy.address_en) return;

  try {
    console.log('CALLING TRANSLATE FUNCTION...', pharmacy.id);

    const { data, error } = await supabase.functions.invoke('translate-text', {
      body: {
        entityType: 'pharmacy',
        entityId: pharmacy.id,
        targetLang: 'EN',
        fields: {
          name: pharmacy.name,
          address: pharmacy.address,
        },
      },
    });

    if (error) throw error;

    console.log('TRANSLATE SUCCESS:', data);
  } catch (error) {
    await printFunctionError('translatePharmacyIfNeeded error:', error);
  }
}

export async function translateMedicineIfNeeded(medicine: {
  id: number;
  name: string;
  inn?: string | null;
  name_en?: string | null;
  inn_en?: string | null;
}) {
  if (medicine.name_en && (!medicine.inn || medicine.inn_en)) return;

  try {
    console.log('CALLING MEDICINE TRANSLATE FUNCTION...', medicine.id);

    const { data, error } = await supabase.functions.invoke('translate-text', {
      body: {
        entityType: 'medicine',
        entityId: medicine.id,
        targetLang: 'EN',
        fields: {
          name: medicine.name,
          inn: medicine.inn || '',
        },
      },
    });

    if (error) throw error;

    console.log('MEDICINE TRANSLATE SUCCESS:', data);
  } catch (error) {
    await printFunctionError('translateMedicineIfNeeded error:', error);
  }
}