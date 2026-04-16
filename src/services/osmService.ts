export type OsmPharmacy = {
    id: string;
    name: string;
    latitude: number;
    longitude: number;
    address: string;
    district: string;
    phone?: string;
    opening_hours?: string;
    is_24h: number;
    rating: number;
  };
  
  type OverpassElement = {
    id: number;
    lat?: number;
    lon?: number;
    center?: {
      lat: number;
      lon: number;
    };
    tags?: Record<string, string>;
  };
  
  type OverpassResponse = {
    elements: OverpassElement[];
  };
  
  const OVERPASS_ENDPOINTS = [
    'https://overpass-api.de/api/interpreter',
    'https://lz4.overpass-api.de/api/interpreter',
    'https://z.overpass-api.de/api/interpreter',
  ];
  
  function buildAddress(tags?: Record<string, string>) {
    if (!tags) return 'Адресу не вказано';
  
    const street = tags['addr:street'] || '';
    const house = tags['addr:housenumber'] || '';
    const city = tags['addr:city'] || 'Київ';
  
    const parts = [street, house, city].filter(Boolean);
    return parts.length ? parts.join(', ') : 'Адресу не вказано';
  }
  
  function detectDistrict(tags?: Record<string, string>) {
    if (!tags) return 'Невідомий район';
  
    return (
      tags['addr:suburb'] ||
      tags['addr:district'] ||
      tags['is_in:suburb'] ||
      tags['is_in'] ||
      'Невідомий район'
    );
  }
  
  function is24h(tags?: Record<string, string>) {
    if (!tags) return 0;
  
    const openingHours = (tags['opening_hours'] || '').toLowerCase();
    if (openingHours.includes('24/7')) return 1;
  
    return 0;
  }
  
  function clampDelta(delta: number, min: number, max: number) {
    return Math.max(min, Math.min(delta, max));
  }
  
  async function fetchFromEndpoint(
    endpoint: string,
    query: string
  ): Promise<OverpassResponse> {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain',
      },
      body: query,
    });
  
    if (!response.ok) {
      throw new Error(`Overpass API error: ${response.status}`);
    }
  
    return response.json();
  }
  
  export async function fetchPharmaciesInBounds(
    south: number,
    west: number,
    north: number,
    east: number
  ): Promise<OsmPharmacy[]> {
    const latSpan = north - south;
    const lonSpan = east - west;
  
    // Дуже важливо: не дозволяємо запитувати занадто велику область
    const safeLatSpan = clampDelta(latSpan, 0.01, 0.06);
    const safeLonSpan = clampDelta(lonSpan, 0.01, 0.06);
  
    const centerLat = (south + north) / 2;
    const centerLon = (west + east) / 2;
  
    const safeSouth = centerLat - safeLatSpan / 2;
    const safeNorth = centerLat + safeLatSpan / 2;
    const safeWest = centerLon - safeLonSpan / 2;
    const safeEast = centerLon + safeLonSpan / 2;
  
    const query = `
      [out:json][timeout:15];
      (
        node["amenity"="pharmacy"](${safeSouth},${safeWest},${safeNorth},${safeEast});
        way["amenity"="pharmacy"](${safeSouth},${safeWest},${safeNorth},${safeEast});
      );
      out center tags;
    `;
  
    let lastError: unknown = null;
  
    for (const endpoint of OVERPASS_ENDPOINTS) {
      try {
        const data = await fetchFromEndpoint(endpoint, query);
  
        const mapped = data.elements
          .map((el) => {
            const lat = el.lat ?? el.center?.lat;
            const lon = el.lon ?? el.center?.lon;
  
            if (lat == null || lon == null) return null;
  
            const tags = el.tags || {};
  
            return {
              id: String(el.id),
              name: tags.name || 'Аптека',
              latitude: lat,
              longitude: lon,
              address: buildAddress(tags),
              district: detectDistrict(tags),
              phone: tags.phone || tags['contact:phone'] || '',
              opening_hours: tags.opening_hours || '',
              is_24h: is24h(tags),
              rating: 0,
            } as OsmPharmacy;
          })
          .filter(Boolean) as OsmPharmacy[];
  
        const unique = Array.from(
          new Map(mapped.map((item) => [item.id, item])).values()
        );
  
        return unique;
      } catch (error) {
        lastError = error;
      }
    }
  
    throw lastError || new Error('Не вдалося завантажити аптеки');
  }