import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, Plus, Trash2, Bell, BellOff, Edit } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { toast } from 'sonner';

const cities = ['All Cities', 'Douala', 'Yaoundé', 'Bamenda', 'Bafoussam', 'Garoua', 'Maroua'];
const categories = [
  { value: '', label: 'All Categories' },
  { value: 'property', label: '🏠 Property' },
  { value: 'services', label: '🧑‍🔧 Services' },
  { value: 'jobs', label: '💼 Jobs' },
  { value: 'cosmetics', label: '💄 Cosmetics' }
];

export default function SavedSearches() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [showDialog, setShowDialog] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    category: '',
    city: '',
    min_price: '',
    max_price: '',
    keywords: '',
    notify: true
  });

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const u = await base44.auth.me();
      setUser(u);
    } catch (e) {
      base44.auth.redirectToLogin();
    }
  };

  const { data: savedSearches = [] } = useQuery({
    queryKey: ['saved-searches', user?.id],
    queryFn: () => base44.entities.SavedSearch.filter({ user_id: user.id }, '-created_date'),
    enabled: !!user
  });

  const createSearchMutation = useMutation({
    mutationFn: (data) => base44.entities.SavedSearch.create({
      ...data,
      user_id: user.id,
      last_checked: new Date().toISOString()
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saved-searches'] });
      setShowDialog(false);
      setFormData({
        name: '',
        category: '',
        city: '',
        min_price: '',
        max_price: '',
        keywords: '',
        notify: true
      });
      toast.success('Search saved! You\'ll be notified of new matches.');
    }
  });

  const toggleNotificationMutation = useMutation({
    mutationFn: ({ id, notify }) => base44.entities.SavedSearch.update(id, { notify }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saved-searches'] });
    }
  });

  const deleteSearchMutation = useMutation({
    mutationFn: (id) => base44.entities.SavedSearch.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saved-searches'] });
      toast.success('Saved search deleted');
    }
  });

  const buildSearchUrl = (search) => {
    const params = new URLSearchParams();
    if (search.category) params.set('category', search.category);
    if (search.city) params.set('city', search.city);
    if (search.keywords) params.set('q', search.keywords);
    return createPageUrl('Listings') + '?' + params.toString();
  };

  if (!user) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <div className="animate-spin w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full mx-auto" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Saved Searches</h1>
          <p className="text-slate-600">Get notified when new ads match your criteria</p>
        </div>
        <Button
          onClick={() => setShowDialog(true)}
          className="bg-emerald-600 hover:bg-emerald-700"
        >
          <Plus className="w-4 h-4 mr-2" />
          New Search
        </Button>
      </div>

      {savedSearches.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-slate-100">
          <Search className="w-16 h-16 mx-auto mb-4 text-slate-300" />
          <h3 className="text-lg font-medium text-slate-800 mb-2">No saved searches yet</h3>
          <p className="text-slate-500 mb-6">Create a saved search to get notified of new matching ads</p>
          <Button onClick={() => setShowDialog(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Create Your First Search
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {savedSearches.map((search) => (
            <div key={search.id} className="bg-white rounded-2xl border border-slate-100 p-6 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <h3 className="font-semibold text-slate-800 mb-2">{search.name}</h3>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {search.category && (
                      <Badge variant="secondary">{categories.find(c => c.value === search.category)?.label}</Badge>
                    )}
                    {search.city && (
                      <Badge variant="secondary">{search.city}</Badge>
                    )}
                    {search.keywords && (
                      <Badge variant="secondary">"{search.keywords}"</Badge>
                    )}
                    {(search.min_price || search.max_price) && (
                      <Badge variant="secondary">
                        {search.min_price && `${search.min_price} CFA`}
                        {search.min_price && search.max_price && ' - '}
                        {search.max_price && `${search.max_price} CFA`}
                      </Badge>
                    )}
                  </div>
                  <Button
                    variant="link"
                    className="p-0 h-auto text-emerald-600"
                    onClick={() => navigate(buildSearchUrl(search))}
                  >
                    View matching ads →
                  </Button>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => toggleNotificationMutation.mutate({
                      id: search.id,
                      notify: !search.notify
                    })}
                    className={search.notify ? 'text-emerald-600' : 'text-slate-400'}
                  >
                    {search.notify ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => deleteSearchMutation.mutate(search.id)}
                    className="text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Save Search</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="name">Search Name</Label>
              <Input
                id="name"
                placeholder="e.g., Apartments in Douala"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                className="mt-2"
              />
            </div>
            <div>
              <Label htmlFor="category">Category</Label>
              <Select value={formData.category} onValueChange={(val) => setFormData(prev => ({ ...prev, category: val }))}>
                <SelectTrigger className="mt-2">
                  <SelectValue placeholder="Any category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="city">City</Label>
              <Select value={formData.city} onValueChange={(val) => setFormData(prev => ({ ...prev, city: val }))}>
                <SelectTrigger className="mt-2">
                  <SelectValue placeholder="Any city" />
                </SelectTrigger>
                <SelectContent>
                  {cities.map((city) => (
                    <SelectItem key={city} value={city}>{city}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="keywords">Keywords</Label>
              <Input
                id="keywords"
                placeholder="Optional keywords"
                value={formData.keywords}
                onChange={(e) => setFormData(prev => ({ ...prev, keywords: e.target.value }))}
                className="mt-2"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="min_price">Min Price (CFA)</Label>
                <Input
                  id="min_price"
                  type="number"
                  value={formData.min_price}
                  onChange={(e) => setFormData(prev => ({ ...prev, min_price: e.target.value }))}
                  className="mt-2"
                />
              </div>
              <div>
                <Label htmlFor="max_price">Max Price (CFA)</Label>
                <Input
                  id="max_price"
                  type="number"
                  value={formData.max_price}
                  onChange={(e) => setFormData(prev => ({ ...prev, max_price: e.target.value }))}
                  className="mt-2"
                />
              </div>
            </div>
            <Button
              onClick={() => createSearchMutation.mutate(formData)}
              disabled={!formData.name || createSearchMutation.isPending}
              className="w-full"
            >
              Save Search
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}