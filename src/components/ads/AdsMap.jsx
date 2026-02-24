import React, { useState, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import { MapPin, Eye, Phone, Navigation } from 'lucide-react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Button } from '@/components/ui/button';
import 'leaflet/dist/leaflet.css';

// City coordinates for Cameroon
const cityCoordinates = {
  'Douala': [4.0511, 9.7679],
  'Yaoundé': [3.8480, 11.5021],
  'Bamenda': [5.9597, 10.1450],
  'Bafoussam': [5.4781, 10.4178],
  'Garoua': [9.3077, 13.3975],
  'Maroua': [10.5913, 14.3159],
  'Ngaoundéré': [7.3260, 13.5846],
  'Bertoua': [4.5770, 13.6839],
  'Limbe': [4.0234, 9.2006],
  'Buea': [4.1560, 9.2623],
  'Kribi': [2.9404, 9.9108],
  'Edea': [3.8000, 10.1333],
  'Kumba': [4.6364, 9.4469],
  'Nkongsamba': [4.9548, 9.9397]
};

// Generate pseudo-random offset based on quarter name
const getQuarterOffset = (quarter) => {
  if (!quarter) return [0, 0];
  let hash = 0;
  for (let i = 0; i < quarter.length; i++) {
    hash = quarter.charCodeAt(i) + ((hash << 5) - hash);
  }
  const lat = ((hash & 0xFF) / 255 - 0.5) * 0.05;
  const lng = (((hash >> 8) & 0xFF) / 255 - 0.5) * 0.05;
  return [lat, lng];
};

const getAdCoordinates = (ad) => {
  const cityCoords = cityCoordinates[ad.city];
  if (!cityCoords) return [3.8480, 11.5021]; // Default to Yaoundé
  
  const [offsetLat, offsetLng] = getQuarterOffset(ad.quarter);
  return [cityCoords[0] + offsetLat, cityCoords[1] + offsetLng];
};

const formatPrice = (price) => {
  if (!price) return 'Contact for price';
  return new Intl.NumberFormat('fr-CM', {
    style: 'decimal',
    maximumFractionDigits: 0
  }).format(price) + ' CFA';
};

function MapBounds({ ads }) {
  const map = useMap();
  
  React.useEffect(() => {
    if (ads.length > 0) {
      const bounds = ads.map(ad => getAdCoordinates(ad));
      if (bounds.length > 0) {
        map.fitBounds(bounds, { padding: [50, 50] });
      }
    }
  }, [ads, map]);
  
  return null;
}

export default function AdsMap({ ads, onAdClick }) {
  const [selectedAd, setSelectedAd] = useState(null);
  
  const center = useMemo(() => {
    if (ads.length === 0) return [3.8480, 11.5021]; // Yaoundé
    return getAdCoordinates(ads[0]);
  }, [ads]);

  const handleGetDirections = (ad) => {
    const coords = getAdCoordinates(ad);
    const url = `https://www.google.com/maps/dir/?api=1&destination=${coords[0]},${coords[1]}`;
    window.open(url, '_blank');
  };

  return (
    <div className="h-[600px] w-full rounded-2xl overflow-hidden border border-slate-200">
      <MapContainer
        center={center}
        zoom={12}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        <MapBounds ads={ads} />
        
        {ads.map((ad) => {
          const coords = getAdCoordinates(ad);
          return (
            <Marker key={ad.id} position={coords}>
              <Popup>
                <div className="w-64">
                  <div className="mb-2">
                    {ad.images?.[0] && (
                      <img
                        src={ad.images[0]}
                        alt={ad.title}
                        className="w-full h-32 object-cover rounded-lg mb-2"
                      />
                    )}
                  </div>
                  <h3 className="font-semibold text-sm mb-1 line-clamp-2">{ad.title}</h3>
                  <p className="text-emerald-600 font-bold mb-2">{formatPrice(ad.price)}</p>
                  <div className="flex items-center gap-1 text-xs text-slate-500 mb-3">
                    <MapPin className="w-3 h-3" />
                    <span>{ad.quarter}, {ad.city}</span>
                  </div>
                  <div className="flex gap-2">
                    <Link to={createPageUrl('AdDetails') + `?id=${ad.id}`} className="flex-1">
                      <Button size="sm" className="w-full bg-emerald-600 hover:bg-emerald-700 text-xs">
                        <Eye className="w-3 h-3 mr-1" />
                        View
                      </Button>
                    </Link>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleGetDirections(ad)}
                      className="flex-1 text-xs"
                    >
                      <Navigation className="w-3 h-3 mr-1" />
                      Directions
                    </Button>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}