import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { X, MapPin, Phone, MessageCircle, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';

const formatPrice = (price) => {
  if (!price) return 'Contact for price';
  return new Intl.NumberFormat('fr-CM').format(price) + ' CFA';
};

export default function AdQuickView({ ad, open, onOpenChange }) {
  const { data: seller } = useQuery({
    queryKey: ['user', ad?.seller_id],
    queryFn: () => base44.entities.User.get(ad.seller_id),
    enabled: !!ad?.seller_id
  });

  if (!ad) return null;

  const handleWhatsApp = () => {
    const message = encodeURIComponent(`Hi, I'm interested in: ${ad.title}`);
    window.open(`https://wa.me/${ad.whatsapp}?text=${message}`, '_blank');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">{ad.title}</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Image Gallery */}
          {ad.images && ad.images.length > 0 && (
            <div className="grid grid-cols-2 gap-2">
              {ad.images.slice(0, 4).map((img, idx) => (
                <div key={idx} className={`${idx === 0 ? 'col-span-2' : ''} rounded-lg overflow-hidden bg-slate-100`}>
                  <img 
                    src={img} 
                    alt="" 
                    className="w-full h-48 object-cover"
                  />
                </div>
              ))}
            </div>
          )}

          {/* Price & Location */}
          <div className="flex items-center justify-between">
            <div>
              <p className="text-3xl font-bold text-emerald-600">{formatPrice(ad.price)}</p>
              {ad.price_negotiable && (
                <Badge variant="outline" className="mt-2">Negotiable</Badge>
              )}
            </div>
            <div className="text-right">
              <div className="flex items-center gap-2 text-slate-600">
                <MapPin className="w-4 h-4" />
                <span className="text-sm">{ad.city}</span>
              </div>
              {ad.town && (
                <p className="text-sm text-slate-500">{ad.town}, {ad.quarter}</p>
              )}
            </div>
          </div>

          {/* Badges */}
          <div className="flex flex-wrap gap-2">
            {ad.is_featured && (
              <Badge className="bg-orange-100 text-orange-700">⭐ Featured</Badge>
            )}
            {ad.is_urgent && (
              <Badge className="bg-red-100 text-red-700">🔥 Urgent</Badge>
            )}
            <Badge variant="outline" className="capitalize">{ad.category}</Badge>
            {ad.views > 0 && (
              <Badge variant="outline" className="flex items-center gap-1">
                <Eye className="w-3 h-3" />
                {ad.views} views
              </Badge>
            )}
          </div>

          {/* Description */}
          <div>
            <h3 className="font-semibold text-slate-800 mb-2">Description</h3>
            <p className="text-slate-600 whitespace-pre-wrap line-clamp-6">{ad.description}</p>
          </div>

          {/* Seller Info */}
          {seller && (
            <div className="bg-slate-50 rounded-lg p-4">
              <h3 className="font-semibold text-slate-800 mb-2">Seller Information</h3>
              <p className="text-slate-700">{seller.full_name}</p>
              {seller.is_verified && (
                <Badge className="mt-2 bg-blue-100 text-blue-700">✓ Verified</Badge>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-3">
            <Button
              onClick={handleWhatsApp}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              <MessageCircle className="w-4 h-4 mr-2" />
              WhatsApp
            </Button>
            {ad.phone && (
              <Button
                variant="outline"
                onClick={() => window.open(`tel:${ad.phone}`)}
              >
                <Phone className="w-4 h-4 mr-2" />
                Call
              </Button>
            )}
          </div>

          {/* View Full Details */}
          <Link to={createPageUrl('AdDetails') + `?id=${ad.id}`}>
            <Button variant="outline" className="w-full">
              View Full Details
            </Button>
          </Link>
        </div>
      </DialogContent>
    </Dialog>
  );
}