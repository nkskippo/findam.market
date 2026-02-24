import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { 
  Users, Shield, Zap, Heart, MapPin, Target,
  CheckCircle, ArrowRight, Mail 
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/components/language/LanguageProvider';
import SEOHead from '@/components/seo/SEOHead';

export default function About() {
  const { t } = useLanguage();

  const values = [
    {
      icon: Users,
      title: t('communityFirst'),
      description: t('communityFirstDesc')
    },
    {
      icon: Shield,
      title: t('trustSafety'),
      description: t('trustSafetyDesc')
    },
    {
      icon: Zap,
      title: t('simpleFast'),
      description: t('simpleFastDesc')
    },
    {
      icon: Heart,
      title: t('affordable'),
      description: t('affordableDesc')
    }
  ];

  const stats = [
    { value: '10+', label: t('citiesCovered') },
    { value: '1000+', label: t('activeListings') },
    { value: '500+', label: t('happySellers') },
    { value: '24h', label: t('supportResponse') }
  ];
  return (
    <div>
      <SEOHead
        title="About FindAm - Cameroon's Trusted Online Marketplace"
        description="Learn about FindAm, Cameroon's leading marketplace connecting buyers and sellers. Find out our mission, values, and how we're making commerce easy across Douala, Yaoundé, Bamenda, and all of Cameroon."
        keywords="about FindAm, Cameroon marketplace, trusted classifieds, online marketplace Cameroon, FindAm mission"
      />
      {/* Hero */}
      <section className="bg-gradient-to-br from-emerald-600 to-teal-500 text-white py-20">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h1 className="text-3xl md:text-5xl font-bold mb-6">
            {t('aboutFindAm')}
          </h1>
          <p className="text-xl text-emerald-100 max-w-2xl mx-auto">
            {t('trustedMarketplace')}
          </p>
        </div>
      </section>

      {/* Mission */}
      <section className="max-w-7xl mx-auto px-4 py-16">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div>
            <div className="flex items-center gap-2 text-emerald-600 mb-4">
              <Target className="w-5 h-5" />
              <span className="font-medium">{t('ourMission')}</span>
            </div>
            <h2 className="text-3xl font-bold text-slate-800 mb-6">
              {t('makingCommerceEasy')}
            </h2>
            <p className="text-slate-600 mb-6">
              {t('missionText1')}
            </p>
            <p className="text-slate-600">
              {t('missionText2')}
            </p>
          </div>
          <div className="relative">
            <img
              src="https://images.unsplash.com/photo-1531545514256-b1400bc00f31?w=600"
              alt="Team collaboration"
              className="rounded-2xl shadow-lg"
            />
            <div className="absolute -bottom-6 -left-6 bg-emerald-600 text-white p-6 rounded-2xl shadow-lg">
              <p className="text-3xl font-bold">2024</p>
              <p className="text-emerald-200">{t('foundedIn')}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="bg-slate-50 py-16">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-slate-800 mb-4">{t('ourValues')}</h2>
            <p className="text-slate-600">{t('whatDrivesUs')}</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {values.map((value, index) => (
              <div key={index} className="bg-white rounded-2xl p-6 shadow-sm">
                <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center mb-4">
                  <value.icon className="w-6 h-6 text-emerald-600" />
                </div>
                <h3 className="text-lg font-semibold text-slate-800 mb-2">{value.title}</h3>
                <p className="text-slate-600 text-sm">{value.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="max-w-7xl mx-auto px-4 py-16">
        <div className="bg-gradient-to-r from-emerald-600 to-teal-500 rounded-3xl p-8 md:p-12">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            {stats.map((stat, index) => (
              <div key={index}>
                <p className="text-4xl md:text-5xl font-bold text-white mb-2">{stat.value}</p>
                <p className="text-emerald-200">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Coverage */}
      <section className="max-w-7xl mx-auto px-4 py-16">
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-2 text-emerald-600 mb-4">
            <MapPin className="w-5 h-5" />
            <span className="font-medium">{t('ourCoverage')}</span>
          </div>
          <h2 className="text-3xl font-bold text-slate-800 mb-4">{t('availableAcrossCameroon')}</h2>
          <p className="text-slate-600 max-w-2xl mx-auto">
            {t('coverageDesc')}
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          {['Douala', 'Yaoundé', 'Bamenda', 'Bafoussam', 'Garoua', 'Maroua', 'Ngaoundéré', 'Bertoua', 'Limbe', 'Buea', 'Kribi', 'Kumba'].map((city) => (
            <span 
              key={city} 
              className="px-4 py-2 bg-emerald-50 text-emerald-700 rounded-full text-sm font-medium"
            >
              {city}
            </span>
          ))}
        </div>
      </section>

      {/* Contact Info */}
      <section className="max-w-7xl mx-auto px-4 py-16">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
          <Mail className="w-12 h-12 text-emerald-600 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-slate-800 mb-2">{t('getInTouch')}</h3>
          <p className="text-slate-600 mb-4">{t('haveQuestions')}</p>
          <a 
            href="mailto:admin@findam.market" 
            className="text-emerald-600 hover:text-emerald-700 font-medium inline-flex items-center gap-2"
          >
            admin@findam.market
          </a>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-7xl mx-auto px-4 py-16">
        <div className="bg-slate-900 rounded-3xl p-8 md:p-12 text-center">
          <h2 className="text-2xl md:text-4xl font-bold text-white mb-4">
            {t('readyToGetStarted')}
          </h2>
          <p className="text-slate-400 mb-8 max-w-2xl mx-auto">
            {t('joinThousands')}
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to={createPageUrl('PostAd')}>
              <Button size="lg" className="bg-emerald-600 hover:bg-emerald-700 rounded-full px-8">
                {t('postFreeAd')}
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
            <Link to={createPageUrl('Listings')}>
              <Button size="lg" variant="outline" className="text-white border-white/30 hover:bg-white/10 rounded-full px-8">
                {t('browseListings')}
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}