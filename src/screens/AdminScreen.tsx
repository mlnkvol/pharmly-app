import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  TextInput,
  ScrollView,
  StyleSheet,
  Alert,
  Modal,
} from 'react-native';
import { Pharmacy } from '../types';
import {
  addPharmacy,
  updatePharmacy,
  deletePharmacy,
} from '../database/pharmacyRepo';
import { fetchAllPharmaciesFromSupabase, PharmacyRow } from '../services/pharmacyApi';
import * as Papa from 'papaparse';
import * as FileSystem from 'expo-file-system/legacy';
import { useTranslation } from 'react-i18next';

type PharmacyWithTranslations = Pharmacy & {
  name_en?: string | null;
  address_en?: string | null;
};

type PharmacyForm = {
  name: string;
  address: string;
  district: string;
  latitude: string;
  longitude: string;
  phone: string;
  is_24h: '0' | '1';
  rating: string;
};

const EMPTY_FORM: PharmacyForm = {
  name: '',
  address: '',
  district: '',
  latitude: '',
  longitude: '',
  phone: '',
  is_24h: '0',
  rating: '4.0',
};

function mapSupabasePharmacyToAdminPharmacy(row: PharmacyRow): PharmacyWithTranslations {
  return {
    id: row.id,
    name: row.name,
    name_en: row.name_en,
    address: row.address || '',
    address_en: row.address_en,
    district: row.district || '',
    latitude: row.lat,
    longitude: row.lng,
    phone: row.phone || '',
    is_24h: row.is_24h ? 1 : 0,
    opening_hours: row.opening_hours || '{}',
    rating: row.rating ?? 0,
    created_at: row.updated_at || new Date().toISOString(),
  };
}

export default function AdminScreen() {
  const { t, i18n } = useTranslation();

  const [pharmacies, setPharmacies] = useState<PharmacyWithTranslations[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [editTarget, setEditTarget] = useState<PharmacyWithTranslations | null>(null);
  const [form, setForm] = useState<PharmacyForm>(EMPTY_FORM);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      const data = await fetchAllPharmaciesFromSupabase();
      setPharmacies(data.map(mapSupabasePharmacyToAdminPharmacy));
    } catch (error) {
      console.error('load pharmacies error:', error);
      Alert.alert(t('common.error'), t('adminScreen.loadError'));
    }
  }

  function toggleLang() {
    i18n.changeLanguage(i18n.language === 'uk' ? 'en' : 'uk');
  }

  function translateDistrictName(value: string) {
    const districtMapUkToEn: Record<string, string> = {
      'Шевченківський': 'Shevchenkivskyi',
      'Печерський': 'Pecherskyi',
      'Подільський': 'Podilskyi',
      'Оболонський': 'Obolonskyi',
      'Голосіївський': 'Holosiivskyi',
      'Дарницький': 'Darnytskyi',
      'Деснянський': 'Desnianskyi',
      "Солом'янський": 'Solomianskyi',
      'Святошинський': 'Sviatoshynskyi',
      'Дніпровський': 'Dniprovskyi',
      'Невідомий район': t('map.unknownDistrict'),
    };

    let normalized = (value || '').trim();

    normalized = normalized
      .replace(/район/gi, '')
      .replace(/р-н/gi, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (!normalized) {
      return t('map.unknownDistrict');
    }

    if (i18n.language === 'en') {
      return districtMapUkToEn[normalized] || normalized;
    }

    return normalized;
  }

  function getDisplayName(pharmacy: PharmacyWithTranslations) {
    if (i18n.language === 'en') {
      return pharmacy.name_en?.trim() || pharmacy.name;
    }
    return pharmacy.name;
  }

  function openAdd() {
    setEditTarget(null);
    setForm(EMPTY_FORM);
    setModalVisible(true);
  }

  function openEdit(pharmacy: PharmacyWithTranslations) {
    setEditTarget(pharmacy);
    setForm({
      name: pharmacy.name,
      address: pharmacy.address,
      district: pharmacy.district,
      latitude: String(pharmacy.latitude),
      longitude: String(pharmacy.longitude),
      phone: pharmacy.phone,
      is_24h: pharmacy.is_24h === 1 ? '1' : '0',
      rating: String(pharmacy.rating),
    });
    setModalVisible(true);
  }

  function updateFormField<K extends keyof PharmacyForm>(key: K, value: PharmacyForm[K]) {
    setForm((prev) => ({
      ...prev,
      [key]: value,
    }));
  }

  function handleSave() {
    if (!form.name.trim() || !form.address.trim()) {
      Alert.alert(t('common.error'), t('adminScreen.requiredFields'));
      return;
    }

    const payload = {
      name: form.name.trim(),
      address: form.address.trim(),
      district: form.district.trim(),
      latitude: parseFloat(form.latitude) || 0,
      longitude: parseFloat(form.longitude) || 0,
      phone: form.phone.trim(),
      is_24h: form.is_24h === '1' ? 1 : 0,
      opening_hours: '{}',
      rating: parseFloat(form.rating) || 0,
    };

    try {
      if (editTarget) {
        updatePharmacy({
          ...payload,
          id: editTarget.id,
          created_at: editTarget.created_at,
        });
      } else {
        addPharmacy(payload);
      }

      setModalVisible(false);
      setEditTarget(null);
      setForm(EMPTY_FORM);
      load();

      Alert.alert(
        t('common.ok'),
        editTarget ? t('adminScreen.pharmacyUpdated') : t('adminScreen.pharmacyAdded')
      );
    } catch (error) {
      console.error('save pharmacy error:', error);
      Alert.alert(t('common.error'), t('adminScreen.saveError'));
    }
  }

  function handleDelete(pharmacy: PharmacyWithTranslations) {
    Alert.alert(
      t('common.delete'),
      t('adminScreen.deleteConfirm', { name: getDisplayName(pharmacy) }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.delete'),
          style: 'destructive',
          onPress: () => {
            try {
              deletePharmacy(pharmacy.id);
              load();
            } catch (error) {
              console.error('delete pharmacy error:', error);
              Alert.alert(t('common.error'), t('adminScreen.deleteError'));
            }
          },
        },
      ]
    );
  }

  async function handleExportCsv() {
    try {
      const rows = pharmacies.map((p) => ({
        name: p.name,
        name_en: p.name_en || '',
        address: p.address,
        district: p.district,
        latitude: p.latitude,
        longitude: p.longitude,
        phone: p.phone,
        is_24h: p.is_24h,
        rating: p.rating,
      }));

      const csv = Papa.unparse(rows, { header: true });
      const path = (FileSystem.documentDirectory ?? '') + 'pharmacies_export.csv';

      await FileSystem.writeAsStringAsync(path, csv, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      Alert.alert(t('adminScreen.csvCreated'), `${t('adminScreen.csvSavedAt')}\n${path}`);
    } catch (error) {
      console.error('csv export error:', error);
      Alert.alert(t('common.error'), t('adminScreen.csvExportError'));
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.header}>{t('adminScreen.title')}</Text>

        <TouchableOpacity style={styles.langBtn} onPress={toggleLang}>
          <Text style={styles.langBtnText}>{i18n.language === 'uk' ? 'EN' : 'UA'}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.topBtns}>
        <TouchableOpacity style={styles.addBtn} onPress={openAdd}>
          <Text style={styles.addBtnText}>{t('adminScreen.addPharmacy')}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.csvBtn} onPress={handleExportCsv}>
          <Text style={styles.csvBtnText}>📥 {t('common.csv')}</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={pharmacies}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <View style={styles.rowInfo}>
              <Text style={styles.rowName}>{getDisplayName(item)}</Text>
              <Text style={styles.rowAddr}>
                {item.district ? translateDistrictName(item.district) : t('map.unknownDistrict')}
              </Text>
            </View>

            <TouchableOpacity style={styles.editBtn} onPress={() => openEdit(item)}>
              <Text>✏️</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.delBtn} onPress={() => handleDelete(item)}>
              <Text>🗑️</Text>
            </TouchableOpacity>
          </View>
        )}
      />

      <Modal visible={modalVisible} animationType="slide">
        <ScrollView style={styles.modal}>
          <Text style={styles.modalTitle}>
            {editTarget ? t('adminScreen.editPharmacy') : t('adminScreen.addPharmacyModal')}
          </Text>

          {(
            [
              ['name', t('adminScreen.name')],
              ['address', t('adminScreen.address')],
              ['district', t('adminScreen.district')],
              ['phone', t('adminScreen.phone')],
              ['latitude', t('adminScreen.latitude')],
              ['longitude', t('adminScreen.longitude')],
              ['rating', t('adminScreen.rating')],
            ] as [keyof PharmacyForm, string][]
          ).map(([key, label]) => (
            <View key={key}>
              <Text style={styles.label}>{label}</Text>
              <TextInput
                style={styles.formInput}
                value={form[key]}
                onChangeText={(value) => updateFormField(key, value as PharmacyForm[typeof key])}
                keyboardType={
                  key === 'latitude' || key === 'longitude' || key === 'rating'
                    ? 'numeric'
                    : 'default'
                }
              />
            </View>
          ))}

          <Text style={styles.label}>{t('adminScreen.open24')}</Text>
          <View style={styles.radioRow}>
            {(['0', '1'] as const).map((value) => (
              <TouchableOpacity
                key={value}
                style={styles.radioOpt}
                onPress={() => updateFormField('is_24h', value)}
              >
                <View style={[styles.radio, form.is_24h === value && styles.radioOn]}>
                  {form.is_24h === value && <View style={styles.radioInner} />}
                </View>
                <Text>{value === '1' ? t('common.yes') : t('common.no')}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
            <Text style={styles.saveBtnText}>💾 {t('common.save')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.cancelBtn}
            onPress={() => {
              setModalVisible(false);
              setEditTarget(null);
              setForm(EMPTY_FORM);
            }}
          >
            <Text style={styles.cancelBtnText}>{t('common.cancel')}</Text>
          </TouchableOpacity>
        </ScrollView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFF',
    padding: 16,
  },
  headerRow: {
    marginTop: 52,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  header: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0D47A1',
  },
  langBtn: {
    backgroundColor: '#E3F2FD',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langBtnText: {
    color: '#1565C0',
    fontWeight: '800',
    fontSize: 13,
  },
  topBtns: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  addBtn: {
    flex: 1,
    backgroundColor: '#1565C0',
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  addBtnText: {
    color: '#fff',
    fontWeight: '700',
  },
  csvBtn: {
    backgroundColor: '#E3F2FD',
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  csvBtnText: {
    color: '#1565C0',
    fontWeight: '700',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    elevation: 1,
  },
  rowInfo: {
    flex: 1,
  },
  rowName: {
    fontWeight: '700',
    color: '#1565C0',
    fontSize: 14,
  },
  rowAddr: {
    color: '#90A4AE',
    fontSize: 12,
  },
  editBtn: {
    padding: 8,
    marginRight: 4,
  },
  delBtn: {
    padding: 8,
  },
  modal: {
    flex: 1,
    backgroundColor: '#F8FAFF',
    padding: 24,
    paddingTop: 60,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0D47A1',
    marginBottom: 20,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#546E7A',
    marginBottom: 4,
    marginTop: 10,
  },
  formInput: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: '#BBDEFB',
    fontSize: 14,
  },
  radioRow: {
    flexDirection: 'row',
    gap: 20,
    marginTop: 6,
  },
  radioOpt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#1565C0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOn: {
    borderColor: '#1565C0',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#1565C0',
  },
  saveBtn: {
    backgroundColor: '#1565C0',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 24,
  },
  saveBtnText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 16,
  },
  cancelBtn: {
    padding: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  cancelBtnText: {
    color: '#90A4AE',
  },
});