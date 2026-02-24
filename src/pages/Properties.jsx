import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Home, Bed, Bath, Maximize, MapPin, Calendar, Zap, Plus } from 'lucide-react';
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
import { getCities, getTowns } from '@/components/utils/locationData';
import SEOHead from '@/components/seo/SEOHead';
import SearchBar from '@/components/ads/SearchBar';

const formatPrice = (price) => {
  if (!price) return 'Contact for price';
  return new Intl.NumberFormat('fr-CM', {
    style: 'decimal',
    maximumFractionDigits: 0
  }).format(price) + ' CFA';
};

export default function Properties() {
  const [filters, setFilters] = useState({
    listingType: '',
    propertyType: '',
    city: '',
    town: '',
    bedrooms: '',
    minPrice: '',
    maxPrice: '',
    furnished: ''
  });

  const cities = getCities();
  const towns = getTowns(filters.city);

  const { data: properties = [], isLoading, isFetching } = useQuery({
    queryKey: ['properties', filters],
    queryFn: async () => {
      const ads = await base44.entities.Ad.filter({ 
        listing_type: 'rent', 
        status: 'active' 
      }, '-created_date', 1000);
      
      const filtered = ads.filter(ad => {
        if (filters.listingType && ad.property_listing_type !== filters.listingType) return false;
        if (filters.propertyType && ad.property_type !== filters.propertyType) return false;
        if (filters.city && ad.city !== filters.city) return false;
        if (filters.town && ad.town !== filters.town) return false;
        if (filters.bedrooms && ad.property_bedrooms < parseInt(filters.bedrooms)) return false;
        if (filters.furnished === 'yes' && !ad.property_furnished) return false;
        if (filters.furnished === 'no' && ad.property_furnished) return false;
        if (filters.minPrice && ad.price < parseFloat(filters.minPrice)) return false;
        if (filters.maxPrice && ad.price > parseFloat(filters.maxPrice)) return false;
        return true;
      });

      // Track property search
      if (Object.values(filters).some(v => v)) {
        base44.analytics.track({
          eventName: 'property_search',
          properties: {
            listing_type: filters.listingType || null,
            property_type: filters.propertyType || null,
            city: filters.city || null,
            town: filters.town || null,
            bedrooms: filters.bedrooms || null,
            min_price: filters.minPrice || null,
            max_price: filters.maxPrice || null,
            furnished: filters.furnished || null,
            results_count: filtered.length
          }
        });
      }

      return filtered;
    }
  });

  // Filter rental deals
  const dealProperties = properties.filter(prop => prop.rent_deal_enabled).slice(0, 8);

  return (
    <div className="min-h-screen bg-slate-50">
      <SEOHead
        title="Property & Real Estate Listings in Cameroon | FindAm"
        description="Find houses, apartments, rooms, land, and commercial properties for sale or rent in Cameroon. Browse verified property listings across all major cities."
        keywords="property Cameroon, real estate, houses for rent, apartments, land for sale, Douala property, Yaounde rentals"
      />

      {/* Hero Section */}
      <div className="bg-gradient-to-br from-emerald-600 to-emerald-700 text-white py-12">
        <div className="max-w-7xl mx-auto px-4">
          <h1 className="text-3xl md:text-4xl font-bold mb-3">🏠 Properties in Cameroon</h1>
          <p className="text-emerald-100 text-lg mb-4">Find your perfect home, office, or investment property</p>
          <div className="mb-6">
            <SearchBar variant="compact" sector="rent" />
          </div>
          <div className="mt-6">
            <Link to={createPageUrl('PostAd') + '?category=property'}>
              <Button size="lg" className="bg-white text-emerald-600 hover:bg-emerald-50">
                <Plus className="w-5 h-5 mr-2" />
                Post Property Listing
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
              <h3 className="font-semibold text-slate-800 mb-4">Filter Properties</h3>
              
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
                      <SelectItem value="short-term">Short-term</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Property Type</Label>
                  <Select value={filters.propertyType} onValueChange={(v) => setFilters({...filters, propertyType: v})}>
                    <SelectTrigger className="mt-2">
                      <SelectValue placeholder="All properties" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={null}>All properties</SelectItem>
                      <SelectItem value="house">House</SelectItem>
                      <SelectItem value="apartment">Apartment</SelectItem>
                      <SelectItem value="room">Room</SelectItem>
                      <SelectItem value="land">Land</SelectItem>
                      <SelectItem value="shop">Shop</SelectItem>
                      <SelectItem value="office">Office</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>City</Label>
                  <Select value={filters.city} onValueChange={(v) => setFilters({...filters, city: v, town: ''})}>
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

                {filters.city && towns.length > 0 && (
                  <div>
                    <Label>Town</Label>
                    <Select value={filters.town} onValueChange={(v) => setFilters({...filters, town: v})}>
                      <SelectTrigger className="mt-2">
                        <SelectValue placeholder="All towns" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={null}>All towns</SelectItem>
                        {towns.map(town => (
                          <SelectItem key={town} value={town}>{town}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <div>
                  <Label>Min Bedrooms</Label>
                  <Select value={filters.bedrooms} onValueChange={(v) => setFilters({...filters, bedrooms: v})}>
                    <SelectTrigger className="mt-2">
                      <SelectValue placeholder="Any" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={null}>Any</SelectItem>
                      <SelectItem value="1">1+</SelectItem>
                      <SelectItem value="2">2+</SelectItem>
                      <SelectItem value="3">3+</SelectItem>
                      <SelectItem value="4">4+</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Furnished</Label>
                  <Select value={filters.furnished} onValueChange={(v) => setFilters({...filters, furnished: v})}>
                    <SelectTrigger className="mt-2">
                      <SelectValue placeholder="Any" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={null}>Any</SelectItem>
                      <SelectItem value="yes">Furnished</SelectItem>
                      <SelectItem value="no">Unfurnished</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Price Range (CFA)</Label>
                  <div className="flex gap-2 mt-2">
                    <Input
                      type="number"
                      placeholder="Min"
                      value={filters.minPrice}
                      onChange={(e) => setFilters({...filters, minPrice: e.target.value})}
                    />
                    <Input
                      type="number"
                      placeholder="Max"
                      value={filters.maxPrice}
                      onChange={(e) => setFilters({...filters, maxPrice: e.target.value})}
                    />
                  </div>
                </div>

                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={() => setFilters({
                    listingType: '',
                    propertyType: '',
                    city: '',
                    town: '',
                    bedrooms: '',
                    minPrice: '',
                    maxPrice: '',
                    furnished: ''
                  })}
                >
                  Reset Filters
                </Button>
              </div>
            </div>
          </div>

          {/* Property Listings */}
          <div className="lg:col-span-3">
            {/* Rental Deals Section */}
            {dealProperties.length > 0 && (
              <div className="mb-16">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold text-slate-800">🟢 Special Rental Offers</h2>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-6">
                  {dealProperties.map(property => (
                    <Link key={property.id} to={createPageUrl('AdDetails') + `?id=${property.id}`}>
                      <div className="bg-white rounded-2xl overflow-hidden shadow-sm border border-emerald-200 hover:shadow-lg transition-all group">
                        <div className="aspect-[4/3] bg-slate-100 relative overflow-hidden">
                          {(property.images?.[0] || property.media?.[0]?.url) ? (
                            <img 
                              src={property.images?.[0] || property.media?.[0]?.url} 
                              alt={property.title} 
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Home className="w-16 h-16 text-slate-300" />
                            </div>
                          )}
                          <div className="absolute top-2 right-2 bg-emerald-600 text-white text-[10px] font-bold px-2 py-1 rounded shadow-sm">
                            🟢 {property.rent_deal_description || 'Special Offer'}
                          </div>
                        </div>
                        <div className="p-4">
                          <h3 className="font-semibold text-slate-800 text-base mb-2 line-clamp-1">
                            {property.title}
                          </h3>
                          <p className="text-xl font-bold text-emerald-600 mb-2">
                            {formatPrice(property.price)}
                            {property.property_rental_period && (
                              <span className="text-xs font-normal text-slate-500">/{property.property_rental_period}</span>
                            )}
                          </p>
                          <div className="flex items-center gap-3 text-xs text-slate-600">
                            {property.property_bedrooms && (
                              <div className="flex items-center gap-1">
                                <Bed className="w-3 h-3" />
                                {property.property_bedrooms}
                              </div>
                            )}
                            {property.property_bathrooms && (
                              <div className="flex items-center gap-1">
                                <Bath className="w-3 h-3" />
                                {property.property_bathrooms}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between mb-6 pt-8 border-t border-slate-200">
              <h2 className="text-xl font-semibold text-slate-800">
                {properties.length} {properties.length === 1 ? 'Property' : 'Properties'} Found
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
            ) : properties.length === 0 ? (
              <div className="bg-white rounded-2xl p-12 text-center border border-slate-100">
                <Home className="w-16 h-16 mx-auto mb-4 text-slate-300" />
                <h3 className="text-lg font-semibold text-slate-800 mb-2">No properties found</h3>
                <p className="text-slate-600 mb-6">Try adjusting your filters</p>
                <Link to={createPageUrl('PostAd') + '?category=property'}>
                  <Button>Post Your Property</Button>
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-6">
                {properties.map(property => (
                  <Link key={property.id} to={createPageUrl('AdDetails') + `?id=${property.id}`}>
                    <div className="bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-100 hover:shadow-lg transition-all group">
                      {/* Image */}
                      <div className="aspect-[4/3] bg-slate-100 relative overflow-hidden">
                        {(property.images?.[0] || property.media?.[0]?.url) ? (
                          <img 
                            src={property.images?.[0] || property.media?.[0]?.url} 
                            alt={property.title} 
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Home className="w-16 h-16 text-slate-300" />
                          </div>
                        )}
                        
                        {/* Badges */}
                        <div className="absolute top-3 left-3 flex flex-col gap-2">
                          {property.property_listing_type === 'sale' && (
                            <Badge className="bg-blue-500 text-white">For Sale</Badge>
                          )}
                          {property.property_listing_type === 'rent' && (
                            <Badge className="bg-green-500 text-white">For Rent</Badge>
                          )}
                          {property.property_listing_type === 'short-term' && (
                            <Badge className="bg-purple-500 text-white">Short-term</Badge>
                          )}
                          {property.is_featured && (
                            <Badge className="bg-orange-500 text-white">Featured</Badge>
                          )}
                          {property.is_urgent && (
                            <Badge className="bg-red-500 text-white animate-pulse">
                              <Zap className="w-3 h-3 mr-1" />
                              Urgent
                            </Badge>
                          )}
                        </div>
                      </div>

                      {/* Details */}
                      <div className="p-4">
                        <h3 className="font-semibold text-slate-800 text-lg mb-2 line-clamp-1 group-hover:text-emerald-600 transition-colors">
                          {property.title}
                        </h3>
                        
                        <p className="text-2xl font-bold text-emerald-600 mb-3">
                          {formatPrice(property.price)}
                          {property.property_rental_period && (
                            <span className="text-sm font-normal text-slate-500">/{property.property_rental_period}</span>
                          )}
                        </p>

                        {/* Property Features */}
                        <div className="flex items-center gap-4 text-sm text-slate-600 mb-3">
                          {property.property_bedrooms && (
                            <div className="flex items-center gap-1">
                              <Bed className="w-4 h-4" />
                              {property.property_bedrooms}
                            </div>
                          )}
                          {property.property_bathrooms && (
                            <div className="flex items-center gap-1">
                              <Bath className="w-4 h-4" />
                              {property.property_bathrooms}
                            </div>
                          )}
                          {property.property_size && (
                            <div className="flex items-center gap-1">
                              <Maximize className="w-4 h-4" />
                              {property.property_size}m²
                            </div>
                          )}
                        </div>

                        {/* Location */}
                        <div className="flex items-center gap-1 text-sm text-slate-500 mb-2">
                          <MapPin className="w-4 h-4" />
                          {property.quarter && `${property.quarter}, `}{property.city}
                        </div>

                        {/* Available Date */}
                        {property.property_available_from && (
                          <div className="flex items-center gap-1 text-sm text-slate-500">
                            <Calendar className="w-4 h-4" />
                            Available from {new Date(property.property_available_from).toLocaleDateString()}
                          </div>
                        )}

                        {/* Tags */}
                        <div className="flex flex-wrap gap-2 mt-3">
                          {property.property_furnished && (
                            <Badge variant="secondary" className="text-xs">Furnished</Badge>
                          )}
                          {property.property_utilities_included && (
                            <Badge variant="secondary" className="text-xs">Utilities Included</Badge>
                          )}
                          {property.property_type && (
                            <Badge variant="secondary" className="text-xs capitalize">{property.property_type}</Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}