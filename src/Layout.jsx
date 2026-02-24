import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { 
  Menu, X, Search, Plus, User, LogOut, Home, 
  Grid3X3, Info, Phone, FileText, ChevronDown,
  LayoutDashboard, Shield, Bookmark, MessageSquare, ArrowLeft, Bell, Briefcase, Flag, MapPin, Heart
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import NotificationCenter from '@/components/notifications/NotificationCenter';
import NotificationPermission from '@/components/notifications/NotificationPermission';
import PWAInstaller from '@/components/pwa/PWAInstaller';
import OfflineIndicator from '@/components/pwa/OfflineIndicator';
import VisitorTracker from '@/components/analytics/VisitorTracker';
import ReferralPrompt from '@/components/referral/ReferralPrompt';
import { LanguageProvider, useLanguage } from '@/components/language/LanguageProvider';
import LanguageSwitcher from '@/components/language/LanguageSwitcher';
import { AuthProvider, useAuth } from '@/components/auth/AuthContext';
import WelcomeGuide from '@/components/onboarding/WelcomeGuide';
import HelpButton from '@/components/onboarding/HelpButton';
import TermsAcceptance from '@/components/onboarding/TermsAcceptance';
import DeviceTracker from '@/components/fraud/DeviceTracker';
import PerformanceMonitor from '@/components/monitoring/PerformanceMonitor';
import HealthCheck from '@/components/monitoring/HealthCheck';
import StructuredData from '@/components/seo/StructuredData';
import CitySelector from '@/components/location/CitySelector';
import FeedbackPopup from '@/components/feedback/FeedbackPopup';
import ScoreMilestoneNotification from '@/components/notifications/ScoreMilestone';

import MobileErrorLogger from '@/components/errors/MobileErrorLogger';
import OfflineSync from '@/components/pwa/OfflineSync';
import BottomNav from '@/components/mobile/BottomNav';
import TabNavigator from '@/components/mobile/TabNavigator';
import { ThemeProvider } from '@/components/theme/ThemeProvider';
import ThemeToggle from '@/components/theme/ThemeToggle';
import { motion } from 'framer-motion';
import ScrollToTop from '@/components/navigation/ScrollToTop';
import BackToTopButton from '@/components/mobile/BackToTopButton';

      function LayoutContent({ children, currentPageName }) {
  const { t } = useLanguage();
  const { user, isLoadingAuth, authError, navigateToLogin } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [userCity, setUserCity] = useState(null);
  const navigate = useNavigate();

  const categoryLabels = {
    furniture: `🛋️ ${t('furniture')}`,
    beauty_fragrance: `💄 Beauty & Fragrance`,
    electronics: `📱 ${t('electronics')}`,
    fashion: `👗 ${t('fashion')}`,
    vehicles: `🚗 ${t('vehicles')}`,
    jobs: `💼 ${t('jobs')}`,
    services: `🧑‍🔧 ${t('services')}`,
    real_estate: `🏠 Real Estate`,
    home_living: `🏡 Home & Living`
  };

  useEffect(() => {
    loadUserCity();
  }, [user]);

  // Redirect for protected pages
  useEffect(() => {
    if (authError?.type === 'auth_required') {
      navigateToLogin();
    }
  }, [authError, navigateToLogin]);

  const loadUserCity = async () => {
    const storedCity = localStorage.getItem('userCity');
    if (storedCity) {
      setUserCity(storedCity);
      return;
    }

    if (user?.preferred_city) {
      setUserCity(user.preferred_city);
      localStorage.setItem('userCity', user.preferred_city);
    }
  };

  const handleCitySelect = (city) => {
    setUserCity(city);
  };

  // Track CompleteRegistration when user first logs in
  useEffect(() => {
    if (user) {
      const hasTrackedRegistration = localStorage.getItem(`tiktok_reg_${user.id}`);
      if (!hasTrackedRegistration) {
        import('@/components/tracking/TikTokEvents').then(({ trackCompleteRegistration }) => {
          trackCompleteRegistration(user.email, user.id);
          localStorage.setItem(`tiktok_reg_${user.id}`, 'true');
        });
      }
    }
  }, [user]);

  // Track Google Ads Sign Up conversion
  useEffect(() => {
    if (user && window.gtag) {
      const hasTrackedGoogleSignup = localStorage.getItem(`google_signup_${user.id}`);
      if (!hasTrackedGoogleSignup) {
        window.gtag('event', 'ads_conversion_Sign_up_1', {});
        localStorage.setItem(`google_signup_${user.id}`, 'true');
      }
    }
  }, [user]);

  const handleLogin = () => {
    base44.auth.redirectToLogin(createPageUrl('Dashboard'));
  };

  const handleLogout = () => {
    base44.auth.logout();
  };

  const navLinks = [
    { name: t('home'), page: 'Home', icon: Home },
    { name: 'Properties', page: 'Properties', icon: Home },
    { name: 'Vehicles', page: 'Vehicles', icon: Grid3X3 },
    { name: 'Jobs', page: 'Jobs', icon: Briefcase },
    { name: 'Shops', page: 'ShopsDirectory', icon: Grid3X3 },
    { name: t('blog'), page: 'Blog', icon: FileText }
  ];

  const supportLink = { name: 'Support', page: 'CustomerSupport', icon: MessageSquare };

  const isActive = (page) => currentPageName === page;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 transition-colors">
      <ScrollToTop />
      <OfflineIndicator />

      {/* Header */}
      <header className="sticky top-0 z-50 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 shadow-sm pt-safe">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center justify-between h-14 md:h-16">
            {/* Back Button - Show on non-root pages */}
            {!['Home', 'Messages', 'Dashboard'].includes(currentPageName) && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                  if (isMenuOpen) setIsMenuOpen(false);
                  navigate(-1);
                }}
                className="flex-shrink-0 text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
            )}

            {/* Logo */}
            <Link 
              to={createPageUrl('Home')} 
              onClick={() => isMenuOpen && setIsMenuOpen(false)}
              className="flex items-center gap-2 flex-shrink-0 no-select"
            >
              <img src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/6970bc1cfdbc927d34067d6a/b12caae4e_WhatsAppImage2026-02-14at170445.jpeg" alt="FindAm" className="w-8 h-8 md:w-10 md:h-10 rounded-xl" />
              <span className="text-lg md:text-xl font-bold text-slate-800 dark:text-slate-100">FindAm</span>
            </Link>

            {/* Desktop Nav */}
            <nav className="hidden md:flex items-center gap-1">
              {navLinks.map((link) => (
                <Link
                  key={link.page}
                  to={createPageUrl(link.page)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive(link.page)
                      ? 'bg-emerald-50 text-emerald-600'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {link.name}
                </Link>
              ))}
            </nav>

            {/* Actions */}
            <div className="flex items-center gap-2 md:gap-3">
              <ThemeToggle />
              <LanguageSwitcher />

              <Link to={createPageUrl('PostAd')} className="hidden md:inline-block">
                <Button className="bg-emerald-600 hover:bg-emerald-700 rounded-full h-9">
                  <Plus className="w-4 h-4 mr-2" />
                  {t('postAd')}
                </Button>
              </Link>

              {user && <NotificationCenter user={user} />}

              {user ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="hidden md:flex items-center gap-2 rounded-full h-9 px-2">
                      {user.profile_picture ? (
                        <img
                          src={user.profile_picture}
                          alt={user.full_name}
                          className="w-7 h-7 md:w-8 md:h-8 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-7 h-7 md:w-8 md:h-8 rounded-full bg-emerald-100 flex items-center justify-center">
                          <User className="w-4 h-4 text-emerald-600" />
                        </div>
                      )}
                      <span className="hidden sm:inline text-sm">{user.full_name?.split(' ')[0]}</span>
                      <ChevronDown className="w-3 h-3 md:w-4 md:h-4 text-slate-400" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    <DropdownMenuItem onClick={() => navigate(createPageUrl('UserProfile') + `?id=${user.id}`)}>
                      <User className="w-4 h-4 mr-2" />
                      {t('myProfile')}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate(createPageUrl('EditProfile'))}>
                      <User className="w-4 h-4 mr-2" />
                      {t('editProfile')}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate(createPageUrl('NotificationSettings'))}>
                      <Bell className="w-4 h-4 mr-2" />
                      Notification Settings
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate(createPageUrl('MyAds'))}>
                      <LayoutDashboard className="w-4 h-4 mr-2" />
                      {t('myAds')}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate(createPageUrl('Dashboard'))}>
                      <LayoutDashboard className="w-4 h-4 mr-2" />
                      {t('myDashboard')}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate(createPageUrl('Messages'))}>
                      <MessageSquare className="w-4 h-4 mr-2" />
                      {t('messages')}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate(createPageUrl('SavedListings'))}>
                      <Heart className="w-4 h-4 mr-2" />
                      Saved Listings
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate(createPageUrl('SavedSearches'))}>
                      <Bookmark className="w-4 h-4 mr-2" />
                      {t('savedSearches')}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate(createPageUrl('MyReports'))}>
                      <Flag className="w-4 h-4 mr-2" />
                      My Reports
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate(createPageUrl('Referrals'))}>
                      <Shield className="w-4 h-4 mr-2" />
                      {t('referrals')}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate(createPageUrl('CustomerSupport'))}>
                      <MessageSquare className="w-4 h-4 mr-2" />
                      {t('support')}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate(createPageUrl('Feedback'))}>
                      <MessageSquare className="w-4 h-4 mr-2" />
                      Send Feedback
                    </DropdownMenuItem>
                    {user.role === 'admin' && (
                      <>
                        <DropdownMenuItem onClick={() => navigate(createPageUrl('Admin'))}>
                          <Shield className="w-4 h-4 mr-2" />
                          {t('adminPanel')}
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => navigate(createPageUrl('AdminBackend'))}>
                          <Shield className="w-4 h-4 mr-2" />
                          Backend
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => navigate(createPageUrl('AdminVerification'))}>
                          <Shield className="w-4 h-4 mr-2" />
                          Verification
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => navigate(createPageUrl('AdminAssignAds'))}>
                          <Shield className="w-4 h-4 mr-2" />
                          Assign Ads to Shops
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => navigate(createPageUrl('AdminFraud'))}>
                          <Shield className="w-4 h-4 mr-2" />
                          Fraud Management
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => navigate(createPageUrl('AdminLocations'))}>
                          <MapPin className="w-4 h-4 mr-2" />
                          User Locations
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => navigate(createPageUrl('AdminSupport'))}>
                          <MessageSquare className="w-4 h-4 mr-2" />
                          {t('supportTickets')}
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => navigate(createPageUrl('AdminFeedback'))}>
                          <MessageSquare className="w-4 h-4 mr-2" />
                          User Feedback
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => navigate(createPageUrl('Analytics'))}>
                          <LayoutDashboard className="w-4 h-4 mr-2" />
                          {t('analytics')}
                        </DropdownMenuItem>
                      </>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={handleLogout}>
                      <LogOut className="w-4 h-4 mr-2" />
                      {t('logout')}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <Button variant="ghost" onClick={handleLogin} className="hidden md:flex rounded-full">
                  {t('login')}
                </Button>
              )}

              {/* Mobile menu button */}
              <Button 
                variant="ghost" 
                size="icon" 
                className="md:hidden"
                onClick={() => setIsMenuOpen(!isMenuOpen)}
              >
                {isMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </Button>
            </div>
          </div>
        </div>

        {/* Mobile Nav */}
        {isMenuOpen && (
          <div className="md:hidden border-t border-slate-100 bg-white shadow-lg fixed left-0 right-0 top-[56px] bottom-0 overflow-y-auto z-40">
            <nav className="px-4 py-4 space-y-2">
              {/* Home Link */}
              <Link
                to={createPageUrl('Home')}
                onClick={() => setIsMenuOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-base font-medium transition-colors ${
                  isActive('Home')
                    ? 'bg-emerald-50 text-emerald-600'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Home className="w-5 h-5" />
                {t('home')}
              </Link>

              {/* Browse Section */}
              <div className="pt-2">
                <p className="text-xs font-semibold text-slate-500 px-4 mb-2">BROWSE</p>
                <Link
                  to={createPageUrl('Properties')}
                  onClick={() => setIsMenuOpen(false)}
                  className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive('Properties')
                      ? 'bg-emerald-50 text-emerald-600'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Home className="w-4 h-4" />
                  Properties
                </Link>
                <Link
                  to={createPageUrl('Vehicles')}
                  onClick={() => setIsMenuOpen(false)}
                  className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive('Vehicles')
                      ? 'bg-emerald-50 text-emerald-600'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Grid3X3 className="w-4 h-4" />
                  Vehicles
                </Link>
                <Link
                  to={createPageUrl('Jobs')}
                  onClick={() => setIsMenuOpen(false)}
                  className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive('Jobs')
                      ? 'bg-emerald-50 text-emerald-600'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Briefcase className="w-4 h-4" />
                  Jobs
                </Link>
                <Link
                  to={createPageUrl('Listings') + '?category=agriculture'}
                  onClick={() => setIsMenuOpen(false)}
                  className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    window.location.search.includes('category=agriculture')
                      ? 'bg-emerald-50 text-emerald-600'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Grid3X3 className="w-4 h-4" />
                  🌾 Agriculture
                </Link>
                <Link
                  to={createPageUrl('ShopsDirectory')}
                  onClick={() => setIsMenuOpen(false)}
                  className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive('ShopsDirectory')
                      ? 'bg-emerald-50 text-emerald-600'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Grid3X3 className="w-4 h-4" />
                  Shops
                </Link>
                <Link
                  to={createPageUrl('Blog')}
                  onClick={() => setIsMenuOpen(false)}
                  className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive('Blog')
                      ? 'bg-emerald-50 text-emerald-600'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <FileText className="w-4 h-4" />
                  {t('blog')}
                </Link>
              </div>

              {/* Divider */}
              <div className="h-px bg-slate-200 my-2" />

              {/* Post Ad Button */}
              <Link
                to={createPageUrl('PostAd')}
                onClick={() => setIsMenuOpen(false)}
                className="flex items-center gap-3 px-4 py-3 rounded-xl text-base font-medium bg-emerald-600 text-white hover:bg-emerald-700 transition-colors"
              >
                <Plus className="w-5 h-5" />
                {t('postAd')}
              </Link>

              {/* User Actions */}
              {user ? (
                <>
                  <div className="h-px bg-slate-200 my-2" />
                  <Link
                    to={createPageUrl('UserProfile') + `?id=${user.id}`}
                    onClick={() => setIsMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 rounded-xl text-base font-medium text-slate-700 hover:bg-slate-100"
                  >
                    <User className="w-5 h-5" />
                    {t('myProfile')}
                  </Link>
                  <Link
                    to={createPageUrl('Dashboard')}
                    onClick={() => setIsMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 rounded-xl text-base font-medium text-slate-700 hover:bg-slate-100"
                  >
                    <LayoutDashboard className="w-5 h-5" />
                    {t('myDashboard')}
                  </Link>
                  <Link
                    to={createPageUrl('Messages')}
                    onClick={() => setIsMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 rounded-xl text-base font-medium text-slate-700 hover:bg-slate-100"
                  >
                    <MessageSquare className="w-5 h-5" />
                    {t('messages')}
                  </Link>
                  <Link
                    to={createPageUrl('CustomerSupport')}
                    onClick={() => setIsMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 rounded-xl text-base font-medium text-slate-700 hover:bg-slate-100"
                  >
                    <MessageSquare className="w-5 h-5" />
                    {t('support')}
                  </Link>
                  <Link
                    to={createPageUrl('Feedback')}
                    onClick={() => setIsMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 rounded-xl text-base font-medium text-slate-700 hover:bg-slate-100"
                  >
                    <MessageSquare className="w-5 h-5" />
                    Send Feedback
                  </Link>
                  {user.role === 'admin' && (
                    <Link
                      to={createPageUrl('Admin')}
                      onClick={() => setIsMenuOpen(false)}
                      className="flex items-center gap-3 px-4 py-3 rounded-xl text-base font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <Shield className="w-5 h-5" />
                      {t('adminPanel')}
                    </Link>
                  )}
                  <div className="h-px bg-slate-200 my-2" />
                  <button
                    onClick={() => {
                      handleLogout();
                      setIsMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-base font-medium text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <LogOut className="w-5 h-5" />
                    {t('logout')}
                  </button>
                </>
              ) : (
                <>
                  <div className="h-px bg-slate-200 my-2" />
                  <button
                    onClick={() => {
                      handleLogin();
                      setIsMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-base font-medium text-emerald-600 hover:bg-emerald-50 transition-colors"
                  >
                    <User className="w-5 h-5" />
                    {t('login')}
                  </button>
                </>
              )}
            </nav>
          </div>
        )}
      </header>

      {/* Main content - isolated scroll per page */}
      <TabNavigator currentPageName={currentPageName}>
        {({ switchToTab }) => (
          <>
            <main className="flex-1 pb-20 md:pb-0 overflow-x-hidden will-change-auto">
              <motion.div
                key={currentPageName}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.12, ease: 'easeOut' }}
                className="min-h-screen"
              >
                {children}
              </motion.div>
            </main>
            <div className="md:hidden">
              <BottomNav user={user} onTabSwitch={switchToTab} />
            </div>
          </>
        )}
      </TabNavigator>

      {/* Mobile Bottom Navigation - rendered inside TabNavigator */}

      {/* Back to Top Button */}
      <BackToTopButton />

      {/* PWA & Notification Prompts */}
      <CitySelector onCitySelect={handleCitySelect} />
      {user && <NotificationPermission />}
      <FeedbackPopup currentPageName={currentPageName} user={user} />
      <PWAInstaller />
      <VisitorTracker />
      <ReferralPrompt />
      <WelcomeGuide />
      <HelpButton />
      <TermsAcceptance />
      {user && <DeviceTracker />}
      {user && <ScoreMilestoneNotification user={user} />}
      <PerformanceMonitor />
      <HealthCheck />
      <StructuredData type="organization" />
      <StructuredData type="website" />
      <MobileErrorLogger />

      {/* Footer */}
      <footer className="bg-slate-900 text-white mt-16">
        <div className="max-w-7xl mx-auto px-4 py-12">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div className="col-span-2 md:col-span-1">
              <div className="flex items-center gap-2 mb-4">
                <img src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/6970bc1cfdbc927d34067d6a/b12caae4e_WhatsAppImage2026-02-14at170445.jpeg" alt="FindAm" className="w-10 h-10 rounded-xl" />
                <span className="text-xl font-bold">FindAm</span>
              </div>
              <p className="text-slate-400 text-sm">
                Find Anything, Anywhere in Cameroon
              </p>
            </div>

            <div>
              <h4 className="font-semibold mb-4">Real Estate & Property</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li><a href={createPageUrl('Listings') + '?listing_type=rent&city=Douala'} className="hover:text-white">Apartments for Rent in Douala</a></li>
                <li><a href={createPageUrl('Listings') + '?listing_type=rent&city=Yaoundé'} className="hover:text-white">Houses for Rent in Yaoundé</a></li>
                <li><a href={createPageUrl('Listings') + '?listing_type=rent&city=Buea'} className="hover:text-white">Student Rooms in Buea</a></li>
                <li><a href={createPageUrl('Properties')} className="hover:text-white">All Property Listings</a></li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold mb-4">Jobs & Careers</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li><a href={createPageUrl('Listings') + '?listing_type=job&city=Douala'} className="hover:text-white">IT Jobs in Douala</a></li>
                <li><a href={createPageUrl('Listings') + '?listing_type=job&city=Yaoundé'} className="hover:text-white">Driver Jobs in Yaoundé</a></li>
                <li><a href={createPageUrl('Listings') + '?listing_type=job&city=Limbe'} className="hover:text-white">Hotel Jobs in Limbe</a></li>
                <li><a href={createPageUrl('Jobs')} className="hover:text-white">All Jobs in Cameroon</a></li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold mb-4">Electronics & Products</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li><a href={createPageUrl('Listings') + '?listing_type=sale&category=electronics&city=Douala'} className="hover:text-white">iPhones for Sale in Douala</a></li>
                <li><a href={createPageUrl('Listings') + '?listing_type=sale&category=electronics'} className="hover:text-white">Used Laptops in Cameroon</a></li>
                <li><a href={createPageUrl('Listings') + '?listing_type=sale&category=vehicles'} className="hover:text-white">Cars for Sale in Cameroon</a></li>
                <li><a href={createPageUrl('Vehicles')} className="hover:text-white">All Vehicles</a></li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold mb-4">{t('company')}</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li><Link to={createPageUrl('About')} className="hover:text-white">{t('about')}</Link></li>
                <li><Link to={createPageUrl('Contact')} className="hover:text-white">{t('contact')}</Link></li>
                <li><Link to={createPageUrl('Pricing')} className="hover:text-white">Pricing</Link></li>
                <li><Link to={createPageUrl('Blog')} className="hover:text-white">Blog & Tips</Link></li>
                <li><Link to={createPageUrl('Feedback')} className="hover:text-white">Send Feedback</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold mb-4">{t('legal')}</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li><Link to={createPageUrl('Terms')} className="hover:text-white">{t('termsOfService')}</Link></li>
                <li><Link to={createPageUrl('Privacy')} className="hover:text-white">{t('privacyPolicy')}</Link></li>
                <li><Link to={createPageUrl('SafetyPolicy')} className="hover:text-white">Safety & Anti-Scam</Link></li>
              </ul>
            </div>
          </div>

          <div className="border-t border-slate-800 mt-8 pt-8">
            <p className="text-center text-sm text-slate-400">
              &copy; {new Date().getFullYear()} FindAm. {t('allRightsReserved')}.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function Layout(props) {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <LayoutContent {...props} />
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}