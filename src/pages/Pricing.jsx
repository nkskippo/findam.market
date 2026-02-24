import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Check, Star, Zap, Building, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/components/language/LanguageProvider';
import SEOHead from '@/components/seo/SEOHead';

export default function Pricing() {
  const { t } = useLanguage();

  const plans = [
    {
      id: 'free',
      name: t('free'),
      price: 0,
      duration: t('days7'),
      description: t('perfectForOccasional'),
      features: [
        t('postOneAd'),
        t('basicVisibility'),
        `7 ${t('days')} ${t('listingDuration')}`,
        t('whatsappButton'),
        t('standardSupport')
      ],
      icon: Check,
      color: 'border-slate-200',
      buttonVariant: 'outline'
    },
    {
      id: 'standard',
      name: t('standard'),
      price: 500,
      duration: t('days14'),
      description: t('forRegularSellers'),
      features: [
        t('postOneAd'),
        t('extendedVisibility'),
        `14 ${t('days')} ${t('listingDuration')}`,
        t('whatsappButton'),
        t('prioritySupport'),
        t('editAnytime')
      ],
      icon: Zap,
      color: 'border-blue-200 bg-blue-50/50',
      buttonVariant: 'outline'
    },
    {
      id: 'featured',
      name: t('featured'),
      price: 2000,
      duration: t('days30'),
      description: t('maximumExposure'),
      features: [
        t('postOneAd'),
        t('topPlacement'),
        t('featuredBadge'),
        `30 ${t('days')} ${t('listingDuration')}`,
        t('whatsappButton'),
        t('premiumSupport'),
        t('analyticsDashboard'),
        t('highlightedInSearch')
      ],
      icon: Star,
      color: 'border-orange-300 bg-gradient-to-br from-orange-50 to-amber-50',
      popular: true,
      buttonClass: 'bg-orange-500 hover:bg-orange-600'
    },
    {
      id: 'business',
      name: t('business'),
      price: 5000,
      duration: t('days30'),
      description: t('forProfessionals'),
      features: [
        t('unlimitedAds'),
        t('priorityPlacement'),
        t('verifiedBadge'),
        `30 ${t('days')} ${t('subscription')}`,
        t('whatsappButton'),
        t('vipSupport'),
        t('analyticsDashboard'),
        t('bulkAdManagement'),
        t('accountManager')
      ],
      icon: Building,
      color: 'border-emerald-300 bg-gradient-to-br from-emerald-50 to-teal-50',
      buttonClass: 'bg-emerald-600 hover:bg-emerald-700'
    }
  ];
  return (
    <div className="max-w-7xl mx-auto px-4 py-12 md:py-20">
      <SEOHead
        title="Pricing Plans - Post Free Ads or Upgrade | FindAm Cameroon"
        description="Choose the best plan for your business. Post free ads or upgrade to Featured/Business plans for maximum visibility. MTN Mobile Money & Orange Money accepted."
        keywords="FindAm pricing, ad plans Cameroon, featured ads, business advertising Cameroon, free classifieds"
      />
      {/* Early User Banner */}
      <div className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white p-6 rounded-2xl text-center mb-8">
        <p className="font-bold text-2xl">🎉 All Plans FREE for Early Users!</p>
        <p className="text-emerald-50 mt-2">Choose any plan at no cost - limited time offer</p>
      </div>

      {/* Header */}
      <div className="text-center mb-12">
        <h1 className="text-3xl md:text-4xl font-bold text-slate-800 mb-4">
          {t('simpleTransparentPricing')}
        </h1>
        <p className="text-lg text-slate-600 max-w-2xl mx-auto">
          {t('pricingSubtitle')}
        </p>
      </div>

      {/* Plans grid */}
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
        {plans.map((plan) => (
          <div
            key={plan.id}
            className={`relative rounded-2xl border-2 p-6 transition-all hover:shadow-lg ${plan.color}`}
          >
            {plan.popular && (
              <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                <span className="bg-orange-500 text-white text-xs font-medium px-3 py-1 rounded-full">
                  {t('mostPopular')}
                </span>
              </div>
            )}

            <div className="flex items-center gap-3 mb-4">
              <div className={`p-2 rounded-xl ${
                plan.id === 'featured' ? 'bg-orange-100' :
                plan.id === 'business' ? 'bg-emerald-100' :
                plan.id === 'standard' ? 'bg-blue-100' : 'bg-slate-100'
              }`}>
                <plan.icon className={`w-6 h-6 ${
                  plan.id === 'featured' ? 'text-orange-600' :
                  plan.id === 'business' ? 'text-emerald-600' :
                  plan.id === 'standard' ? 'text-blue-600' : 'text-slate-600'
                }`} />
              </div>
              <div>
                <h3 className="font-semibold text-slate-800">{plan.name}</h3>
                <p className="text-sm text-slate-500">{plan.duration}</p>
              </div>
            </div>

            <div className="mb-4">
              <span className="text-4xl font-bold text-emerald-600">
                FREE
              </span>
              {plan.price > 0 && (
                <span className="text-slate-400 line-through text-lg ml-2">
                  {plan.price.toLocaleString()} CFA
                </span>
              )}
            </div>

            <p className="text-sm text-slate-600 mb-6">{plan.description}</p>

            <ul className="space-y-3 mb-6">
              {plan.features.map((feature, index) => (
                <li key={index} className="flex items-start gap-2 text-sm">
                  <Check className="w-4 h-4 mt-0.5 text-emerald-500 flex-shrink-0" />
                  <span className="text-slate-600">{feature}</span>
                </li>
              ))}
            </ul>

            <Button 
              onClick={() => window.location.href = createPageUrl('PostAd') + `?plan=${plan.id}`}
              className={`w-full ${plan.buttonClass || ''}`}
              variant={plan.buttonVariant}
            >
              {t('getStarted')}
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        ))}
      </div>

      {/* Payment methods */}
      <div className="mt-16 text-center">
        <h2 className="text-xl font-semibold text-slate-800 mb-4">{t('acceptedPaymentMethods')}</h2>
        <div className="flex justify-center gap-8">
          <div className="flex items-center gap-2 bg-yellow-50 px-6 py-3 rounded-xl">
            <div className="w-10 h-10 bg-yellow-400 rounded-full flex items-center justify-center font-bold text-white">
              MTN
            </div>
            <span className="font-medium">{t('mtnMobileMoney')}</span>
          </div>
          <div className="flex items-center gap-2 bg-orange-50 px-6 py-3 rounded-xl">
            <div className="w-10 h-10 bg-orange-500 rounded-full flex items-center justify-center font-bold text-white">
              OM
            </div>
            <span className="font-medium">{t('orangeMoney')}</span>
          </div>
        </div>
      </div>

      {/* FAQ */}
      <div className="mt-16 max-w-3xl mx-auto">
        <h2 className="text-2xl font-bold text-slate-800 mb-8 text-center">
          {t('faq')}
        </h2>
        <div className="space-y-4">
          {[
            {
              q: t('howToPay'),
              a: t('howToPayAnswer')
            },
            {
              q: t('canUpgrade'),
              a: t('canUpgradeAnswer')
            },
            {
              q: t('whatHappensExpire'),
              a: t('whatHappensExpireAnswer')
            },
            {
              q: t('canRefund'),
              a: t('canRefundAnswer')
            }
          ].map((faq, index) => (
            <div key={index} className="bg-white rounded-xl p-6 border border-slate-100">
              <h3 className="font-semibold text-slate-800 mb-2">{faq.q}</h3>
              <p className="text-slate-600">{faq.a}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}