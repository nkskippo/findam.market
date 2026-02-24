import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Home, Search, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/components/language/LanguageProvider';

export default function NotFound() {
  const { t } = useLanguage();
  const navigate = useNavigate();

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <div className="mb-6">
          <div className="text-9xl font-bold text-emerald-600 mb-4">404</div>
          <h1 className="text-3xl font-bold text-slate-800 mb-3">
            {t('pageNotFound') || 'Page Not Found'}
          </h1>
          <p className="text-slate-600 mb-8">
            {t('pageNotFoundDesc') || 'The page you are looking for does not exist or has been moved.'}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button
            onClick={() => navigate(-1)}
            variant="outline"
            className="gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            {t('goBack') || 'Go Back'}
          </Button>
          <Link to={createPageUrl('Home')}>
            <Button className="bg-emerald-600 hover:bg-emerald-700 gap-2 w-full">
              <Home className="w-4 h-4" />
              {t('goHome') || 'Go to Home'}
            </Button>
          </Link>
          <Link to={createPageUrl('Listings')}>
            <Button variant="outline" className="gap-2 w-full">
              <Search className="w-4 h-4" />
              {t('browseAds') || 'Browse Ads'}
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}