// Geocoding utility for accurate address-to-coordinate conversion
// This uses Google Maps Geocoding API for precise location data

// Note: You can add your own Google Maps API key here
// Get one at: https://console.cloud.google.com/google/maps-apis
const GOOGLE_MAPS_API_KEY = ''; // Empty - using fallback system

interface GeocodeResult {
  lat: number;
  lng: number;
  formattedAddress?: string;
}

/**
 * Convert an address string to precise latitude/longitude coordinates
 * Uses Google Maps Geocoding API if available, otherwise uses fallback system
 */
export async function geocodeAddress(address: string): Promise<GeocodeResult | null> {
  if (!address || address.trim().length === 0) {
    return getFallbackCoordinates('delhi'); // Default to Delhi
  }

  // If no API key is provided, use fallback system directly
  if (!GOOGLE_MAPS_API_KEY || GOOGLE_MAPS_API_KEY.trim() === '') {
    return getFallbackCoordinates(address);
  }

  try {
    const encodedAddress = encodeURIComponent(address);
    const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodedAddress}&key=${GOOGLE_MAPS_API_KEY}`;
    
    const response = await fetch(url);
    const data = await response.json();

    if (data.status === 'OK' && data.results && data.results.length > 0) {
      const result = data.results[0];
      return {
        lat: result.geometry.location.lat,
        lng: result.geometry.location.lng,
        formattedAddress: result.formatted_address
      };
    } else {
      console.warn(`Geocoding API returned status: ${data.status}, using fallback`);
      return getFallbackCoordinates(address);
    }
  } catch (error) {
    console.warn('Error during geocoding, using fallback:', error);
    return getFallbackCoordinates(address);
  }
}

/**
 * Synchronous version of geocodeAddress using only the fallback system
 * Recommended for most use cases to avoid API rate limits
 */
export function geocodeAddressSync(address: string): GeocodeResult {
  const result = getFallbackCoordinates(address);
  return result || { lat: 20.5937, lng: 78.9629 }; // India center as ultimate fallback
}

/**
 * Fallback coordinates based on major Indian cities
 * Used when geocoding API fails or is unavailable
 */
function getFallbackCoordinates(address: string): GeocodeResult | null {
  const addressLower = address.toLowerCase();
  
  // Major Indian cities with accurate coordinates
  const cityMappings: { [key: string]: GeocodeResult } = {
    // Metros
    'delhi': { lat: 28.6139, lng: 77.2090 },
    'new delhi': { lat: 28.6139, lng: 77.2090 },
    'mumbai': { lat: 19.0760, lng: 72.8777 },
    'bombay': { lat: 19.0760, lng: 72.8777 },
    'bangalore': { lat: 12.9716, lng: 77.5946 },
    'bengaluru': { lat: 12.9716, lng: 77.5946 },
    'chennai': { lat: 13.0827, lng: 80.2707 },
    'madras': { lat: 13.0827, lng: 80.2707 },
    'kolkata': { lat: 22.5726, lng: 88.3639 },
    'calcutta': { lat: 22.5726, lng: 88.3639 },
    'hyderabad': { lat: 17.3850, lng: 78.4867 },
    
    // Tier 1 Cities
    'pune': { lat: 18.5204, lng: 73.8567 },
    'ahmedabad': { lat: 23.0225, lng: 72.5714 },
    'jaipur': { lat: 26.9124, lng: 75.7873 },
    'surat': { lat: 21.1702, lng: 72.8311 },
    'lucknow': { lat: 26.8467, lng: 80.9462 },
    'kanpur': { lat: 26.4499, lng: 80.3319 },
    'nagpur': { lat: 21.1458, lng: 79.0882 },
    'indore': { lat: 22.7196, lng: 75.8577 },
    'thane': { lat: 19.2183, lng: 72.9781 },
    'bhopal': { lat: 23.2599, lng: 77.4126 },
    'visakhapatnam': { lat: 17.6868, lng: 83.2185 },
    'patna': { lat: 25.5941, lng: 85.1376 },
    'vadodara': { lat: 22.3072, lng: 73.1812 },
    'ghaziabad': { lat: 28.6692, lng: 77.4538 },
    'ludhiana': { lat: 30.9010, lng: 75.8573 },
    'agra': { lat: 27.1767, lng: 78.0081 },
    'nashik': { lat: 19.9975, lng: 73.7898 },
    'faridabad': { lat: 28.4089, lng: 77.3178 },
    'meerut': { lat: 28.9845, lng: 77.7064 },
    'rajkot': { lat: 22.3039, lng: 70.8022 },
    'varanasi': { lat: 25.3176, lng: 82.9739 },
    'srinagar': { lat: 34.0837, lng: 74.7973 },
    'amritsar': { lat: 31.6340, lng: 74.8723 },
    'chandigarh': { lat: 30.7333, lng: 76.7794 },
    'coimbatore': { lat: 11.0168, lng: 76.9558 },
    'kochi': { lat: 9.9312, lng: 76.2673 },
    'cochin': { lat: 9.9312, lng: 76.2673 },
    'trivandrum': { lat: 8.5241, lng: 76.9366 },
    'thiruvananthapuram': { lat: 8.5241, lng: 76.9366 },
    'guwahati': { lat: 26.1445, lng: 91.7362 },
    'bhubaneswar': { lat: 20.2961, lng: 85.8245 },
    'raipur': { lat: 21.2514, lng: 81.6296 },
    'ranchi': { lat: 23.3441, lng: 85.3096 },
    'dehradun': { lat: 30.3165, lng: 78.0322 },
    'shimla': { lat: 31.1048, lng: 77.1734 },
  };
  
  // Find matching city
  for (const [cityName, coords] of Object.entries(cityMappings)) {
    if (addressLower.includes(cityName)) {
      return coords;
    }
  }
  
  // Default to India center if no match found
  return { lat: 20.5937, lng: 78.9629 };
}

/**
 * Calculate the distance between two coordinates in kilometers
 * Uses the Haversine formula for accurate distance calculation
 */
export function calculateDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371; // Earth's radius in kilometers
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
    Math.cos(toRadians(lat2)) *
    Math.sin(dLng / 2) *
    Math.sin(dLng / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  
  return Math.round(distance * 10) / 10; // Round to 1 decimal place
}

function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180);
}

/**
 * Format distance for display
 */
export function formatDistance(kilometers: number): string {
  if (kilometers < 1) {
    return `${Math.round(kilometers * 1000)} m`;
  }
  return `${kilometers.toFixed(1)} km`;
}

/**
 * Estimate travel time based on distance and mode
 */
export function estimateTravelTime(
  distanceKm: number,
  mode: 'driving' | 'walking' = 'driving'
): string {
  // Average speeds
  const drivingSpeed = 30; // km/h in city traffic
  const walkingSpeed = 5;  // km/h
  
  const speed = mode === 'driving' ? drivingSpeed : walkingSpeed;
  const hours = distanceKm / speed;
  const minutes = Math.round(hours * 60);
  
  if (minutes < 60) {
    return `${minutes} min`;
  }
  
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hrs}h ${mins}min` : `${hrs}h`;
}

/**
 * Open Google Maps navigation with precise coordinates
 */
export function openGoogleMapsNavigation(
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number,
  mode: 'driving' | 'walking' = 'driving'
): void {
  // Use Google Maps directions API with coordinates
  // Mode: driving (0), walking (2), bicycling (1), transit (3)
  const modeParam = mode === 'driving' ? '0' : '2';
  const url = `https://www.google.com/maps/dir/${fromLat},${fromLng}/${toLat},${toLng}/@${fromLat},${fromLng},15z/data=!4m2!4m1!3e${modeParam}`;
  window.open(url, '_blank');
}

/**
 * Open Google Maps search for an address
 */
export function openGoogleMapsSearch(address: string): void {
  const query = encodeURIComponent(address);
  const url = `https://www.google.com/maps/search/?api=1&query=${query}`;
  window.open(url, '_blank');
}

/**
 * Batch geocode multiple addresses
 * Includes rate limiting to avoid API quota issues
 */
export async function batchGeocode(
  addresses: string[],
  delayMs: number = 200
): Promise<Map<string, GeocodeResult | null>> {
  const results = new Map<string, GeocodeResult | null>();
  
  for (const address of addresses) {
    const result = await geocodeAddress(address);
    results.set(address, result);
    
    // Add delay to respect API rate limits
    if (addresses.indexOf(address) < addresses.length - 1) {
      await new Promise(resolve => setTimeout(resolve, delayMs));
    }
  }
  
  return results;
}