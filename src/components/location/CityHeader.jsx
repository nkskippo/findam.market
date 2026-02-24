import React, { useState, useEffect } from 'react';
import { MapPin, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';
import { getCities } from '@/components/utils/locationData';
import { base44 } from '@/api/base44Client';

export default function CityHeader({ currentCity, onCityChange, showFilter, filterMode, onFilterChange }) {
  const cities = getCities();

  const handleCityChange = async (city) => {
    localStorage.setItem('userCity', city);
    
    // Update user profile if logged in
    try {
      const user = await base44.auth.me();
      if (user) {
        await base44.auth.updateMe({ preferred_city: city });
      }
    } catch (e) {
      // Not logged in
    }
    
    onCityChange(city);
  };

  return (
    <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-14 md:top-16 z-40">
      <div className="max-w-7xl mx-auto px-4 py-2">
        <div className="flex items-center justify-between gap-4">
          {/* City Selector */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="flex items-center gap-2 h-9">
                <MapPin className="w-4 h-4 text-emerald-600" />
                <span className="font-medium">{currentCity || 'Select City'}</span>
                <ChevronDown className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48">
              <DropdownMenuLabel>Choose Your City</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {cities.map((city) => (
                <DropdownMenuItem 
                  key={city} 
                  onClick={() => handleCityChange(city)}
                  className={currentCity === city ? 'bg-emerald-50 dark:bg-emerald-950' : ''}
                >
                  {city}
                  {currentCity === city && ' ✓'}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Filter Toggle */}
          {showFilter && (
            <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 rounded-lg p-1">
              <Button
                variant={filterMode === 'city' ? 'default' : 'ghost'}
                size="sm"
                className={`h-7 text-xs ${filterMode === 'city' ? 'bg-emerald-600 hover:bg-emerald-700' : ''}`}
                onClick={() => onFilterChange('city')}
              >
                My City
              </Button>
              <Button
                variant={filterMode === 'all' ? 'default' : 'ghost'}
                size="sm"
                className={`h-7 text-xs ${filterMode === 'all' ? 'bg-emerald-600 hover:bg-emerald-700' : ''}`}
                onClick={() => onFilterChange('all')}
              >
                All Cameroon
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}