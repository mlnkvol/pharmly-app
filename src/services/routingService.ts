export type RoutePoint = {
    latitude: number;
    longitude: number;
  };
  
  type GeoapifyRouteResponse = {
    features?: Array<{
      geometry?: {
        type?: string;
        coordinates?: number[][][]; // MultiLineString
      };
    }>;
  };
  
  const GEOAPIFY_API_KEY = '7f6c78fe74e44d84b0e0d5a39a7ee382';
  
  export async function getDrivingRoute(
    fromLat: number,
    fromLng: number,
    toLat: number,
    toLng: number
  ): Promise<RoutePoint[]> {
    if (
      !Number.isFinite(fromLat) ||
      !Number.isFinite(fromLng) ||
      !Number.isFinite(toLat) ||
      !Number.isFinite(toLng)
    ) {
      throw new Error('Некоректні координати для маршруту');
    }
  
    const url =
  `https://api.geoapify.com/v1/routing` +
  `?waypoints=${fromLat},${fromLng}|${toLat},${toLng}` +
  `&mode=walk` +
  `&type=short` +
  `&apiKey=${GEOAPIFY_API_KEY}`;
  
    const response = await fetch(url);
  
    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Routing API error ${response.status}: ${text}`);
    }
  
    const data = (await response.json()) as GeoapifyRouteResponse;
  
    const multiLineCoords = data.features?.[0]?.geometry?.coordinates;
  
    if (!multiLineCoords || !Array.isArray(multiLineCoords) || multiLineCoords.length === 0) {
      throw new Error('Маршрут не знайдено');
    }
  
    // Geoapify повертає MultiLineString: [ [ [lng, lat], [lng, lat] ] , ... ]
    const flattened = multiLineCoords.flat();
  
    const points: RoutePoint[] = flattened
      .map((pair) => {
        if (!Array.isArray(pair) || pair.length < 2) return null;
  
        const lng = Number(pair[0]);
        const lat = Number(pair[1]);
  
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  
        return {
          latitude: lat,
          longitude: lng,
        };
      })
      .filter((item): item is RoutePoint => item !== null);
  
    if (points.length < 2) {
      throw new Error('Недостатньо точок для побудови маршруту');
    }
  
    return points;
  }