import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Search, Clock, ArrowRight } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { useLanguage } from '@/components/language/LanguageProvider';
import SEOHead from '@/components/seo/SEOHead';

const categoryLabels = {
  renting_tips: 'Renting Tips',
  buying_selling_tips: 'Buying & Selling Tips',
  job_tips: 'Job Tips',
  safety_scam_alerts: 'Safety & Scam Alerts',
  business_tips: 'Business Tips',
  findam_updates: 'FindAm Updates'
};

const categoryColors = {
  renting_tips: 'bg-blue-100 text-blue-700',
  buying_selling_tips: 'bg-emerald-100 text-emerald-700',
  job_tips: 'bg-purple-100 text-purple-700',
  safety_scam_alerts: 'bg-red-100 text-red-700',
  business_tips: 'bg-orange-100 text-orange-700',
  findam_updates: 'bg-slate-100 text-slate-700'
};

export default function Blog() {
  const { t } = useLanguage();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  const { data: posts = [], isLoading } = useQuery({
    queryKey: ['blog-posts'],
    queryFn: () => base44.entities.BlogPost.filter({ published: true }, '-created_date')
  });

  const filteredPosts = posts.filter(post => {
    const matchesSearch = !searchTerm || 
      post.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      post.excerpt?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || post.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <SEOHead
        title="Tips & Guides - FindAm Blog | Buy, Sell & Stay Safe in Cameroon"
        description="Expert tips for buying, selling, renting, and staying safe in Cameroon. Learn about property, jobs, services, and avoiding scams on FindAm marketplace."
        keywords="Cameroon buying tips, selling guide Cameroon, safety tips marketplace, renting in Cameroon, job tips Cameroon, avoid scams"
      />
      {/* Header */}
      <div className="text-center mb-12">
        <h1 className="text-3xl md:text-4xl font-bold text-slate-800 mb-4">
          {t('blog') || 'Tips & Guides'}
        </h1>
        <p className="text-slate-600 text-lg max-w-2xl mx-auto">
          {t('blogDesc') || 'Learn how to buy, sell, and stay safe on FindAm. Expert tips for Cameroon.'}
        </p>
      </div>

      {/* Search & Filters */}
      <div className="mb-8 space-y-4">
        <div className="relative max-w-md mx-auto">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <Input
            placeholder="Search tips..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        <div className="flex flex-wrap gap-2 justify-center">
          <Button
            variant={selectedCategory === 'all' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setSelectedCategory('all')}
            className="rounded-full"
          >
            All
          </Button>
          {Object.entries(categoryLabels).map(([key, label]) => (
            <Button
              key={key}
              variant={selectedCategory === key ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedCategory(key)}
              className="rounded-full"
            >
              {label}
            </Button>
          ))}
        </div>
      </div>

      {/* Posts Grid */}
      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-6">
          {Array(6).fill(0).map((_, i) => (
            <div key={i} className="bg-white rounded-2xl h-80 animate-pulse" />
          ))}
        </div>
      ) : filteredPosts.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-6">
          {filteredPosts.map(post => (
            <Link
              key={post.id}
              to={createPageUrl('BlogPost') + `?slug=${post.slug}`}
              className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all border border-slate-100 group"
            >
              {post.featured_image && (
                <div className="aspect-video overflow-hidden bg-slate-100">
                  <img 
                    src={post.featured_image} 
                    alt={post.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
              )}
              <div className="p-6">
                <div className="flex items-center justify-between mb-3">
                  <Badge className={categoryColors[post.category]}>
                    {categoryLabels[post.category]}
                  </Badge>
                  {post.city && (
                    <span className="text-xs text-slate-500">📍 {post.city}</span>
                  )}
                </div>
                <h3 className="font-bold text-slate-800 mb-2 group-hover:text-emerald-600 transition-colors line-clamp-2">
                  {post.title}
                </h3>
                <p className="text-sm text-slate-600 line-clamp-3 mb-4">
                  {post.excerpt}
                </p>
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-4 text-slate-500">
                    <span>{format(new Date(post.created_date), 'MMM d, yyyy')}</span>
                    {post.read_time && (
                      <div className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {post.read_time} min
                      </div>
                    )}
                  </div>
                  <div className="flex items-center text-emerald-600 font-medium">
                    Read <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="text-center py-20">
          <p className="text-slate-500 text-lg mb-4">No posts found</p>
          <Button onClick={() => { setSearchTerm(''); setSelectedCategory('all'); }}>
            Clear Filters
          </Button>
        </div>
      )}
    </div>
  );
}