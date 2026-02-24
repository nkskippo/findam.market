import React, { useState } from 'react';
import { 
  Mail, Phone, MapPin, MessageCircle, Send, 
  Clock, Facebook, Instagram, Twitter 
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { useLanguage } from '@/components/language/LanguageProvider';
import { base44 } from '@/api/base44Client';
import SEOHead from '@/components/seo/SEOHead';

export default function Contact() {
  const { t } = useLanguage();

  const contactInfo = [
    {
      icon: Mail,
      title: t('email'),
      value: 'support@findam.market',
      href: 'mailto:support@findam.market'
    },
    {
      icon: Phone,
      title: t('phone'),
      value: '+1 407 575 5460',
      href: 'tel:+14075755460'
    },
    {
      icon: MessageCircle,
      title: t('whatsapp'),
      value: '+1 407 575 5460',
      href: 'https://wa.me/14075755460'
    },
    {
      icon: MapPin,
      title: t('location'),
      value: 'Douala, Cameroon',
      href: null
    }
  ];
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    // Validation
    if (!formData.name || !formData.email || !formData.message) {
      toast.error(t('formError') || 'Please fill in all required fields.');
      setIsSubmitting(false);
      return;
    }
    
    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      toast.error(t('emailInvalid') || 'Please enter a valid email address.');
      setIsSubmitting(false);
      return;
    }
    
    try {
      // Send message via Base44 email integration
      await base44.integrations.Core.SendEmail({
        to: 'admin@findam.market',
        subject: `Contact Form: ${formData.subject || 'General Inquiry'}`,
        body: `
Name: ${formData.name}
Email: ${formData.email}
Subject: ${formData.subject || 'N/A'}

Message:
${formData.message}
        `
      });
      
      toast.success(t('messageSent') || 'Message sent! We\'ll get back to you soon.');
      setFormData({ name: '', email: '', subject: '', message: '' });
    } catch (error) {
      toast.error(t('networkError') || 'Failed to send message. Please try again.');
    }
    
    setIsSubmitting(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <SEOHead
        title="Contact FindAm - Customer Support | Help Center Cameroon"
        description="Get help with FindAm marketplace. Contact our support team via email, phone, or WhatsApp. We're here to help with ads, payments, and account issues."
        keywords="FindAm contact, customer support Cameroon, help center, marketplace support, contact FindAm"
      />
      {/* Header */}
      <div className="text-center mb-12">
        <h1 className="text-3xl md:text-4xl font-bold text-slate-800 mb-4">
          {t('contactUs')}
        </h1>
        <p className="text-lg text-slate-600 max-w-2xl mx-auto">
          {t('contactSubtitle')}
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-12">
        {/* Contact Info */}
        <div>
          <div className="space-y-6 mb-8">
            {contactInfo.map((item, index) => (
              <div key={index} className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center flex-shrink-0">
                  <item.icon className="w-6 h-6 text-emerald-600" />
                </div>
                <div>
                  <p className="text-sm text-slate-500">{item.title}</p>
                  {item.href ? (
                    <a 
                      href={item.href} 
                      target={item.href.startsWith('http') ? '_blank' : undefined}
                      rel={item.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                      className="text-lg font-medium text-slate-800 hover:text-emerald-600"
                    >
                      {item.value}
                    </a>
                  ) : (
                    <p className="text-lg font-medium text-slate-800">{item.value}</p>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Business Hours */}
          <div className="bg-slate-50 rounded-2xl p-6 mb-8">
            <div className="flex items-center gap-3 mb-4">
              <Clock className="w-5 h-5 text-emerald-600" />
              <h3 className="font-semibold text-slate-800">{t('businessHours')}</h3>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">{t('mondayFriday')}</span>
                <span className="font-medium">8:00 AM - 6:00 PM</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">{t('saturday')}</span>
                <span className="font-medium">9:00 AM - 4:00 PM</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">{t('sunday')}</span>
                <span className="font-medium">{t('closed')}</span>
              </div>
            </div>
          </div>

          {/* Social Links */}
          <div>
            <h3 className="font-semibold text-slate-800 mb-4">{t('followUs')}</h3>
            <div className="flex gap-3">
              <a 
                href="#" 
                className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center hover:bg-emerald-100 hover:text-emerald-600 transition-colors"
              >
                <Facebook className="w-5 h-5" />
              </a>
              <a 
                href="#" 
                className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center hover:bg-emerald-100 hover:text-emerald-600 transition-colors"
              >
                <Instagram className="w-5 h-5" />
              </a>
              <a 
                href="#" 
                className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center hover:bg-emerald-100 hover:text-emerald-600 transition-colors"
              >
                <Twitter className="w-5 h-5" />
              </a>
            </div>
          </div>
        </div>

        {/* Contact Form */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 md:p-8">
          <h2 className="text-xl font-semibold text-slate-800 mb-6">{t('sendMessage')}</h2>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <Label htmlFor="name">{t('yourName')}</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                placeholder="John Doe"
                className="mt-2"
                required
              />
            </div>
            <div>
              <Label htmlFor="email">{t('emailAddress')}</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                placeholder="john@example.com"
                className="mt-2"
                required
              />
            </div>
            <div>
              <Label htmlFor="subject">{t('subject')}</Label>
              <Input
                id="subject"
                value={formData.subject}
                onChange={(e) => setFormData(prev => ({ ...prev, subject: e.target.value }))}
                placeholder={t('subject')}
                className="mt-2"
                required
              />
            </div>
            <div>
              <Label htmlFor="message">{t('message')}</Label>
              <Textarea
                id="message"
                value={formData.message}
                onChange={(e) => setFormData(prev => ({ ...prev, message: e.target.value }))}
                placeholder={t('message')}
                className="mt-2 min-h-[150px]"
                required
              />
            </div>
            <Button 
              type="submit" 
              className="w-full h-12 bg-emerald-600 hover:bg-emerald-700"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                t('sending')
              ) : (
                <>
                  <Send className="w-4 h-4 mr-2" />
                  {t('sendMessage')}
                </>
              )}
            </Button>
          </form>
        </div>
      </div>

      {/* FAQ CTA */}
      <div className="mt-16 text-center bg-emerald-50 rounded-2xl p-8">
        <h2 className="text-xl font-semibold text-slate-800 mb-2">
          {t('commonQuestion')}
        </h2>
        <p className="text-slate-600 mb-4">
          {t('checkFAQ')}
        </p>
        <Button variant="outline" className="border-emerald-600 text-emerald-600 hover:bg-emerald-100">
          {t('viewFAQ')}
        </Button>
      </div>
    </div>
  );
}