/**
 * pages.config.js - Page routing configuration
 * 
 * This file is AUTO-GENERATED. Do not add imports or modify PAGES manually.
 * Pages are auto-registered when you create files in the ./pages/ folder.
 * 
 * THE ONLY EDITABLE VALUE: mainPage
 * This controls which page is the landing page (shown when users visit the app).
 * 
 * Example file structure:
 * 
 *   import HomePage from './pages/HomePage';
 *   import Dashboard from './pages/Dashboard';
 *   import Settings from './pages/Settings';
 *   
 *   export const PAGES = {
 *       "HomePage": HomePage,
 *       "Dashboard": Dashboard,
 *       "Settings": Settings,
 *   }
 *   
 *   export const pagesConfig = {
 *       mainPage: "HomePage",
 *       Pages: PAGES,
 *   };
 * 
 * Example with Layout (wraps all pages):
 *
 *   import Home from './pages/Home';
 *   import Settings from './pages/Settings';
 *   import __Layout from './Layout.jsx';
 *
 *   export const PAGES = {
 *       "Home": Home,
 *       "Settings": Settings,
 *   }
 *
 *   export const pagesConfig = {
 *       mainPage: "Home",
 *       Pages: PAGES,
 *       Layout: __Layout,
 *   };
 *
 * To change the main page from HomePage to Dashboard, use find_replace:
 *   Old: mainPage: "HomePage",
 *   New: mainPage: "Dashboard",
 *
 * The mainPage value must match a key in the PAGES object exactly.
 */
import About from './pages/About';
import AdDetails from './pages/AdDetails';
import AdLanding from './pages/AdLanding';
import Admin from './pages/Admin';
import AdminAssignAds from './pages/AdminAssignAds';
import AdminBackend from './pages/AdminBackend';
import AdminFeedback from './pages/AdminFeedback';
import AdminFraud from './pages/AdminFraud';
import AdminLocations from './pages/AdminLocations';
import AdminPostAd from './pages/AdminPostAd';
import AdminPushNotifications from './pages/AdminPushNotifications';
import AdminReferrals from './pages/AdminReferrals';
import AdminSupport from './pages/AdminSupport';
import AdminVerification from './pages/AdminVerification';
import Agriculture from './pages/Agriculture';
import Analytics from './pages/Analytics';
import Blog from './pages/Blog';
import BlogPost from './pages/BlogPost';
import BloggerFlyer from './pages/BloggerFlyer';
import Browse from './pages/Browse';
import Buy from './pages/Buy';
import CityListings from './pages/CityListings';
import ClaimAd from './pages/ClaimAd';
import Contact from './pages/Contact';
import CustomerSupport from './pages/CustomerSupport';
import Dashboard from './pages/Dashboard';
import EditAd from './pages/EditAd';
import EditProfile from './pages/EditProfile';
import Feedback from './pages/Feedback';
import Flyer from './pages/Flyer';
import HealthReport from './pages/HealthReport';
import Home from './pages/Home';
import Jobs from './pages/Jobs';
import Kids from './pages/Kids';
import Listings from './pages/Listings';
import ManageCoupons from './pages/ManageCoupons';
import Marketing from './pages/Marketing';
import MarketingFlyer from './pages/MarketingFlyer';
import Messages from './pages/Messages';
import MissionFlyer from './pages/MissionFlyer';
import MyAds from './pages/MyAds';
import MyReports from './pages/MyReports';
import NotFound from './pages/NotFound';
import NotificationSettings from './pages/NotificationSettings';
import PostAd from './pages/PostAd';
import Pricing from './pages/Pricing';
import Privacy from './pages/Privacy';
import PromoteAd from './pages/PromoteAd';
import Properties from './pages/Properties';
import Referrals from './pages/Referrals';
import Rent from './pages/Rent';
import SafetyPolicy from './pages/SafetyPolicy';
import SavedListings from './pages/SavedListings';
import SavedSearches from './pages/SavedSearches';
import SelectPlan from './pages/SelectPlan';
import Services from './pages/Services';
import ShopsDirectory from './pages/ShopsDirectory';
import Terms from './pages/Terms';
import UserProfile from './pages/UserProfile';
import Vehicles from './pages/Vehicles';
import VendorShop from './pages/VendorShop';
import VerifyID from './pages/VerifyID';
import VerifySeller from './pages/VerifySeller';
import __Layout from './Layout.jsx';


export const PAGES = {
    "About": About,
    "AdDetails": AdDetails,
    "AdLanding": AdLanding,
    "Admin": Admin,
    "AdminAssignAds": AdminAssignAds,
    "AdminBackend": AdminBackend,
    "AdminFeedback": AdminFeedback,
    "AdminFraud": AdminFraud,
    "AdminLocations": AdminLocations,
    "AdminPostAd": AdminPostAd,
    "AdminPushNotifications": AdminPushNotifications,
    "AdminReferrals": AdminReferrals,
    "AdminSupport": AdminSupport,
    "AdminVerification": AdminVerification,
    "Agriculture": Agriculture,
    "Analytics": Analytics,
    "Blog": Blog,
    "BlogPost": BlogPost,
    "BloggerFlyer": BloggerFlyer,
    "Browse": Browse,
    "Buy": Buy,
    "CityListings": CityListings,
    "ClaimAd": ClaimAd,
    "Contact": Contact,
    "CustomerSupport": CustomerSupport,
    "Dashboard": Dashboard,
    "EditAd": EditAd,
    "EditProfile": EditProfile,
    "Feedback": Feedback,
    "Flyer": Flyer,
    "HealthReport": HealthReport,
    "Home": Home,
    "Jobs": Jobs,
    "Kids": Kids,
    "Listings": Listings,
    "ManageCoupons": ManageCoupons,
    "Marketing": Marketing,
    "MarketingFlyer": MarketingFlyer,
    "Messages": Messages,
    "MissionFlyer": MissionFlyer,
    "MyAds": MyAds,
    "MyReports": MyReports,
    "NotFound": NotFound,
    "NotificationSettings": NotificationSettings,
    "PostAd": PostAd,
    "Pricing": Pricing,
    "Privacy": Privacy,
    "PromoteAd": PromoteAd,
    "Properties": Properties,
    "Referrals": Referrals,
    "Rent": Rent,
    "SafetyPolicy": SafetyPolicy,
    "SavedListings": SavedListings,
    "SavedSearches": SavedSearches,
    "SelectPlan": SelectPlan,
    "Services": Services,
    "ShopsDirectory": ShopsDirectory,
    "Terms": Terms,
    "UserProfile": UserProfile,
    "Vehicles": Vehicles,
    "VendorShop": VendorShop,
    "VerifyID": VerifyID,
    "VerifySeller": VerifySeller,
}

export const pagesConfig = {
    mainPage: "Home",
    Pages: PAGES,
    Layout: __Layout,
};