import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { debounce } from 'lodash';
import { Car, Fuel, Gauge, Calendar, MapPin, Zap, Plus, Shield, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getCities } from '@/components/utils/locationData';
import SEOHead from '@/components/seo/SEOHead';

const formatPrice = (price) => {
  if (!price) return 'Contact for price';
  return new Intl.NumberFormat('fr-CM', {
    style: 'decimal',
    maximumFractionDigits: 0
  }).format(price) + ' CFA';
};

export default function Vehicles() {
  const [filters, setFilters] = useState({
    listingType: '',
    condition: '',
    make: '',
    city: '',
    transmission: '',
    fuel: '',
    minYear: '',
    maxPrice: ''
  });
  const [debouncedFilters, setDebouncedFilters] = useState(filters);
  const [limit, setLimit] = useState(40);

  const cities = getCities();

  // Debounce numeric filters to avoid refetch on every keystroke
  useEffect(() => {
    const debouncedUpdate = debounce(() => {
      setDebouncedFilters(filters);
    }, 400);

    debouncedUpdate();
    return () => debouncedUpdate.cancel();
  }, [filters]);

  // Fetch all makes separately for filter dropdown (unfiltered)
  const { data: allMakes = [] } = useQuery({
    queryKey: ['vehicle-makes'],
    queryFn: async () => {
      const allVehicles = await base44.entities.Ad.filter({ category: 'vehicles', status: 'active' }, '-created_date', 500);
      return [...new Set(allVehicles.map(v => v.vehicle_make).filter(Boolean))].sort();
    },
    staleTime: 30 * 60 * 1000, // Cache for 30 min
    cacheTime: 60 * 60 * 1000
  });

  const { data: vehiclesData = { vehicles: [], hasMore: false }, isLoading, isFetching } = useQuery({
    queryKey: ['vehicles', debouncedFilters, limit],
    queryFn: async () => {
      const startTime = Date.now();
      
      // Build server-side filter object
      const filterObj = {
        category: 'vehicles',
        status: 'active'
      };

      if (debouncedFilters.listingType) filterObj.vehicle_listing_type = debouncedFilters.listingType;
      if (debouncedFilters.condition) filterObj.vehicle_condition = debouncedFilters.condition;
      if (debouncedFilters.make) filterObj.vehicle_make = debouncedFilters.make;
      if (debouncedFilters.city) filterObj.city = debouncedFilters.city;
      if (debouncedFilters.transmission) filterObj.vehicle_transmission = debouncedFilters.transmission;
      if (debouncedFilters.fuel) filterObj.vehicle_fuel = debouncedFilters.fuel;

      // Fetch from server with limit
      const ads = await base44.entities.Ad.filter(filterObj, '-created_date', limit);
      
      // Client-side filters for range queries (minYear, maxPrice) if needed
      let filtered = ads;
      if (debouncedFilters.minYear) {
        filtered = filtered.filter(ad => ad.vehicle_year >= parseInt(debouncedFilters.minYear));
      }
      if (debouncedFilters.maxPrice) {
        filtered = filtered.filter(ad => ad.price && ad.price <= parseFloat(debouncedFilters.maxPrice));
      }

      const fetchTime = Date.now() - startTime;

      // Track category browsing
      base44.analytics.track({
        eventName: 'category_browse',
        properties: {
          category: 'vehicles',
          has_filters: Object.values(debouncedFilters).some(v => v),
          listing_type: debouncedFilters.listingType || null,
          condition: debouncedFilters.condition || null,
          city: debouncedFilters.city || null,
          results_count: filtered.length,
          fetch_time_ms: fetchTime,
          limit
        }
      });

      return {
        vehicles: filtered,
        hasMore: ads.length >= limit
      };
    }
  });

  const vehicles = vehiclesData.vehicles || [];

  return (
    <div className="min-h-screen bg-slate-50">
      <SEOHead
        title="Cars & Vehicles for Sale & Rent in Cameroon | FindAm"
        description="Buy or rent cars, motorcycles, trucks, and other vehicles in Cameroon. Browse verified vehicle listings with detailed specifications across all major cities."
        keywords="cars Cameroon, vehicles for sale, car rental, used cars Douala, new cars Yaounde, motorcycles, trucks"
      />

      {/* Hero Section */}
      <div className="bg-gradient-to-br from-blue-600 to-blue-700 text-white py-12">
        <div className="max-w-7xl mx-auto px-4">
          <h1 className="text-3xl md:text-4xl font-bold mb-3">🚗 Vehicles in Cameroon</h1>
          <p className="text-blue-100 text-lg">Find your perfect car, motorcycle, or vehicle</p>
          <div className="mt-6">
            <Link to={createPageUrl('PostAd') + '?category=vehicles'}>
              <Button size="lg" className="bg-white text-blue-600 hover:bg-blue-50">
                <Plus className="w-5 h-5 mr-2" />
                List Your Vehicle
              </Button>
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-4 gap-8">
          {/* Filters Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 sticky top-4">
              <h3 className="font-semibold text-slate-800 mb-4">Filter Vehicles</h3>
              
              <div className="space-y-4">
                <div>
                  <Label>Listing Type</Label>
                  <Select value={filters.listingType} onValueChange={(v) => setFilters({...filters, listingType: v})}>
                    <SelectTrigger className="mt-2">
                      <SelectValue placeholder="All types" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={null}>All types</SelectItem>
                      <SelectItem value="sale">For Sale</SelectItem>
                      <SelectItem value="rent">For Rent</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Condition</Label>
                  <Select value={filters.condition} onValueChange={(v) => setFilters({...filters, condition: v})}>
                    <SelectTrigger className="mt-2">
                      <SelectValue placeholder="Any condition" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={null}>Any condition</SelectItem>
                      <SelectItem value="new">New</SelectItem>
                      <SelectItem value="used">Used</SelectItem>
                      <SelectItem value="refurbished">Refurbished</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {allMakes.length > 0 && (
                  <div>
                    <Label>Make</Label>
                    <Select value={filters.make} onValueChange={(v) => setFilters({...filters, make: v})}>
                      <SelectTrigger className="mt-2">
                        <SelectValue placeholder="All makes" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={null}>All makes</SelectItem>
                        {allMakes.map(make => (
                          <SelectItem key={make} value={make}>{make}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <div>
                  <Label>City</Label>
                  <Select value={filters.city} onValueChange={(v) => setFilters({...filters, city: v})}>
                    <SelectTrigger className="mt-2">
                      <SelectValue placeholder="All Cameroon" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={null}>All Cameroon</SelectItem>
                      {cities.map(city => (
                        <SelectItem key={city} value={city}>{city}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Transmission</Label>
                  <Select value={filters.transmission} onValueChange={(v) => setFilters({...filters, transmission: v})}>
                    <SelectTrigger className="mt-2">
                      <SelectValue placeholder="Any" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={null}>Any</SelectItem>
                      <SelectItem value="automatic">Automatic</SelectItem>
                      <SelectItem value="manual">Manual</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Fuel Type</Label>
                  <Select value={filters.fuel} onValueChange={(v) => setFilters({...filters, fuel: v})}>
                    <SelectTrigger className="mt-2">
                      <SelectValue placeholder="Any" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={null}>Any</SelectItem>
                      <SelectItem value="petrol">Petrol</SelectItem>
                      <SelectItem value="diesel">Diesel</SelectItem>
                      <SelectItem value="electric">Electric</SelectItem>
                      <SelectItem value="hybrid">Hybrid</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Min Year</Label>
                  <Input
                    type="number"
                    placeholder="e.g. 2020"
                    value={filters.minYear}
                    onChange={(e) => setFilters({...filters, minYear: e.target.value})}
                    className="mt-2"
                  />
                </div>

                <div>
                  <Label>Max Price (CFA)</Label>
                  <Input
                    type="number"
                    placeholder="Max price"
                    value={filters.maxPrice}
                    onChange={(e) => setFilters({...filters, maxPrice: e.target.value})}
                    className="mt-2"
                  />
                </div>

                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={() => {
                    setFilters({
                      listingType: '',
                      condition: '',
                      make: '',
                      city: '',
                      transmission: '',
                      fuel: '',
                      minYear: '',
                      maxPrice: ''
                    });
                    setLimit(40);
                  }}
                >
                  Reset Filters
                </Button>
              </div>
            </div>
          </div>

          {/* Vehicle Listings */}
          <div className="lg:col-span-3">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-slate-800">
                {vehicles.length} {vehicles.length === 1 ? 'Vehicle' : 'Vehicles'} Found
              </h2>
            </div>

            {(isLoading || isFetching) ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-6">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-100 animate-pulse">
                    <div className="aspect-[4/3] bg-slate-200" />
                    <div className="p-4 space-y-3">
                      <div className="h-4 bg-slate-200 rounded w-3/4" />
                      <div className="h-6 bg-slate-200 rounded w-1/2" />
                      <div className="h-4 bg-slate-200 rounded w-full" />
                    </div>
                  </div>
                ))}
              </div>
            ) : vehicles.length === 0 ? (
              <div className="bg-white rounded-2xl p-12 text-center border border-slate-100">
                <Car className="w-16 h-16 mx-auto mb-4 text-slate-300" />
                <h3 className="text-lg font-semibold text-slate-800 mb-2">No vehicles found</h3>
                <p className="text-slate-600 mb-6">Try adjusting your filters</p>
                <Link to={createPageUrl('PostAd') + '?category=vehicles'}>
                  <Button>List Your Vehicle</Button>
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-6">
                {vehicles.map(vehicle => (
                  <Link key={vehicle.id} to={createPageUrl('AdDetails') + `?id=${vehicle.id}`}>
                    <div className="bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-100 hover:shadow-lg transition-all group">
                      {/* Image */}
                      <div className="aspect-[4/3] bg-slate-100 relative overflow-hidden">
                        {(vehicle.media?.[0]?.url || vehicle.images?.[0]) ? (
                          <img 
                            src={vehicle.media?.[0]?.url || vehicle.images[0]} 
                            alt={vehicle.title} 
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Car className="w-16 h-16 text-slate-300" />
                          </div>
                        )}
                        
                        {/* Badges */}
                        <div className="absolute top-3 left-3 flex flex-col gap-2">
                          {vehicle.vehicle_listing_type === 'sale' && (
                            <Badge className="bg-blue-500 text-white">For Sale</Badge>
                          )}
                          {vehicle.vehicle_listing_type === 'rent' && (
                            <Badge className="bg-green-500 text-white">For Rent</Badge>
                          )}
                          {vehicle.vehicle_condition === 'new' && (
                            <Badge className="bg-emerald-500 text-white">New</Badge>
                          )}
                          {vehicle.is_urgent && (
                            <Badge className="bg-red-500 text-white animate-pulse">
                              <Zap className="w-3 h-3 mr-1" />
                              Urgent
                            </Badge>
                          )}
                        </div>
                      </div>

                      {/* Details */}
                      <div className="p-4">
                        <h3 className="font-semibold text-slate-800 text-lg mb-1 line-clamp-1 group-hover:text-blue-600 transition-colors">
                          {vehicle.vehicle_make} {vehicle.vehicle_model}
                        </h3>
                        <p className="text-sm text-slate-500 mb-3 line-clamp-1">{vehicle.title}</p>
                        
                        <p className="text-2xl font-bold text-blue-600 mb-3">
                          {formatPrice(vehicle.price)}
                          {vehicle.vehicle_rental_period && (
                            <span className="text-sm font-normal text-slate-500">/{vehicle.vehicle_rental_period}</span>
                          )}
                        </p>

                        {/* Vehicle Specs */}
                        <div className="grid grid-cols-2 gap-2 text-sm text-slate-600 mb-3">
                          {vehicle.vehicle_year && (
                            <div className="flex items-center gap-1">
                              <Calendar className="w-4 h-4" />
                              {vehicle.vehicle_year}
                            </div>
                          )}
                          {vehicle.vehicle_mileage && (
                            <div className="flex items-center gap-1">
                              <Gauge className="w-4 h-4" />
                              {vehicle.vehicle_mileage.toLocaleString()} km
                            </div>
                          )}
                          {vehicle.vehicle_fuel && (
                            <div className="flex items-center gap-1">
                              <Fuel className="w-4 h-4" />
                              {vehicle.vehicle_fuel}
                            </div>
                          )}
                          {vehicle.vehicle_transmission && (
                            <div className="flex items-center gap-1 capitalize">
                              {vehicle.vehicle_transmission}
                            </div>
                          )}
                        </div>

                        {/* Location */}
                        <div className="flex items-center gap-1 text-sm text-slate-500 mb-3">
                          <MapPin className="w-4 h-4" />
                          {vehicle.city}
                        </div>

                        {/* Tags */}
                        <div className="flex flex-wrap gap-2">
                          {vehicle.vehicle_insurance_included && (
                            <Badge variant="secondary" className="text-xs">
                              <Shield className="w-3 h-3 mr-1" />
                              Insurance
                            </Badge>
                          )}
                          {vehicle.vehicle_delivery_available && (
                            <Badge variant="secondary" className="text-xs">Delivery Available</Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}

            {/* Load More Button */}
            {!isLoading && !isFetching && vehiclesData.hasMore && (
              <div className="mt-8 text-center">
                <Button
                  onClick={() => setLimit(prev => prev + 40)}
                  variant="outline"
                  size="lg"
                  className="min-w-[200px]"
                >
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" style={{ display: isFetching ? 'inline' : 'none' }} />
                  Load More Vehicles
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}