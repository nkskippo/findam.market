import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, MapPin, ChevronDown, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { createPageUrl } from '@/utils';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import Fuse from 'fuse.js';

const cities = [
  'All Cameroon',
  'Douala',
  'Yaoundé',
  'Bamenda',
  'Bafoussam',
  'Garoua',
  'Maroua',
  'Ngaoundéré',
  'Bertoua',
  'Limbe',
  'Buea',
  'Kribi',
  'Edea',
  'Kumba',
  'Nkongsamba'
];

export default function SearchBar({ 
  initialKeyword = '', 
  initialCity = '', 
  onSearch,
  variant = 'default',
  sector = null // 'sale', 'rent', 'service', 'job', 'kids'
}) {
  const [keyword, setKeyword] = useState(initialKeyword);
  const [city, setCity] = useState(initialCity);
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const suggestionsRef = useRef(null);

  // Dynamic placeholders based on sector
  const placeholders = {
    sale: 'Search products...',
    rent: 'Search properties...',
    service: 'Search services...',
    job: 'Search jobs...',
    kids: 'Search kids items...',
    default: 'What are you looking for?'
  };

  const placeholder = placeholders[sector] || placeholders.default;

  // Fetch ads filtered by sector for autocomplete
  const { data: allAds = [] } = useQuery({
    queryKey: ['ads-autocomplete', sector],
    queryFn: async () => {
      const filter = { status: 'active' };
      if (sector) {
        filter.listing_type = sector;
      }
      const ads = await base44.entities.Ad.filter(filter, '-created_date', 200);
      return ads;
    },
    staleTime: 5 * 60 * 1000 // Cache for 5 minutes
  });

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (suggestionsRef.current && !suggestionsRef.current.contains(event.target) &&
          inputRef.current && !inputRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fuzzy search with autocomplete
  useEffect(() => {
    if (!keyword || keyword.length < 2) {
      setSuggestions([]);
      return;
    }

    if (!allAds || allAds.length === 0) {
      setSuggestions([]);
      return;
    }

    const fuse = new Fuse(allAds, {
      keys: [
        { name: 'title', weight: 0.5 },
        { name: 'description', weight: 0.2 },
        { name: 'category', weight: 0.1 },
        { name: 'city', weight: 0.1 },
        { name: 'quarter', weight: 0.1 }
      ],
      threshold: 0.4,
      distance: 100,
      minMatchCharLength: 2,
      includeScore: true
    });

    const results = fuse.search(keyword);
    const uniqueSuggestions = [];
    const seen = new Set();

    results.slice(0, 8).forEach(result => {
      const title = result.item.title.toLowerCase();
      if (!seen.has(title)) {
        seen.add(title);
        uniqueSuggestions.push({
          title: result.item.title,
          category: result.item.category,
          city: result.item.city,
          id: result.item.id,
          score: result.score
        });
      }
    });

    setSuggestions(uniqueSuggestions);
  }, [keyword]);

  const handleSearch = (e, selectedSuggestion = null) => {
    e?.preventDefault();
    setShowSuggestions(false);
    
    const searchKeyword = selectedSuggestion?.title || keyword;
    const searchCity = city === 'All Cameroon' ? '' : city;
    
    // Track search event
    base44.analytics.track({
      eventName: 'search_performed',
      properties: {
        keyword: searchKeyword || null,
        city: searchCity || null,
        has_keyword: !!searchKeyword,
        has_city: !!searchCity,
        from_suggestion: !!selectedSuggestion
      }
    });
    
    if (onSearch) {
      onSearch({ keyword: searchKeyword, city: searchCity });
    } else {
      const params = new URLSearchParams();
      if (searchKeyword) params.set('q', searchKeyword);
      if (searchCity) params.set('city', searchCity);
      if (sector) params.set('listing_type', sector);
      navigate(createPageUrl('Listings') + `?${params.toString()}`);
    }
  };

  const handleKeyDown = (e) => {
    if (!showSuggestions || suggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => 
        prev < suggestions.length - 1 ? prev + 1 : prev
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => prev > 0 ? prev - 1 : -1);
    } else if (e.key === 'Enter' && selectedIndex >= 0) {
      e.preventDefault();
      handleSearch(e, suggestions[selectedIndex]);
    } else if (e.key === 'Escape') {
      setShowSuggestions(false);
    }
  };

  const handleSuggestionClick = (suggestion) => {
    setKeyword(suggestion.title);
    handleSearch(null, suggestion);
  };

  if (variant === 'compact') {
    return (
      <form onSubmit={handleSearch} className="relative flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 z-10" />
          <Input
            ref={inputRef}
            placeholder={placeholder}
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onKeyDown={handleKeyDown}
            onFocus={() => keyword.length >= 2 && suggestions.length > 0 && setShowSuggestions(true)}
            className="pl-9 h-10 rounded-full border-slate-200"
            autoComplete="off"
          />
          
          {/* Autocomplete suggestions */}
          {showSuggestions && suggestions.length > 0 && (
            <div
              ref={suggestionsRef}
              className="absolute top-full left-0 right-0 mt-2 bg-white border border-slate-200 rounded-xl shadow-lg z-50 max-h-96 overflow-y-auto"
            >
              {suggestions.map((suggestion, index) => (
                <button
                  key={suggestion.id}
                  type="button"
                  onClick={() => handleSuggestionClick(suggestion)}
                  className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors border-b border-slate-100 last:border-0 ${
                    index === selectedIndex ? 'bg-emerald-50' : ''
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-slate-400 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-slate-800 truncate">{suggestion.title}</p>
                      <p className="text-xs text-slate-500">{suggestion.category} • {suggestion.city}</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
        <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700 rounded-full px-6">
          Search
        </Button>
      </form>
    );
  }

  return (
    <form onSubmit={handleSearch} className="bg-white rounded-2xl shadow-lg p-4 md:p-6 relative">
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 z-10" />
          <Input
            ref={inputRef}
            placeholder={placeholder}
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onKeyDown={handleKeyDown}
            onFocus={() => keyword.length >= 2 && suggestions.length > 0 && setShowSuggestions(true)}
            className="pl-12 h-14 text-lg rounded-xl border-slate-200 focus:ring-emerald-500"
            autoComplete="off"
          />
          
          {/* Autocomplete suggestions */}
          {showSuggestions && suggestions.length > 0 && (
            <div
              ref={suggestionsRef}
              className="absolute top-full left-0 right-0 mt-2 bg-white border border-slate-200 rounded-xl shadow-lg z-50 max-h-96 overflow-y-auto"
            >
              {suggestions.map((suggestion, index) => (
                <button
                  key={suggestion.id}
                  type="button"
                  onClick={() => handleSuggestionClick(suggestion)}
                  className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors border-b border-slate-100 last:border-0 ${
                    index === selectedIndex ? 'bg-emerald-50' : ''
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <TrendingUp className="w-5 h-5 text-slate-400 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-slate-800 truncate">{suggestion.title}</p>
                      <p className="text-sm text-slate-500">{suggestion.category} • {suggestion.city}</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
        
        <div className="relative md:w-56">
          <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 z-10 pointer-events-none" />
          <Select value={city} onValueChange={setCity}>
            <SelectTrigger className="pl-12 h-14 text-lg rounded-xl border-slate-200">
              <SelectValue placeholder="All Cameroon" />
            </SelectTrigger>
            <SelectContent>
              {cities.map((c) => (
                <SelectItem key={c} value={c}>{c}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button 
          type="submit" 
          className="h-14 px-8 text-lg bg-emerald-600 hover:bg-emerald-700 rounded-xl"
        >
          <Search className="w-5 h-5 mr-2" />
          Search
        </Button>
      </div>
    </form>
  );
}