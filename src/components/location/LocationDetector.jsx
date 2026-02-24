import { useState, useEffect } from 'react';

// Cameroon cities with coordinates
export const cameroonCities = [
  { name: 'Douala', lat: 4.0511, lng: 9.7679, region: 'Littoral' },
  { name: 'Yaoundé', lat: 3.8480, lng: 11.5021, region: 'Centre' },
  { name: 'Bamenda', lat: 5.9631, lng: 10.1591, region: 'Northwest' },
  { name: 'Bafoussam', lat: 5.4781, lng: 10.4178, region: 'West' },
  { name: 'Garoua', lat: 9.3010, lng: 13.3964, region: 'North' },
  { name: 'Maroua', lat: 10.5908, lng: 14.3160, region: 'Far North' },
  { name: 'Ngaoundéré', lat: 7.3167, lng: 13.5833, region: 'Adamawa' },
  { name: 'Bertoua', lat: 4.5774, lng: 13.6844, region: 'East' },
  { name: 'Limbe', lat: 4.0178, lng: 9.1989, region: 'Southwest' },
  { name: 'Buea', lat: 4.1560, lng: 9.2624, region: 'Southwest' },
  { name: 'Kribi', lat: 2.9392, lng: 9.9081, region: 'South' },
  { name: 'Edea', lat: 3.7972, lng: 10.1350, region: 'Littoral' },
  { name: 'Kumba', lat: 4.6363, lng: 9.4469, region: 'Southwest' },
  { name: 'Nkongsamba', lat: 4.9547, lng: 9.9403, region: 'Littoral' }
];

// Calculate distance between two coordinates (in km)
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

// Find nearest city from coordinates
export function findNearestCity(lat, lng) {
  let nearest = cameroonCities[0];
  let minDistance = calculateDistance(lat, lng, nearest.lat, nearest.lng);
  
  cameroonCities.forEach(city => {
    const distance = calculateDistance(lat, lng, city.lat, city.lng);
    if (distance < minDistance) {
      minDistance = distance;
      nearest = city;
    }
  });
  
  return nearest;
}

// Get location from IP (fallback)
async function getLocationFromIP() {
  try {
    const response = await fetch('https://ipapi.co/json/');
    const data = await response.json();
    if (data.city && data.latitude && data.longitude) {
      const nearest = findNearestCity(data.latitude, data.longitude);
      return {
        city: nearest.name,
        region: nearest.region,
        country: 'Cameroon',
        coordinates: { lat: nearest.lat, lng: nearest.lng },
        method: 'ip'
      };
    }
  } catch (error) {
    console.log('IP location failed:', error);
  }
  return null;
}

// Get location from GPS
async function getLocationFromGPS() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve(null);
      return;
    }
    
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        const nearest = findNearestCity(latitude, longitude);
        resolve({
          city: nearest.name,
          region: nearest.region,
          country: 'Cameroon',
          coordinates: { lat: nearest.lat, lng: nearest.lng },
          method: 'gps'
        });
      },
      (error) => {
        console.log('GPS denied or unavailable:', error);
        resolve(null);
      },
      { timeout: 5000, enableHighAccuracy: false }
    );
  });
}

// Main hook to detect and manage user location
export function useUserLocation() {
  const [location, setLocation] = useState(null);
  const [isDetecting, setIsDetecting] = useState(true);

  useEffect(() => {
    detectLocation();
  }, []);

  const detectLocation = async () => {
    setIsDetecting(true);
    
    // Check if location is already stored
    const stored = localStorage.getItem('user_location');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setLocation(parsed);
        setIsDetecting(false);
        return;
      } catch (e) {
        // Invalid stored data, continue with detection
      }
    }

    // Try GPS first
    const gpsLocation = await getLocationFromGPS();
    if (gpsLocation) {
      setLocation(gpsLocation);
      localStorage.setItem('user_location', JSON.stringify(gpsLocation));
      setIsDetecting(false);
      return;
    }

    // Fallback to IP
    const ipLocation = await getLocationFromIP();
    if (ipLocation) {
      setLocation(ipLocation);
      localStorage.setItem('user_location', JSON.stringify(ipLocation));
      setIsDetecting(false);
      return;
    }

    // Default to Douala if all fails
    const defaultLocation = {
      city: 'Douala',
      region: 'Littoral',
      country: 'Cameroon',
      coordinates: { lat: 4.0511, lng: 9.7679 },
      method: 'default'
    };
    setLocation(defaultLocation);
    localStorage.setItem('user_location', JSON.stringify(defaultLocation));
    setIsDetecting(false);
  };

  const setManualLocation = (cityName) => {
    const city = cameroonCities.find(c => c.name === cityName);
    if (city) {
      const newLocation = {
        city: city.name,
        region: city.region,
        country: 'Cameroon',
        coordinates: { lat: city.lat, lng: city.lng },
        method: 'manual'
      };
      setLocation(newLocation);
      localStorage.setItem('user_location', JSON.stringify(newLocation));
    }
  };

  const clearLocation = () => {
    localStorage.removeItem('user_location');
    detectLocation();
  };

  return { location, isDetecting, setManualLocation, clearLocation, detectLocation };
}

// Sort ads by proximity to user location
export function sortAdsByProximity(ads, userLocation) {
  if (!userLocation || !userLocation.coordinates) {
    return ads;
  }

  const { lat: userLat, lng: userLng } = userLocation.coordinates;

  return [...ads].sort((a, b) => {
    // Same city gets highest priority
    const aSameCity = a.city === userLocation.city ? 0 : 1;
    const bSameCity = b.city === userLocation.city ? 0 : 1;
    
    if (aSameCity !== bSameCity) {
      return aSameCity - bSameCity;
    }

    // Then same region
    const aCityData = cameroonCities.find(c => c.name === a.city);
    const bCityData = cameroonCities.find(c => c.name === b.city);
    
    if (aCityData && bCityData) {
      const aSameRegion = aCityData.region === userLocation.region ? 0 : 1;
      const bSameRegion = bCityData.region === userLocation.region ? 0 : 1;
      
      if (aSameRegion !== bSameRegion) {
        return aSameRegion - bSameRegion;
      }

      // Then by distance
      const distanceA = calculateDistance(userLat, userLng, aCityData.lat, aCityData.lng);
      const distanceB = calculateDistance(userLat, userLng, bCityData.lat, bCityData.lng);
      return distanceA - distanceB;
    }

    return 0;
  });
}