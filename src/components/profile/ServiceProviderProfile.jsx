import React from 'react';
import { MessageCircle, MapPin, Briefcase, Share2, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import StickyActionBar from '@/components/mobile/StickyActionBar';

export default function ServiceProviderProfile({ provider, services = [] }) {
  const handleShare = async () => {
    const shareData = {
      title: provider.business_name || provider.full_name,
      text: `Check out ${provider.business_name || provider.full_name}'s services on FindAm`,
      url: window.location.href
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(window.location.href);
        toast.success('Profile link copied!');
      }
    } catch (err) {
      console.error('Share failed:', err);
    }
  };

  const handleWhatsApp = () => {
    const message = `Hello, I found your service on FindAm and I would like more information.`;
    const phone = provider.whatsapp.replace(/\D/g, '');
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank');
  };

  const handleBookAppointment = () => {
    const message = `Hello, I would like to book your service. My preferred date is: ______. My location is: ______. Please confirm your availability.`;
    const phone = provider.whatsapp.replace(/\D/g, '');
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank');
  };

  // Sticky action bar for mobile
  const stickyActions = [
    {
      label: 'Chat on WhatsApp',
      icon: MessageCircle,
      onClick: handleWhatsApp,
      variant: 'default'
    },
    {
      label: 'Book Appointment',
      icon: Calendar,
      onClick: handleBookAppointment,
      variant: 'default'
    }
  ];

  return (
    <div className="min-h-screen bg-slate-50 pb-24 md:pb-0">
      {/* Cover Image */}
      {provider.cover_image && (
        <div className="w-full h-48 md:h-64 bg-gradient-to-br from-purple-500 to-blue-500 overflow-hidden">
          <img 
            src={provider.cover_image} 
            alt="Cover" 
            className="w-full h-full object-cover"
            loading="lazy"
          />
        </div>
      )}
      {!provider.cover_image && (
        <div className="w-full h-48 md:h-64 bg-gradient-to-br from-purple-500 to-blue-500" />
      )}

      <div className="max-w-5xl mx-auto px-4 -mt-16 md:-mt-20 pb-8">
        {/* Profile Header Card */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
            {/* Profile Photo/Logo */}
            <div className="w-24 h-24 md:w-32 md:h-32 rounded-2xl bg-white shadow-xl border-4 border-white overflow-hidden flex-shrink-0">
              {provider.profile_picture || provider.business_logo ? (
                <img 
                  src={provider.profile_picture || provider.business_logo} 
                  alt={provider.business_name || provider.full_name}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-purple-400 to-blue-400 flex items-center justify-center">
                  <Briefcase className="w-12 h-12 text-white" />
                </div>
              )}
            </div>

            {/* Info */}
            <div className="flex-1">
              <h1 className="text-2xl md:text-3xl font-bold text-slate-900 mb-2">
                {provider.business_name || provider.full_name}
              </h1>
              
              <div className="flex flex-wrap items-center gap-4 text-slate-600 mb-3">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-purple-600" />
                  <span className="text-sm font-medium">
                    {provider.service_location || provider.preferred_city || 'Cameroon'}
                  </span>
                </div>
                {provider.service_category && (
                  <div className="flex items-center gap-2">
                    <Briefcase className="w-4 h-4 text-purple-600" />
                    <span className="text-sm font-medium capitalize">
                      {provider.service_category.replace(/_/g, ' ')}
                    </span>
                  </div>
                )}
                {provider.years_experience && (
                  <span className="text-sm text-slate-500">
                    {provider.years_experience} years experience
                  </span>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-3">
                <Button 
                  onClick={handleWhatsApp}
                  className="bg-green-600 hover:bg-green-700 flex-1 md:flex-none"
                >
                  <MessageCircle className="w-4 h-4 mr-2" />
                  Chat on WhatsApp
                </Button>
                <Button 
                  onClick={handleBookAppointment}
                  className="bg-purple-600 hover:bg-purple-700 flex-1 md:flex-none"
                >
                  <Calendar className="w-4 h-4 mr-2" />
                  Book Appointment
                </Button>
                <Button 
                  onClick={handleShare}
                  variant="outline"
                  size="icon"
                  className="border-slate-300"
                >
                  <Share2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Bio/Description Section */}
        {provider.bio && (
          <div className="bg-white rounded-2xl shadow-md p-6 mb-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-3">About</h2>
            <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">
              {provider.bio}
            </p>
          </div>
        )}

        {/* Services Offered */}
        {services.length > 0 && (
          <div className="bg-white rounded-2xl shadow-md p-6 mb-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Services Offered</h2>
            <div className="space-y-3">
              {services.map((service, idx) => (
                <div 
                  key={idx}
                  className="border border-slate-200 rounded-xl p-4 hover:border-purple-300 transition-colors"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <h3 className="font-semibold text-slate-900 mb-1">{service.title}</h3>
                      {service.description && (
                        <p className="text-sm text-slate-600 line-clamp-2">{service.description}</p>
                      )}
                      {service.price && (
                        <p className="text-sm font-semibold text-purple-600 mt-2">
                          From {service.price.toLocaleString()} CFA
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Portfolio Gallery */}
        {provider.portfolio_images && provider.portfolio_images.length > 0 && (
          <div className="bg-white rounded-2xl shadow-md p-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Portfolio</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {provider.portfolio_images.map((image, idx) => (
                <div 
                  key={idx}
                  className="aspect-square rounded-xl overflow-hidden bg-slate-100"
                >
                  <img 
                    src={image} 
                    alt={`Portfolio ${idx + 1}`}
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                    loading="lazy"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Safety Banner */}
        <div className="mt-6 bg-amber-50 border border-amber-200 rounded-xl p-4">
          <p className="text-sm text-amber-800 text-center">
            ⚠️ <strong>Always verify credentials before booking.</strong> Meet in safe public locations. Never pay full amount upfront.
          </p>
        </div>
      </div>

      {/* Sticky Action Bar for Mobile */}
      <StickyActionBar actions={stickyActions} />
    </div>
  );
}