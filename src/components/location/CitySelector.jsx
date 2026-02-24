import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MapPin } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { getCities } from '@/components/utils/locationData';

export default function CitySelector({ onCitySelect }) {
  const [open, setOpen] = useState(false);
  const [selectedCity, setSelectedCity] = useState('');
  const cities = getCities();

  useEffect(() => {
    // Check if city is already stored
    const storedCity = localStorage.getItem('userCity');
    if (!storedCity) {
      // Show popup on first visit
      setOpen(true);
    } else {
      onCitySelect?.(storedCity);
    }
  }, []);

  const handleSave = async () => {
    if (!selectedCity) return;

    // Save to localStorage
    localStorage.setItem('userCity', selectedCity);

    // If user is logged in, save to profile
    try {
      const user = await base44.auth.me();
      if (user) {
        await base44.auth.updateMe({ preferred_city: selectedCity });
      }
    } catch (e) {
      // User not logged in, that's fine
    }

    onCitySelect?.(selectedCity);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-emerald-600" />
            Select Your City
          </DialogTitle>
          <DialogDescription>
            Choose your city to see listings near you first
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <Select value={selectedCity} onValueChange={setSelectedCity}>
            <SelectTrigger>
              <SelectValue placeholder="Select a city" />
            </SelectTrigger>
            <SelectContent>
              {cities.map((city) => (
                <SelectItem key={city} value={city}>
                  {city}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button 
            onClick={handleSave} 
            className="w-full bg-emerald-600 hover:bg-emerald-700"
            disabled={!selectedCity}
          >
            Save & Continue
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}