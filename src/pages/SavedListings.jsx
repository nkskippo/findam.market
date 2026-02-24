import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bookmark, Trash2, Loader2, Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ProductCard from '@/components/home/ProductCard';
import PropertyCard from '@/components/home/PropertyCard';
import JobCard from '@/components/home/JobCard';
import { toast } from 'sonner';

export default function SavedListings() {
  const [user, setUser] = useState(null);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const u = await base44.auth.me();
      setUser(u);
    } catch (e) {
      base44.auth.redirectToLogin(createPageUrl('SavedListings'));
    }
  };

  const { data: savedAds = [], isLoading } = useQuery({
    queryKey: ['user-saved-ads', user?.id],
    queryFn: async () => {
      const saves = await base44.entities.SavedAd.filter(
        { user_id: user.id }, 
        '-created_date'
      );
      
      // Fetch full ad details for each saved ad
      const adsPromises = saves.map(save => 
        base44.entities.Ad.filter({ id: save.ad_id })
          .then(ads => ads[0])
          .catch(() => null)
      );
      
      const ads = await Promise.all(adsPromises);
      return ads.filter(ad => ad !== null && ad.status === 'active');
    },
    enabled: !!user?.id
  });

  const unsaveMutation = useMutation({
    mutationFn: async (adId) => {
      const saves = await base44.entities.SavedAd.filter({
        user_id: user.id,
        ad_id: adId
      });
      if (saves.length > 0) {
        await base44.entities.SavedAd.delete(saves[0].id);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-saved-ads'] });
      toast.success('Removed from saved');
    }
  });

  if (!user) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <Loader2 className="w-8 h-8 animate-spin mx-auto text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-2xl md:text-3xl font-bold text-slate-800 mb-2">
          <Heart className="w-8 h-8 inline-block mr-2 text-pink-600" />
          Saved Listings
        </h1>
        <p className="text-slate-600">
          {savedAds.length} {savedAds.length === 1 ? 'item' : 'items'} saved
        </p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="aspect-square bg-slate-200 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : savedAds.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-slate-200">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-pink-50 flex items-center justify-center">
            <Heart className="w-8 h-8 text-pink-300" />
          </div>
          <h3 className="text-lg font-medium text-slate-800 mb-2">No saved listings yet</h3>
          <p className="text-slate-500 mb-6">
            Browse ads and tap the heart icon to save your favorites
          </p>
          <Link to={createPageUrl('Listings')}>
            <Button className="bg-emerald-600 hover:bg-emerald-700">
              Browse Listings
            </Button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {savedAds.map((ad) => (
            <div key={ad.id} className="relative group">
              {ad.listing_type === 'job' ? (
                <JobCard ad={ad} />
              ) : ad.listing_type === 'rent' ? (
                <PropertyCard ad={ad} />
              ) : (
                <ProductCard ad={ad} />
              )}
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  unsaveMutation.mutate(ad.id);
                }}
                className="absolute top-2 right-2 p-2 bg-white rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity z-10"
              >
                <Trash2 className="w-4 h-4 text-red-600" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}