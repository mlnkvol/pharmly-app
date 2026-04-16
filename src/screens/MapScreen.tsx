import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  Animated,
  Alert,
} from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE, Region } from 'react-native-maps';
import * as Location from 'expo-location';
import {
  getCachedPharmacies,
  fetchAllPharmaciesFromSupabase,
  PharmacyRow,
} from '../services/pharmacyApi';
import { getDrivingRoute } from '../services/routingService';
import { useTranslation } from 'react-i18next';
import { translatePharmacyIfNeeded } from '../services/translationService';

const KYIV: Region = {
  latitude: 50.4501,
  longitude: 30.5234,
  latitudeDelta: 0.12,
  longitudeDelta: 0.12,
};

const DISTRICTS = [
  'all',
  'Шевченківський',
  'Печерський',
  'Подільський',
  'Оболонський',
  'Голосіївський',
  'Дарницький',
  'Деснянський',
  "Солом'янський",
  'Святошинський',
  'Невідомий район',
] as const;

type DistrictValue = (typeof DISTRICTS)[number];

type MapPharmacy = {
  id: string;
  name: string;
  name_en?: string;
  latitude: number;
  longitude: number;
  address: string;
  address_en?: string;
  district: string;
  phone?: string;
  opening_hours?: string;
  is_24h: number;
  rating: number;
};

function mapRowToMapPharmacy(row: PharmacyRow): MapPharmacy {
  const rowAny = row as PharmacyRow & {
    name_en?: string | null;
    address_en?: string | null;
  };

  return {
    id: String(row.id),
    name: row.name || 'Аптека',
    name_en: rowAny.name_en || '',
    latitude: row.lat,
    longitude: row.lng,
    address: row.address || 'Адресу не вказано',
    address_en: rowAny.address_en || '',
    district: row.district || 'Невідомий район',
    phone: row.phone || '',
    opening_hours: row.opening_hours || '',
    is_24h: row.is_24h ? 1 : 0,
    rating: row.rating ?? 0,
  };
}

export default function MapScreen({ navigation }: any) {
  const { t, i18n } = useTranslation();

  const [allPharmacies, setAllPharmacies] = useState<MapPharmacy[]>([]);
  const [selected, setSelected] = useState<MapPharmacy | null>(null);
  const [userLocation, setUserLocation] = useState<Location.LocationObjectCoords | null>(null);
  const [routeCoords, setRouteCoords] = useState<{ latitude: number; longitude: number }[]>([]);
  const [searchText, setSearchText] = useState('');
  const [show24h, setShow24h] = useState(false);
  const [district, setDistrict] = useState<DistrictValue>('all');
  const [showFilters, setShowFilters] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [hasLoadedAtLeastOnce, setHasLoadedAtLeastOnce] = useState(false);

  const mapRef = useRef<MapView | null>(null);
  const cardAnim = useRef(new Animated.Value(300)).current;

  useEffect(() => {
    requestLocation();
    bootstrapPharmacies();
  }, []);

  useEffect(() => {
    if (i18n.language !== 'en') return;
    if (!allPharmacies.length) return;

    allPharmacies.slice(0, 1701).forEach((pharmacy) => {
      translatePharmacyIfNeeded({
        id: Number(pharmacy.id),
        name: pharmacy.name,
        address: pharmacy.address,
        name_en: pharmacy.name_en,
        address_en: pharmacy.address_en,
      });
    });
  }, [i18n.language, allPharmacies]);

  function normalizeDistrictName(value: string) {
    return (value || '')
      .trim()
      .replace(/район/gi, '')
      .replace(/р-н/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function translateDistrictName(value: string) {
    const normalized = normalizeDistrictName(value);

    if (!normalized) {
      return t('map.unknownDistrict');
    }

    if (normalized === 'all') {
      return t('map.all');
    }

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

    if (i18n.language === 'en') {
      return districtMapUkToEn[normalized] || normalized;
    }

    return normalized;
  }

  function getDisplayName(pharmacy: MapPharmacy) {
    if (i18n.language === 'en') {
      return pharmacy.name_en?.trim() || pharmacy.name;
    }
    return pharmacy.name;
  }

  function getDisplayAddress(pharmacy: MapPharmacy) {
    if (i18n.language === 'en') {
      return pharmacy.address_en?.trim() || pharmacy.address;
    }
    return pharmacy.address;
  }

  async function bootstrapPharmacies() {
    try {
      setErrorText('');

      const cached = await getCachedPharmacies();
      if (cached.length > 0) {
        setAllPharmacies(cached.map(mapRowToMapPharmacy));
        setHasLoadedAtLeastOnce(true);
      }

      const fresh = await fetchAllPharmaciesFromSupabase();
      setAllPharmacies(fresh.map(mapRowToMapPharmacy));
      setHasLoadedAtLeastOnce(true);
    } catch (error) {
      console.error('bootstrapPharmacies error:', error);
      if (!hasLoadedAtLeastOnce) {
        setErrorText(t('map.loadError'));
      }
    }
  }

  async function requestLocation() {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        return;
      }

      const loc = await Location.getCurrentPositionAsync({});
      setUserLocation(loc.coords);
    } catch (error) {
      console.error('Location error:', error);
    }
  }

  const pharmacies = useMemo(() => {
    let data = [...allPharmacies];

    if (show24h) {
      data = data.filter((p) => p.is_24h === 1);
    }

    if (district !== 'all') {
      const normalizedDistrict = normalizeDistrictName(district).toLowerCase();

      data = data.filter((p) =>
        normalizeDistrictName(p.district).toLowerCase().includes(normalizedDistrict)
      );
    }

    if (searchText.trim()) {
      const q = searchText.trim().toLowerCase();

      data = data.filter((p) => {
        const nameUk = p.name.toLowerCase();
        const nameEn = (p.name_en || '').toLowerCase();
        const addressUk = p.address.toLowerCase();
        const addressEn = (p.address_en || '').toLowerCase();
        const districtText = normalizeDistrictName(p.district).toLowerCase();

        return (
          nameUk.includes(q) ||
          nameEn.includes(q) ||
          addressUk.includes(q) ||
          addressEn.includes(q) ||
          districtText.includes(q)
        );
      });
    }

    return data;
  }, [allPharmacies, show24h, district, searchText]);

  function selectPharmacy(pharmacy: MapPharmacy) {
    setSelected(pharmacy);
    setRouteCoords([]);

    Animated.spring(cardAnim, {
      toValue: 0,
      useNativeDriver: true,
    }).start();

    mapRef.current?.animateToRegion(
      {
        latitude: pharmacy.latitude - 0.003,
        longitude: pharmacy.longitude,
        latitudeDelta: 0.015,
        longitudeDelta: 0.015,
      },
      800
    );
  }

  async function buildRoute() {
    if (!userLocation || !selected) {
      Alert.alert(t('common.error'), t('map.locationError'));
      return;
    }

    try {
      const fromLat = Number(userLocation.latitude);
      const fromLng = Number(userLocation.longitude);
      const toLat = Number(selected.latitude);
      const toLng = Number(selected.longitude);

      if (
        !Number.isFinite(fromLat) ||
        !Number.isFinite(fromLng) ||
        !Number.isFinite(toLat) ||
        !Number.isFinite(toLng)
      ) {
        Alert.alert(t('common.error'), t('map.invalidRouteCoords'));
        return;
      }

      const route = await getDrivingRoute(fromLat, fromLng, toLat, toLng);

      if (!route || route.length < 2) {
        Alert.alert(t('common.error'), t('map.routeNotFound'));
        return;
      }

      setRouteCoords(route);
    } catch (error) {
      console.error('buildRoute error:', error);
      Alert.alert(t('common.error'), t('map.routeBuildError'));
    }
  }

  function closeCard() {
    Animated.spring(cardAnim, {
      toValue: 300,
      useNativeDriver: true,
    }).start(() => setSelected(null));
  }

  async function refreshPharmacies() {
    try {
      setErrorText('');
      const fresh = await fetchAllPharmaciesFromSupabase();
      setAllPharmacies(fresh.map(mapRowToMapPharmacy));
      setHasLoadedAtLeastOnce(true);
    } catch (error) {
      console.error('refreshPharmacies error:', error);
      setErrorText(t('map.refreshError'));
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.searchBar}>
        <TextInput
          style={styles.input}
          placeholder={t('map.searchPlaceholder')}
          value={searchText}
          onChangeText={setSearchText}
          placeholderTextColor="#90A4AE"
        />

        <TouchableOpacity style={styles.filterBtn} onPress={() => setShowFilters((prev) => !prev)}>
          <Text style={styles.filterBtnText}>⚙️</Text>
        </TouchableOpacity>
      </View>

      {showFilters && (
        <View style={styles.filtersPanel}>
          <TouchableOpacity
            style={[styles.chip, show24h && styles.chipActive]}
            onPress={() => setShow24h((prev) => !prev)}
          >
            <Text style={show24h ? styles.chipTextActive : styles.chipText}>
              {t('map.open24')}
            </Text>
          </TouchableOpacity>

          <FlatList
            horizontal
            data={DISTRICTS as readonly string[]}
            keyExtractor={(item) => item}
            style={styles.districtsList}
            showsHorizontalScrollIndicator={false}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[styles.chip, district === item && styles.chipActive]}
                onPress={() => setDistrict(item as DistrictValue)}
              >
                <Text style={district === item ? styles.chipTextActive : styles.chipText}>
                  {translateDistrictName(item)}
                </Text>
              </TouchableOpacity>
            )}
          />

          <TouchableOpacity style={styles.reloadBtn} onPress={refreshPharmacies}>
            <Text style={styles.reloadBtnText}>{t('map.updateFromDb')}</Text>
          </TouchableOpacity>
        </View>
      )}

      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_GOOGLE}
        initialRegion={KYIV}
        showsUserLocation
        showsMyLocationButton
      >
        {pharmacies.map((pharmacy) => (
          <Marker
            key={pharmacy.id}
            coordinate={{
              latitude: pharmacy.latitude,
              longitude: pharmacy.longitude,
            }}
            title={getDisplayName(pharmacy)}
            description={getDisplayAddress(pharmacy)}
            pinColor={pharmacy.is_24h ? '#1565C0' : '#E53935'}
            onPress={() => selectPharmacy(pharmacy)}
          />
        ))}

        {routeCoords.length > 1 && (
          <Polyline coordinates={routeCoords} strokeColor="#1565C0" strokeWidth={4} />
        )}
      </MapView>

      <View style={styles.counterBox}>
        <Text style={styles.counterText}>
          {t('map.foundPharmacies', { count: pharmacies.length })}
        </Text>
      </View>

      {!!errorText && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{errorText}</Text>
        </View>
      )}

      {selected && (
        <Animated.View style={[styles.card, { transform: [{ translateY: cardAnim }] }]}>
          <TouchableOpacity style={styles.closeBtn} onPress={closeCard}>
            <Text style={styles.closeBtnText}>✕</Text>
          </TouchableOpacity>

          <Text style={styles.cardName}>{getDisplayName(selected)}</Text>
          <Text style={styles.cardAddr}>📍 {getDisplayAddress(selected)}</Text>
          <Text style={styles.cardAddr}>🏙 {translateDistrictName(selected.district)}</Text>

          {selected.is_24h === 1 && (
            <Text style={styles.badge24}>{t('map.open24Badge')}</Text>
          )}

          {!!selected.phone && <Text style={styles.cardAddr}>📞 {selected.phone}</Text>}
          {!!selected.opening_hours && (
            <Text style={styles.cardAddr}>🕒 {selected.opening_hours}</Text>
          )}

          <View style={styles.cardBtns}>
            <TouchableOpacity style={styles.routeBtn} onPress={buildRoute}>
              <Text style={styles.routeBtnText}>🗺 {t('common.route')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.detailBtn}
              onPress={() => navigation.navigate('PharmacyDetail', { pharmacy: selected })}
            >
              <Text style={styles.detailBtnText}>{t('common.details')} →</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  map: {
    flex: 1,
  },

  searchBar: {
    position: 'absolute',
    top: 50,
    left: 16,
    right: 16,
    zIndex: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  input: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    elevation: 4,
  },

  filterBtn: {
    backgroundColor: '#1565C0',
    width: 46,
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },

  filterBtnText: {
    fontSize: 20,
  },

  filtersPanel: {
    position: 'absolute',
    top: 108,
    left: 16,
    right: 16,
    zIndex: 10,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    elevation: 4,
  },

  districtsList: {
    marginTop: 8,
  },

  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#E3F2FD',
    marginRight: 8,
    marginBottom: 4,
  },

  chipActive: {
    backgroundColor: '#1565C0',
  },

  chipText: {
    color: '#1565C0',
    fontSize: 13,
    fontWeight: '600',
  },

  chipTextActive: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },

  reloadBtn: {
    marginTop: 10,
    backgroundColor: '#F1F8FF',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },

  reloadBtnText: {
    color: '#1565C0',
    fontWeight: '700',
  },

  counterBox: {
    position: 'absolute',
    bottom: 90,
    right: 12,
    backgroundColor: 'rgba(255,255,255,0.95)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    zIndex: 10,
  },

  counterText: {
    fontSize: 12,
    color: '#1565C0',
    fontWeight: '700',
  },

  errorBox: {
    position: 'absolute',
    bottom: 130,
    left: 16,
    right: 16,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    zIndex: 20,
  },

  errorText: {
    color: '#D32F2F',
    fontWeight: '600',
    textAlign: 'center',
  },

  card: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 36,
    elevation: 16,
  },

  closeBtn: {
    position: 'absolute',
    top: 16,
    right: 16,
    padding: 8,
  },

  closeBtnText: {
    fontSize: 18,
  },

  cardName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0D47A1',
    marginBottom: 6,
  },

  cardAddr: {
    fontSize: 14,
    color: '#546E7A',
    marginBottom: 3,
  },

  badge24: {
    backgroundColor: '#E3F2FD',
    color: '#1565C0',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
    fontSize: 12,
    fontWeight: '700',
    marginVertical: 4,
  },

  cardBtns: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },

  routeBtn: {
    flex: 1,
    backgroundColor: '#1565C0',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },

  routeBtnText: {
    color: '#fff',
    fontWeight: '700',
  },

  detailBtn: {
    flex: 1,
    backgroundColor: '#E3F2FD',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },

  detailBtnText: {
    color: '#1565C0',
    fontWeight: '700',
  },
});