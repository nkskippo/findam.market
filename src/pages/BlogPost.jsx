import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Clock, Share2, Plus, List } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import ReactMarkdown from 'react-markdown';
import { Link } from 'react-router-dom';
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

export default function BlogPost() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const urlParams = new URLSearchParams(window.location.search);
  const slug = urlParams.get('slug');

  const { data: posts = [], isLoading: postsLoading } = useQuery({
    queryKey: ['blog-posts'],
    queryFn: async () => {
      console.log('[Mobile Debug] Fetching blog posts, slug:', slug);
      const result = await base44.entities.BlogPost.filter({ published: true });
      console.log('[Mobile Debug] Found posts:', result.length);
      return result;
    },
    enabled: !!slug,
    staleTime: 0, // Always fetch fresh
    cacheTime: 0 // No cache for blog posts
  });

  const post = posts.find(p => p.slug === slug);
  
  useEffect(() => {
    if (!postsLoading && posts.length > 0) {
      console.log('[Mobile Debug] Looking for slug:', slug);
      console.log('[Mobile Debug] Available slugs:', posts.map(p => p.slug));
      if (!post) {
        console.error('[Mobile Debug] Post not found for slug:', slug);
      } else {
        console.log('[Mobile Debug] Found post:', post.title);
      }
    }
  }, [posts, slug, post, postsLoading]);

  const { data: relatedPosts = [] } = useQuery({
    queryKey: ['related-posts', post?.category],
    queryFn: () => base44.entities.BlogPost.filter({ 
      published: true, 
      category: post.category 
    }, '-created_date', 3),
    enabled: !!post
  });

  const incrementViewsMutation = useMutation({
    mutationFn: (id) => base44.entities.BlogPost.update(id, { 
      views: (post.views || 0) + 1 
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['blog-posts'] });
    }
  });

  useEffect(() => {
    if (post?.id) {
      incrementViewsMutation.mutate(post.id);
    }
  }, [post?.id]);

  const handleShare = (platform) => {
    const url = window.location.href;
    const text = post.title;
    
    if (platform === 'whatsapp') {
      window.open(`https://wa.me/?text=${encodeURIComponent(text + ' ' + url)}`, '_blank');
    } else if (platform === 'facebook') {
      window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`, '_blank');
    }
  };

  if (!slug) {
    navigate(createPageUrl('Blog'));
    return null;
  }

  if (postsLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <div className="animate-spin w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full mx-auto" />
      </div>
    );
  }

  if (!post) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-slate-800 mb-4">Post not found</h1>
        <p className="text-slate-600 mb-6">This post may have been removed or expired.</p>
        <Button onClick={() => navigate(createPageUrl('Blog'))}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Blog
        </Button>
      </div>
    );
  }

  const filteredRelatedPosts = relatedPosts.filter(p => p.slug !== slug).slice(0, 3);

  const seoTitle = `${post.title} - FindAm Blog`;
  const seoDescription = post.excerpt || post.content.substring(0, 155);
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "headline": post.title,
    "description": seoDescription,
    "image": post.featured_image,
    "datePublished": post.created_date,
    "dateModified": post.updated_date,
    "author": {
      "@type": "Person",
      "name": post.author_name || "FindAm Team"
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <SEOHead
        title={seoTitle}
        description={seoDescription}
        keywords={`${post.category}, Cameroon tips, ${post.city || 'Cameroon'}`}
        image={post.featured_image}
        structuredData={structuredData}
        type="article"
      />
      {/* Back Button */}
      <Button
        variant="ghost"
        onClick={() => navigate(createPageUrl('Blog'))}
        className="mb-6"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Tips
      </Button>

      {/* Post Header */}
      <article className="bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-100">
        {post.featured_image && (
          <div className="aspect-video overflow-hidden bg-slate-100">
            <img 
              src={post.featured_image} 
              alt={post.title}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <div className="p-6 md:p-8">
          {/* Meta */}
          <div className="flex flex-wrap items-center gap-3 mb-6">
            <Badge className={categoryColors[post.category]}>
              {categoryLabels[post.category]}
            </Badge>
            {post.city && (
              <span className="text-sm text-slate-600">📍 {post.city}</span>
            )}
            <span className="text-sm text-slate-500">
              {format(new Date(post.created_date), 'MMMM d, yyyy')}
            </span>
            {post.read_time && (
              <div className="flex items-center gap-1 text-sm text-slate-500">
                <Clock className="w-4 h-4" />
                {post.read_time} min read
              </div>
            )}
          </div>

          {/* Title */}
          <h1 className="text-3xl md:text-4xl font-bold text-slate-800 mb-6">
            {post.title}
          </h1>

          {/* Author */}
          {post.author_name && (
            <p className="text-slate-600 mb-6">By {post.author_name}</p>
          )}

          {/* Share Buttons */}
          <div className="flex gap-2 mb-8 pb-8 border-b border-slate-100">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleShare('whatsapp')}
              className="gap-2"
            >
              <Share2 className="w-4 h-4" />
              WhatsApp
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleShare('facebook')}
              className="gap-2"
            >
              <Share2 className="w-4 h-4" />
              Facebook
            </Button>
          </div>

          {/* Content */}
          <div className="prose prose-slate max-w-none mb-8">
            <ReactMarkdown
              components={{
                h1: ({children}) => <h1 className="text-2xl font-bold text-slate-800 mt-8 mb-4">{children}</h1>,
                h2: ({children}) => <h2 className="text-xl font-bold text-slate-800 mt-6 mb-3">{children}</h2>,
                h3: ({children}) => <h3 className="text-lg font-semibold text-slate-800 mt-4 mb-2">{children}</h3>,
                p: ({children}) => <p className="text-slate-700 leading-relaxed mb-4">{children}</p>,
                ul: ({children}) => <ul className="list-disc list-inside space-y-2 mb-4 text-slate-700">{children}</ul>,
                ol: ({children}) => <ol className="list-decimal list-inside space-y-2 mb-4 text-slate-700">{children}</ol>,
                li: ({children}) => <li className="ml-4">{children}</li>,
                strong: ({children}) => <strong className="font-semibold text-slate-800">{children}</strong>,
                a: ({href, children}) => (
                  <a href={href} className="text-emerald-600 hover:underline" target="_blank" rel="noopener noreferrer">
                    {children}
                  </a>
                )
              }}
            >
              {post.content}
            </ReactMarkdown>
          </div>

          {/* CTA */}
          <div className="bg-gradient-to-r from-emerald-50 to-teal-50 rounded-2xl p-6 md:p-8 text-center">
            <h3 className="text-xl font-bold text-slate-800 mb-2">
              Ready to Post Your Ad?
            </h3>
            <p className="text-slate-600 mb-6">
              Join thousands selling on FindAm every day
            </p>
            <div className="flex flex-wrap gap-3 justify-center">
              <Link to={createPageUrl('PostAd')}>
                <Button className="bg-emerald-600 hover:bg-emerald-700">
                  <Plus className="w-4 h-4 mr-2" />
                  Post an Ad
                </Button>
              </Link>
              <Link to={createPageUrl('Listings')}>
                <Button variant="outline">
                  <List className="w-4 h-4 mr-2" />
                  View Listings
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </article>

      {/* Related Posts */}
      {filteredRelatedPosts.length > 0 && (
        <div className="mt-12">
          <h2 className="text-2xl font-bold text-slate-800 mb-6">Related Tips</h2>
          <div className="grid md:grid-cols-3 gap-6">
            {filteredRelatedPosts.map(relatedPost => (
              <Link
                key={relatedPost.id}
                to={createPageUrl('BlogPost') + `?slug=${relatedPost.slug}`}
                className="bg-white rounded-xl p-4 shadow-sm hover:shadow-md transition-all border border-slate-100 group"
              >
                {relatedPost.featured_image && (
                  <div className="aspect-video rounded-lg overflow-hidden mb-3 bg-slate-100">
                    <img 
                      src={relatedPost.featured_image} 
                      alt={relatedPost.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                  </div>
                )}
                <Badge className={`${categoryColors[relatedPost.category]} mb-2`}>
                  {categoryLabels[relatedPost.category]}
                </Badge>
                <h3 className="font-semibold text-slate-800 group-hover:text-emerald-600 transition-colors line-clamp-2">
                  {relatedPost.title}
                </h3>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}