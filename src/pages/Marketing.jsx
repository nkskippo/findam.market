import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Download, Loader2, Share2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export default function Marketing() {
  const [flyerUrl, setFlyerUrl] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [language, setLanguage] = useState('english');

  const generateFlyer = async () => {
    setIsGenerating(true);
    try {
      const prompts = {
        english: `Professional Instagram/Facebook post design for 'FindAm' marketplace platform (1080x1080px). 

BRAND:
- Emerald green (#10b981) primary color with vibrant accents
- Modern, clean, trustworthy African marketplace aesthetic
- White/light backgrounds with subtle gradients

LAYOUT:
TOP SECTION (30%):
- Bold 'FindAm' logo
- Tagline: 'Find Anything, Anywhere in Cameroon'
- Small cameroon flag emoji 🇨🇲

MIDDLE SECTION (50%):
- 8 category icons in 2 rows of 4:
  Row 1: 🏠 Property | 💼 Jobs | 🚗 Vehicles | 📱 Electronics
  Row 2: 💄 Cosmetics | 👗 Fashion | 🧑‍🔧 Services | 🏪 Shops
- Each with subtle gradient card background

KEY FEATURES (bold badges):
- '100% FREE POSTING' (orange badge)
- 'INSTANT WHATSAPP CHAT' (green badge)
- 'VERIFIED SELLERS' (blue badge)
- 'VENDOR SHOPS' (purple badge)

BOTTOM SECTION (20%):
- Large green call-to-action button: 'POST YOUR AD NOW'
- WhatsApp icon + 'Connect with buyers instantly'
- Small phone mockup showing app interface

STYLE: High-quality, modern, professional, perfect for social media advertising. Eye-catching, trustworthy, clean design with clear hierarchy. Optimized for Facebook/Instagram feeds and stories.`,
        french: `Conception professionnelle de post Instagram/Facebook pour la plateforme 'FindAm' (1080x1080px).

MARQUE:
- Couleur primaire vert émeraude (#10b981) avec accents vibrants
- Esthétique moderne, propre, marché africain de confiance
- Arrière-plans blancs/clairs avec dégradés subtils

MISE EN PAGE:
SECTION SUPÉRIEURE (30%):
- Logo 'FindAm' en gras
- Slogan: 'Trouvez Tout, Partout au Cameroun'
- Petit drapeau camerounais 🇨🇲

SECTION CENTRALE (50%):
- 8 icônes de catégories en 2 rangées de 4:
  Rangée 1: 🏠 Immobilier | 💼 Emplois | 🚗 Véhicules | 📱 Électronique
  Rangée 2: 💄 Cosmétiques | 👗 Mode | 🧑‍🔧 Services | 🏪 Boutiques
- Chacun avec fond de carte dégradé subtil

FONCTIONNALITÉS CLÉS (badges en gras):
- 'PUBLICATION 100% GRATUITE' (badge orange)
- 'CHAT WHATSAPP INSTANTANÉ' (badge vert)
- 'VENDEURS VÉRIFIÉS' (badge bleu)
- 'BOUTIQUES DE VENDEURS' (badge violet)

SECTION INFÉRIEURE (20%):
- Grand bouton d'appel à l'action vert: 'POSTEZ VOTRE ANNONCE'
- Icône WhatsApp + 'Connectez-vous instantanément avec les acheteurs'
- Petite maquette de téléphone montrant l'interface de l'application

STYLE: Haute qualité, moderne, professionnel, parfait pour la publicité sur les réseaux sociaux. Accrocheur, digne de confiance, design épuré avec hiérarchie claire. Optimisé pour les fils d'actualité et stories Facebook/Instagram.`
      };

      const { url } = await base44.integrations.Core.GenerateImage({
        prompt: prompts[language]
      });
      
      setFlyerUrl(url);
      toast.success('Flyer generated successfully!');
    } catch (error) {
      toast.error('Failed to generate flyer');
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadFlyer = () => {
    if (flyerUrl) {
      const link = document.createElement('a');
      link.href = flyerUrl;
      link.download = 'FindAm-Social-Media-Flyer.png';
      link.click();
      toast.success('Downloading flyer...');
    }
  };

  const shareFlyer = async () => {
    if (flyerUrl && navigator.share) {
      try {
        await navigator.share({
          title: 'FindAm - Find Anything in Cameroon',
          text: 'Check out FindAm - the best classified ads platform in Cameroon!',
          url: flyerUrl
        });
      } catch (error) {
        await navigator.clipboard.writeText(flyerUrl);
        toast.success('Link copied to clipboard!');
      }
    } else {
      await navigator.clipboard.writeText(flyerUrl);
      toast.success('Link copied to clipboard!');
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-slate-800 mb-3">Marketing Flyer Generator</h1>
        <p className="text-slate-600">Create professional advertising flyers for FindAm</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-8">
        {!flyerUrl ? (
          <div className="text-center">
            <div className="w-32 h-32 mx-auto mb-6 rounded-full bg-emerald-50 flex items-center justify-center">
              <Share2 className="w-16 h-16 text-emerald-600" />
            </div>
            <h2 className="text-xl font-semibold text-slate-800 mb-3">Generate Social Media Flyer</h2>
            <p className="text-slate-600 mb-6">
              Create a professional 1080x1080px flyer for Facebook and Instagram
            </p>
            
            <div className="max-w-xs mx-auto mb-6">
              <label className="block text-sm font-medium text-slate-700 mb-2">Language</label>
              <Select value={language} onValueChange={setLanguage}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="english">English</SelectItem>
                  <SelectItem value="french">French</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button
              onClick={generateFlyer}
              disabled={isGenerating}
              className="bg-emerald-600 hover:bg-emerald-700 h-12 px-8"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Generating Flyer...
                </>
              ) : (
                'Generate Flyer'
              )}
            </Button>
          </div>
        ) : (
          <div>
            <div className="mb-6">
              <img
                src={flyerUrl}
                alt="FindAm Marketing Flyer"
                className="w-full rounded-xl shadow-lg"
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                onClick={downloadFlyer}
                className="flex-1 bg-emerald-600 hover:bg-emerald-700"
              >
                <Download className="w-4 h-4 mr-2" />
                Download Flyer
              </Button>
              <Button
                onClick={shareFlyer}
                variant="outline"
                className="flex-1"
              >
                <Share2 className="w-4 h-4 mr-2" />
                Share Flyer
              </Button>
              <Button
                onClick={() => setFlyerUrl(null)}
                variant="outline"
              >
                Generate New
              </Button>
            </div>
            
            <div className="mt-6 p-4 bg-emerald-50 rounded-lg">
              <p className="text-sm text-emerald-800">
                <strong>Pro Tip:</strong> Use this flyer on Facebook, Instagram, and WhatsApp Status to promote FindAm!
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="mt-8 grid sm:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6 text-center">
          <div className="text-2xl mb-2">📱</div>
          <h3 className="font-semibold text-slate-800 mb-1">Social Media</h3>
          <p className="text-sm text-slate-600">Perfect for Facebook & Instagram posts</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-6 text-center">
          <div className="text-2xl mb-2">💚</div>
          <h3 className="font-semibold text-slate-800 mb-1">WhatsApp Status</h3>
          <p className="text-sm text-slate-600">Share as WhatsApp Status</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-6 text-center">
          <div className="text-2xl mb-2">🎯</div>
          <h3 className="font-semibold text-slate-800 mb-1">Facebook Ads</h3>
          <p className="text-sm text-slate-600">Use for paid advertising campaigns</p>
        </div>
      </div>
    </div>
  );
}