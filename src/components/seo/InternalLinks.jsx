import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import StructuredData from '@/components/seo/StructuredData';

export default function InternalLinks() {
  const currentUrl = typeof window !== 'undefined' ? window.location.pathname : '';
  
  // Breadcrumb data based on current page
  const breadcrumbData = {
    items: [
      { name: "Home", url: "https://findam.market" },
      { name: "Browse Listings", url: "https://findam.market/Listings" }
    ]
  };

  return (
    <>
      <StructuredData type="breadcrumb" data={breadcrumbData} />
      
      <section className="max-w-7xl mx-auto px-4 py-16 bg-slate-50 dark:bg-slate-800 rounded-3xl">
        <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-8 text-center">
          Explore Cameroon's Marketplace
        </h2>
        
        <div className="grid md:grid-cols-4 gap-6">
          {/* Popular Cities */}
          <div>
            <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-4">🌍 Popular Cities</h3>
            <ul className="space-y-2 text-sm">
              <li><a href={createPageUrl('CityListings') + '?city=Douala'} className="text-emerald-600 hover:underline">Buy, Sell, Rent Houses & Find Jobs in Douala</a></li>
              <li><a href={createPageUrl('CityListings') + '?city=Yaoundé'} className="text-emerald-600 hover:underline">Buy, Sell & Rent Property in Yaoundé</a></li>
              <li><a href={createPageUrl('CityListings') + '?city=Bamenda'} className="text-emerald-600 hover:underline">Marketplace & Classifieds in Bamenda</a></li>
              <li><a href={createPageUrl('CityListings') + '?city=Buea'} className="text-emerald-600 hover:underline">Buy & Sell in Buea, Cameroon</a></li>
              <li><a href={createPageUrl('CityListings') + '?city=Limbe'} className="text-emerald-600 hover:underline">Find Jobs & Houses in Limbe</a></li>
              <li><a href={createPageUrl('CityListings') + '?city=Bafoussam'} className="text-emerald-600 hover:underline">Bafoussam Online Marketplace</a></li>
            </ul>
          </div>

          {/* Real Estate & Property */}
          <div>
            <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-4">🏠 Real Estate</h3>
            <ul className="space-y-2 text-sm">
              <li><a href={createPageUrl('Listings') + '?listing_type=rent&city=Douala'} className="text-emerald-600 hover:underline">Apartments for Rent in Douala</a></li>
              <li><a href={createPageUrl('Listings') + '?listing_type=rent&city=Yaoundé'} className="text-emerald-600 hover:underline">Cheap Houses in Yaoundé</a></li>
              <li><a href={createPageUrl('Listings') + '?listing_type=rent&city=Buea'} className="text-emerald-600 hover:underline">Student Rooms for Rent in Buea</a></li>
              <li><a href={createPageUrl('Listings') + '?listing_type=rent&city=Bamenda'} className="text-emerald-600 hover:underline">Land for Sale in Bamenda</a></li>
              <li><a href={createPageUrl('Listings') + '?listing_type=rent&city=Limbe'} className="text-emerald-600 hover:underline">Beach Houses in Limbe</a></li>
              <li><a href={createPageUrl('Properties')} className="text-emerald-600 hover:underline">All Property Listings in Cameroon</a></li>
            </ul>
          </div>

          {/* Jobs */}
          <div>
            <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-4">💼 Jobs & Careers</h3>
            <ul className="space-y-2 text-sm">
              <li><a href={createPageUrl('Listings') + '?listing_type=job&city=Douala'} className="text-emerald-600 hover:underline">IT Jobs in Douala</a></li>
              <li><a href={createPageUrl('Listings') + '?listing_type=job&city=Yaoundé'} className="text-emerald-600 hover:underline">Driver Jobs in Yaoundé</a></li>
              <li><a href={createPageUrl('Listings') + '?listing_type=job&city=Limbe'} className="text-emerald-600 hover:underline">Hotel Jobs in Limbe</a></li>
              <li><a href={createPageUrl('Listings') + '?listing_type=job&city=Bamenda'} className="text-emerald-600 hover:underline">Teaching Jobs in Bamenda</a></li>
              <li><a href={createPageUrl('Listings') + '?listing_type=job'} className="text-emerald-600 hover:underline">Remote Jobs in Cameroon</a></li>
              <li><a href={createPageUrl('Jobs')} className="text-emerald-600 hover:underline">All Jobs in Cameroon</a></li>
            </ul>
          </div>

          {/* Electronics & Products */}
          <div>
            <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-4">📱 Products</h3>
            <ul className="space-y-2 text-sm">
              <li><a href={createPageUrl('Listings') + '?listing_type=sale&category=electronics&city=Douala'} className="text-emerald-600 hover:underline">iPhones for Sale in Douala</a></li>
              <li><a href={createPageUrl('Listings') + '?listing_type=sale&category=electronics&city=Yaoundé'} className="text-emerald-600 hover:underline">Used Laptops in Yaoundé</a></li>
              <li><a href={createPageUrl('Listings') + '?listing_type=sale&category=vehicles&city=Douala'} className="text-emerald-600 hover:underline">Cars for Sale in Douala</a></li>
              <li><a href={createPageUrl('Listings') + '?listing_type=sale&category=fashion'} className="text-emerald-600 hover:underline">Fashion & Clothing in Cameroon</a></li>
              <li><a href={createPageUrl('Listings') + '?listing_type=sale&category=furniture'} className="text-emerald-600 hover:underline">Furniture & Home Decor</a></li>
              <li><a href={createPageUrl('Vehicles')} className="text-emerald-600 hover:underline">All Vehicles for Sale</a></li>
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}