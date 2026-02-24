import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { MapPin, TrendingUp, Building, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import AdCard from '@/components/ads/AdCard';
import SearchBar from '@/components/ads/SearchBar';
import SEOHead from '@/components/seo/SEOHead';
import { Link } from 'react-router-dom';

const cityData = {
  'Douala': {
    description: 'Cameroon\'s economic capital and largest city',
    population: '3.7M+',
    topCategories: ['property', 'jobs', 'vehicles']
  },
  'Yaoundé': {
    description: 'The political capital of Cameroon',
    population: '4M+',
    topCategories: ['property', 'jobs', 'services']
  },
  'Bamenda': {
    description: 'Capital of the Northwest Region',
    population: '2M+',
    topCategories: ['property', 'services', 'cosmetics']
  },
  'Buea': {
    description: 'University town at the foot of Mount Cameroon',
    population: '300K+',
    topCategories: ['property', 'services', 'electronics']
  },
  'Limbe': {
    description: 'Beautiful coastal city with beaches',
    population: '100K+',
    topCategories: ['property', 'services', 'cosmetics']
  },
  'Bafoussam': {
    description: 'Capital of the West Region',
    population: '1M+',
    topCategories: ['property', 'services', 'jobs']
  }
};

const categoryEmojis = {
  property: '🏠',
  services: '🧑‍🔧',
  jobs: '💼',
  cosmetics: '💄',
  vehicles: '🚗',
  electronics: '📱',
  fashion: '👗'
};

export default function CityListings() {
  const navigate = useNavigate();
  const urlParams = new URLSearchParams(window.location.search);
  const city = urlParams.get('city') || 'Douala';
  
  const cityInfo = cityData[city] || cityData['Douala'];

  const { data: ads = [], isLoading } = useQuery({
    queryKey: ['city-ads', city],
    queryFn: () => base44.entities.Ad.filter({ city, status: 'active' }, '-created_date', 50)
  });

  const { data: stats } = useQuery({
    queryKey: ['city-stats', city],
    queryFn: async () => {
      const allAds = await base44.entities.Ad.filter({ city, status: 'active' });
      return {
        total: allAds.length,
        byCategory: cityInfo.topCategories.reduce((acc, cat) => {
          acc[cat] = allAds.filter(a => a.category === cat).length;
          return acc;
        }, {})
      };
    }
  });

  const seoTitle = `Buy & Sell in ${city} - FindAm Cameroon Marketplace`;
  const seoDescription = `Find houses, jobs, services, and products in ${city}, Cameroon. ${cityInfo.description}. Free local classifieds marketplace with ${stats?.total || 'thousands of'} listings.`;
  const seoKeywords = `${city} marketplace, buy sell ${city}, houses for rent ${city}, jobs in ${city}, ${city} classifieds, ${city} Cameroon`;

  return (
    <div>
      <SEOHead
        title={seoTitle}
        description={seoDescription}
        keywords={seoKeywords}
        structuredData={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          "name": seoTitle,
          "description": seoDescription,
          "breadcrumb": {
            "@type": "BreadcrumbList",
            "itemListElement": [
              { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://findam.market" },
              { "@type": "ListItem", "position": 2, "name": city, "item": `https://findam.market/CityListings?city=${city}` }
            ]
          }
        }}
      />

      {/* Hero Section */}
      <section className="bg-gradient-to-br from-emerald-600 to-teal-500 text-white py-16">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-8">
            <h1 className="text-3xl md:text-5xl font-bold mb-4">
              Buy & Sell in {city}
            </h1>
            <p className="text-emerald-100 text-lg mb-2">{cityInfo.description}</p>
            <div className="flex items-center justify-center gap-6 text-sm">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4" />
                <span>{cityInfo.population} people</span>
              </div>
              <div className="flex items-center gap-2">
                <Building className="w-4 h-4" />
                <span>{stats?.total || 0} active listings</span>
              </div>
            </div>
          </div>
          
          <SearchBar variant="default" initialCity={city} />
        </div>
      </section>

      {/* Quick Stats */}
      <section className="max-w-7xl mx-auto px-4 -mt-8 mb-12">
        <div className="grid grid-cols-3 gap-4">
          {cityInfo.topCategories.map(cat => (
            <Link 
              key={cat}
              to={createPageUrl('Listings') + `?city=${city}&category=${cat}`}
              className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow text-center"
            >
              <div className="text-4xl mb-2">{categoryEmojis[cat]}</div>
              <div className="font-semibold text-slate-800 capitalize">{cat}</div>
              <div className="text-sm text-slate-500">{stats?.byCategory[cat] || 0} ads</div>
            </Link>
          ))}
        </div>
      </section>

      {/* Latest Ads */}
      <section className="max-w-7xl mx-auto px-4 py-8">
        <h2 className="text-2xl font-bold text-slate-800 mb-6">
          Latest in {city}
        </h2>
        
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array(8).fill(0).map((_, i) => (
              <div key={i} className="bg-white rounded-2xl h-80 animate-pulse" />
            ))}
          </div>
        ) : ads.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {ads.map(ad => (
              <AdCard key={ad.id} ad={ad} />
            ))}
          </div>
        ) : (
          <div className="text-center py-20 bg-slate-50 rounded-2xl">
            <p className="text-slate-500 mb-4">No ads in {city} yet</p>
            <Link to={createPageUrl('PostAd')}>
              <Button>Post the First Ad</Button>
            </Link>
          </div>
        )}
      </section>

      {/* Other Cities */}
      <section className="max-w-7xl mx-auto px-4 py-16 bg-slate-50 -mx-4 px-4 md:mx-0 md:rounded-3xl">
        <h2 className="text-2xl font-bold text-slate-800 mb-6 text-center">
          Browse Other Cities
        </h2>
        <div className="flex flex-wrap justify-center gap-3">
          {Object.keys(cityData).filter(c => c !== city).map(c => (
            <Link 
              key={c}
              to={createPageUrl('CityListings') + `?city=${c}`}
              className="px-6 py-3 bg-white rounded-full hover:bg-emerald-50 hover:text-emerald-600 transition-colors border border-slate-200"
            >
              <MapPin className="w-4 h-4 inline mr-2" />
              {c}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}