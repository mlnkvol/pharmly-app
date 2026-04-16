import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { RootStackParamList } from '../navigation/AppNavigator';

type Props = NativeStackScreenProps<RootStackParamList, 'PharmacyDetail'>;

type PharmacyWithTranslations = {
  id: string | number;
  name: string;
  name_en?: string | null;
  address: string;
  address_en?: string | null;
  district: string;
  phone?: string | null;
  rating?: number | null;
  latitude: number;
  longitude: number;
};

export default function PharmacyDetail({ route, navigation }: Props) {
  const { t, i18n } = useTranslation();
  const pharmacy = route.params.pharmacy as PharmacyWithTranslations;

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

    return `${normalized} район`;
  }

  function getDisplayName() {
    if (i18n.language === 'en') {
      return pharmacy.name_en?.trim() || pharmacy.name;
    }
    return pharmacy.name;
  }

  function getDisplayAddress() {
    if (i18n.language === 'en') {
      return pharmacy.address_en?.trim() || pharmacy.address;
    }
    return pharmacy.address;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.back}>{t('pharmacyDetail.back')}</Text>
        </TouchableOpacity>

        <Text style={styles.heart}>🤍</Text>
      </View>

      <View style={styles.titleCard}>
        <Text style={styles.title}>{getDisplayName()}</Text>
      </View>

      <View style={styles.infoCard}>
        <View style={styles.infoRow}>
          <Text style={styles.icon}>📍</Text>
          <View style={styles.infoTextWrap}>
            <Text style={styles.label}>{t('pharmacyDetail.address')}</Text>
            <Text style={styles.value}>{getDisplayAddress()}</Text>
          </View>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.icon}>🏙</Text>
          <View style={styles.infoTextWrap}>
            <Text style={styles.label}>{t('pharmacyDetail.district')}</Text>
            <Text style={styles.value}>{translateDistrictName(pharmacy.district)}</Text>
          </View>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.icon}>📞</Text>
          <View style={styles.infoTextWrap}>
            <Text style={styles.label}>{t('pharmacyDetail.phone')}</Text>
            <Text style={styles.value}>
              {pharmacy.phone?.trim() || t('pharmacyDetail.notSpecified')}
            </Text>
          </View>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.icon}>⭐</Text>
          <View style={styles.infoTextWrap}>
            <Text style={styles.label}>{t('pharmacyDetail.rating')}</Text>
            <Text style={styles.value}>
              {Number(pharmacy.rating || 0).toFixed(1)} / 5.0
            </Text>
          </View>
        </View>
      </View>

      <TouchableOpacity
        style={styles.mapBtn}
        onPress={() => navigation.goBack()}
      >
        <Text style={styles.mapBtnText}>{t('pharmacyDetail.showOnMap')}</Text>
      </TouchableOpacity>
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
    marginTop: 48,
    marginBottom: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  back: {
    fontSize: 18,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  heart: {
    fontSize: 28,
  },
  titleCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    marginBottom: 18,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0D47A1',
  },
  infoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    marginBottom: 28,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 18,
  },
  icon: {
    fontSize: 24,
    width: 34,
    marginTop: 2,
  },
  infoTextWrap: {
    flex: 1,
  },
  label: {
    fontSize: 13,
    color: '#90A4AE',
    fontWeight: '700',
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  value: {
    fontSize: 16,
    color: '#111827',
    fontWeight: '600',
  },
  mapBtn: {
    backgroundColor: '#1565C0',
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: 'center',
  },
  mapBtnText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
});