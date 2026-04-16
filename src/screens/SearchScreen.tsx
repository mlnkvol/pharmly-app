import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Switch,
} from 'react-native';
import {
  searchMedicines,
  searchPharmaciesWithMedicine,
  type Medicine,
  type PharmacyMedicine,
} from '../services/searchService';
import { useTranslation } from 'react-i18next';
import { translateMedicineIfNeeded } from '../services/translationService';

type MedicineWithTranslations = Medicine & {
  name_en?: string | null;
  inn_en?: string | null;
};

type PharmacyMedicineWithTranslations = PharmacyMedicine & {
  pharmacy_name_en?: string | null;
  address_en?: string | null;
  medicine_name_en?: string | null;
};

export default function SearchScreen({ navigation }: any) {
  const { t, i18n } = useTranslation();

  const [query, setQuery] = useState('');
  const [medicines, setMedicines] = useState<MedicineWithTranslations[]>([]);
  const [results, setResults] = useState<PharmacyMedicineWithTranslations[]>([]);
  const [selected, setSelected] = useState<MedicineWithTranslations | null>(null);
  const [loading, setLoading] = useState(false);
  const [inStockOnly, setInStockOnly] = useState(true);
  const [rxOnly, setRxOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'price' | 'rating'>('price');

  const sortOptions = useMemo(
    () => [
      { key: 'price' as const, label: t('searchScreen.sortByPrice') },
      { key: 'rating' as const, label: t('searchScreen.sortByRating') },
    ],
    [t]
  );

  function getMedicineName(item: MedicineWithTranslations) {
    if (i18n.language === 'en') {
      return item.name_en?.trim() || item.name;
    }
    return item.name;
  }

  function getMedicineInn(item: MedicineWithTranslations) {
    if (i18n.language === 'en') {
      return item.inn_en?.trim() || item.inn || '';
    }
    return item.inn || '';
  }

  function getPharmacyName(item: PharmacyMedicineWithTranslations) {
    if (i18n.language === 'en') {
      return item.pharmacy_name_en?.trim() || item.pharmacy_name;
    }
    return item.pharmacy_name;
  }

  function getPharmacyAddress(item: PharmacyMedicineWithTranslations) {
    if (i18n.language === 'en') {
      return item.address_en?.trim() || item.address;
    }
    return item.address;
  }

  async function handleSearch(text: string) {
    setQuery(text);
    setSelected(null);
    setResults([]);

    if (text.trim().length < 2) {
      setMedicines([]);
      return;
    }

    setLoading(true);

    try {
      const found = (await searchMedicines(text)) as MedicineWithTranslations[];
      if (i18n.language === 'en') {
        found.slice(0, 20).forEach((medicine) => {
          translateMedicineIfNeeded({
            id: medicine.id,
            name: medicine.name,
            inn: medicine.inn,
            name_en: medicine.name_en,
            inn_en: medicine.inn_en,
          });
        });
      }
      setMedicines(rxOnly ? found.filter((m) => m.requires_rx === 1) : found);
    } catch (error) {
      console.error('handleSearch error:', error);
      setMedicines([]);
    } finally {
      setLoading(false);
    }
  }

  async function handleSelectMedicine(med: MedicineWithTranslations) {
    setSelected(med);
    setMedicines([]);
    setLoading(true);

    try {
      const pharmacies = (await searchPharmaciesWithMedicine(
        med.id,
        inStockOnly
      )) as PharmacyMedicineWithTranslations[];

      let sorted = [...pharmacies];

      if (sortBy === 'price') {
        sorted.sort((a, b) => a.price - b.price);
      } else {
        sorted.sort((a, b) => {
          const aRating = Number((a as any).rating ?? 0);
          const bRating = Number((b as any).rating ?? 0);
          return bRating - aRating;
        });
      }

      setResults(sorted);
    } catch (error) {
      console.error('handleSelectMedicine error:', error);
      setResults([]);
    } finally {
      setLoading(false);
    }
  }

  async function handleToggleRxOnly(value: boolean) {
    setRxOnly(value);

    if (query.trim().length >= 2) {
      setLoading(true);
      try {
        const found = (await searchMedicines(query)) as MedicineWithTranslations[];
        setMedicines(value ? found.filter((m) => m.requires_rx === 1) : found);
      } catch (error) {
        console.error('handleToggleRxOnly error:', error);
        setMedicines([]);
      } finally {
        setLoading(false);
      }
    }
  }

  async function handleChangeSort(nextSort: 'price' | 'rating') {
    setSortBy(nextSort);

    if (selected) {
      setLoading(true);
      try {
        const pharmacies = (await searchPharmaciesWithMedicine(
          selected.id,
          inStockOnly
        )) as PharmacyMedicineWithTranslations[];

        let sorted = [...pharmacies];

        if (nextSort === 'price') {
          sorted.sort((a, b) => a.price - b.price);
        } else {
          sorted.sort((a, b) => {
            const aRating = Number((a as any).rating ?? 0);
            const bRating = Number((b as any).rating ?? 0);
            return bRating - aRating;
          });
        }

        setResults(sorted);
      } catch (error) {
        console.error('handleChangeSort error:', error);
        setResults([]);
      } finally {
        setLoading(false);
      }
    }
  }

  async function handleToggleInStockOnly(value: boolean) {
    setInStockOnly(value);

    if (selected) {
      setLoading(true);
      try {
        const pharmacies = (await searchPharmaciesWithMedicine(
          selected.id,
          value
        )) as PharmacyMedicineWithTranslations[];

        let sorted = [...pharmacies];

        if (sortBy === 'price') {
          sorted.sort((a, b) => a.price - b.price);
        } else {
          sorted.sort((a, b) => {
            const aRating = Number((a as any).rating ?? 0);
            const bRating = Number((b as any).rating ?? 0);
            return bRating - aRating;
          });
        }

        setResults(sorted);
      } catch (error) {
        console.error('handleToggleInStockOnly error:', error);
        setResults([]);
      } finally {
        setLoading(false);
      }
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.header}>{t('searchScreen.title')}</Text>

      <TextInput
        style={styles.input}
        placeholder={t('searchScreen.placeholder')}
        value={query}
        onChangeText={handleSearch}
        placeholderTextColor="#90A4AE"
      />

      <View style={styles.filters}>
        <View style={styles.filterRow}>
          <Text style={styles.filterLabel}>{t('searchScreen.inStockOnly')}</Text>
          <Switch
            value={inStockOnly}
            onValueChange={handleToggleInStockOnly}
            trackColor={{ false: '#ccc', true: '#42A5F5' }}
            thumbColor={inStockOnly ? '#1565C0' : '#f4f3f4'}
          />
        </View>

        <View style={styles.filterRow}>
          <Text style={styles.filterLabel}>{t('searchScreen.rxOnly')}</Text>
          <Switch
            value={rxOnly}
            onValueChange={handleToggleRxOnly}
            trackColor={{ false: '#ccc', true: '#42A5F5' }}
            thumbColor={rxOnly ? '#1565C0' : '#f4f3f4'}
          />
        </View>

        <View style={styles.radioRow}>
          {sortOptions.map((opt) => (
            <TouchableOpacity
              key={opt.key}
              style={styles.radioOption}
              onPress={() => handleChangeSort(opt.key)}
            >
              <View style={[styles.radio, sortBy === opt.key && styles.radioActive]}>
                {sortBy === opt.key && <View style={styles.radioInner} />}
              </View>
              <Text style={styles.radioLabel}>{opt.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {loading && <ActivityIndicator color="#1565C0" style={{ marginTop: 16 }} />}

      {medicines.length > 0 && (
        <FlatList
          data={medicines}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.medicineItem}
              onPress={() => handleSelectMedicine(item)}
            >
              <Text style={styles.medicineName}>{getMedicineName(item)}</Text>
              <Text style={styles.medicineInn}>
                {t('searchScreen.innLabel')}: {getMedicineInn(item) || '—'}
              </Text>
              {item.requires_rx === 1 && <Text style={styles.rxBadge}>Rx</Text>}
            </TouchableOpacity>
          )}
        />
      )}

      {selected && (
        <Text style={styles.sectionTitle}>
          {t('searchScreen.pharmaciesWithMedicine', { name: getMedicineName(selected) })}
        </Text>
      )}

      {!loading && selected && results.length === 0 && (
        <Text style={styles.emptyText}>{t('searchScreen.emptyResults')}</Text>
      )}

      {results.length > 0 && (
        <FlatList
          data={results}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <View style={styles.resultCard}>
              <Text style={styles.rName}>{getPharmacyName(item)}</Text>
              <Text style={styles.rAddr}>{getPharmacyAddress(item)}</Text>
              <Text style={styles.rPrice}>
                💊 {item.price} {t('searchScreen.currency')}
              </Text>
              <Text style={item.in_stock ? styles.inStock : styles.outStock}>
                {item.in_stock
                  ? t('searchScreen.inStockStatus')
                  : t('searchScreen.outOfStockStatus')}
              </Text>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFF',
    padding: 16,
  },
  header: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0D47A1',
    marginTop: 48,
    marginBottom: 16,
  },
  input: {
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    elevation: 2,
    marginBottom: 12,
  },
  filters: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  filterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  filterLabel: {
    fontSize: 14,
    color: '#546E7A',
  },
  radioRow: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 4,
  },
  radioOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: '#1565C0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: {
    borderColor: '#1565C0',
  },
  radioInner: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: '#1565C0',
  },
  radioLabel: {
    fontSize: 13,
    color: '#546E7A',
  },
  medicineItem: {
    backgroundColor: '#fff',
    padding: 14,
    borderRadius: 10,
    marginBottom: 6,
    elevation: 1,
  },
  medicineName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1565C0',
  },
  medicineInn: {
    fontSize: 12,
    color: '#90A4AE',
    marginTop: 2,
  },
  rxBadge: {
    backgroundColor: '#FFE0E0',
    color: '#C62828',
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0D47A1',
    marginVertical: 10,
  },
  emptyText: {
    fontSize: 14,
    color: '#90A4AE',
    marginTop: 8,
  },
  resultCard: {
    backgroundColor: '#fff',
    padding: 14,
    borderRadius: 10,
    marginBottom: 8,
    elevation: 2,
  },
  rName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1565C0',
  },
  rAddr: {
    fontSize: 12,
    color: '#546E7A',
    marginTop: 2,
  },
  rPrice: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0D47A1',
    marginTop: 6,
  },
  inStock: {
    fontSize: 12,
    color: '#2E7D32',
    fontWeight: '600',
  },
  outStock: {
    fontSize: 12,
    color: '#C62828',
    fontWeight: '600',
  },
});