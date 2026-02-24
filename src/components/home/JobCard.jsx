import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { MapPin, Building2, DollarSign, MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { base44 } from '@/api/base44Client';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';

function JobCard({ ad }) {
  const company = ad.job_company_name || 'Company';
  const city = ad.city || ad.town || 'Cameroon';
  const jobType = ad.job_type;
  const dealTag = ad.deal_text || (ad.deal_type && ad.deal_type !== 'discount' ? ad.deal_type.replace(/_/g, ' ').toUpperCase() : '');

  const salaryText = (() => {
    if (ad.job_salary_min && ad.job_salary_max) {
      return `${ad.job_salary_min.toLocaleString()} - ${ad.job_salary_max.toLocaleString()} CFA`;
    }
    if (ad.job_salary_min || ad.job_salary) {
      const v = ad.job_salary_min || ad.job_salary;
      return `${v?.toLocaleString?.() || v} CFA`;
    }
    return '';
  })();

  const trackWhatsAppClick = useMutation({
    mutationFn: async () => base44.entities.Ad.update(ad.id, { 
      whatsapp_clicks: (ad.whatsapp_clicks || 0) + 1 
    })
  });

  const handleApply = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    let phone = ad.whatsapp?.replace(/\D/g, '') || '';
    if (phone.startsWith('00237')) phone = phone.substring(2);
    if (phone.length === 9) phone = '237' + phone;

    if (!phone || phone.length < 11) {
      toast.error("Employer WhatsApp contact not available");
      return;
    }

    const listingUrl = `${window.location.origin}${createPageUrl('AdDetails')}?id=${ad.id}`;
    const message = encodeURIComponent(
      `Hello 👋 I'd like to apply for this job on FindAm:\n\n` +
      `• Position: ${ad.title}\n` +
      `• Company: ${company}\n` +
      `• Location: ${city}\n` +
      (jobType ? `• Type: ${jobType}\n` : '') +
      (salaryText ? `• Salary: ${salaryText}\n` : '') +
      `• Job ID: ${ad.id}\n` +
      `• Link: ${listingUrl}\n\n` +
      `Please share the application requirements. Thank you.`
    );

    try {
      await trackWhatsAppClick.mutateAsync();
    } catch (err) {}

    window.open(`https://wa.me/${phone}?text=${message}`, '_blank');
  };

  return (
    <div className="bg-white rounded-lg border border-slate-200 hover:shadow-lg transition-all group relative flex flex-col">
      <Link to={createPageUrl('AdDetails') + `?id=${ad.id}`} className="p-3 space-y-1 flex-grow">
        {dealTag && (
          <div className="absolute top-1.5 right-1.5 bg-emerald-600 text-white text-[9px] font-bold px-2 py-0.5 rounded-full">
            {dealTag}
          </div>
        )}

        <div className="flex items-center gap-1.5 mb-0.5">
          <div className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0">
            <Building2 className="w-3.5 h-3.5 text-slate-600" />
          </div>
          <span className="text-xs font-semibold text-slate-700 line-clamp-1">
            {company}
          </span>
        </div>
        
        <h3 className="text-xs font-bold text-slate-900 line-clamp-1 group-hover:text-emerald-600">
          {ad.title}
        </h3>
        
        {salaryText && (
          <div className="flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
            <DollarSign className="w-2.5 h-2.5" />
            <span className="line-clamp-1">{salaryText}</span>
          </div>
        )}
        
        <div className="flex items-center gap-1 text-[11px] text-slate-500">
          <MapPin className="w-2.5 h-2.5 flex-shrink-0" />
          <span className="line-clamp-1">{city}</span>
        </div>
      </Link>

      {/* WhatsApp Button */}
      {ad.whatsapp && (
        <div className="px-3 pb-3">
          <button
            onClick={handleApply}
            className="w-full bg-[#25D366] hover:bg-[#20BD5A] text-white text-xs font-semibold py-1.5 rounded flex items-center justify-center gap-1 transition-colors"
          >
            <MessageCircle className="w-3 h-3" />
            Apply
          </button>
        </div>
      )}
    </div>
  );
}

export default React.memo(JobCard);