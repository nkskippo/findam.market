import { useEffect } from 'react';

export default function SEOHead({
  title = 'FindAm - Buy, Sell & Find Anything in Cameroon',
  description = 'FindAm is Cameroon\'s trusted online marketplace. Buy, sell, rent houses, find jobs, services, and products in Douala, Yaoundé, Bamenda, Buea, and across Cameroon.',
  keywords = 'buy sell Cameroon, online marketplace Cameroon, houses for rent Cameroon, jobs in Cameroon, Douala marketplace, Yaoundé classifieds',
  image = 'https://findam.market/og-image.jpg',
  url,
  type = 'website',
  structuredData
}) {
  useEffect(() => {
    // Set page title
    document.title = title;

    // Set or update meta tags
    const metaTags = [
      { name: 'description', content: description },
      { name: 'keywords', content: keywords },
      { property: 'og:title', content: title },
      { property: 'og:description', content: description },
      { property: 'og:image', content: image },
      { property: 'og:type', content: type },
      { property: 'og:site_name', content: 'FindAm' },
      { property: 'og:locale', content: 'en_CM' },
      { property: 'og:locale:alternate', content: 'fr_CM' },
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:title', content: title },
      { name: 'twitter:description', content: description },
      { name: 'twitter:image', content: image },
      { name: 'twitter:site', content: '@FindAmMarket' },
      { name: 'twitter:creator', content: '@FindAmMarket' },
      { name: 'robots', content: 'index, follow' },
      { name: 'googlebot', content: 'index, follow' },
      { name: 'geo.region', content: 'CM' },
      { name: 'geo.placename', content: 'Cameroon' }
    ];

    if (url) {
      metaTags.push({ property: 'og:url', content: url });
    }

    metaTags.forEach(({ name, property, content }) => {
      const selector = name ? `meta[name="${name}"]` : `meta[property="${property}"]`;
      let tag = document.querySelector(selector);
      
      if (!tag) {
        tag = document.createElement('meta');
        if (name) tag.name = name;
        if (property) tag.setAttribute('property', property);
        document.head.appendChild(tag);
      }
      tag.content = content;
    });

    // Canonical URL (ensure unique)
    if (url) {
      let canonical = document.querySelector('link[rel="canonical"]');
      if (!canonical) {
        canonical = document.createElement('link');
        canonical.rel = 'canonical';
        document.head.appendChild(canonical);
      }
      canonical.href = url;
    }

    // Hreflang tags for multilingual SEO
    if (url) {
      const baseUrl = url.split('?')[0];
      
      let hreflangEn = document.querySelector('link[hreflang="en"]');
      if (!hreflangEn) {
        hreflangEn = document.createElement('link');
        hreflangEn.rel = 'alternate';
        hreflangEn.hreflang = 'en';
        document.head.appendChild(hreflangEn);
      }
      hreflangEn.href = baseUrl;
      
      let hreflangFr = document.querySelector('link[hreflang="fr"]');
      if (!hreflangFr) {
        hreflangFr = document.createElement('link');
        hreflangFr.rel = 'alternate';
        hreflangFr.hreflang = 'fr';
        document.head.appendChild(hreflangFr);
      }
      hreflangFr.href = baseUrl + (baseUrl.includes('?') ? '&' : '?') + 'lang=fr';
    }

    // Add structured data with unique ID to prevent overwriting
    if (structuredData) {
      let script = document.getElementById('seo-structured-data');
      if (!script) {
        script = document.createElement('script');
        script.id = 'seo-structured-data';
        script.type = 'application/ld+json';
        document.head.appendChild(script);
      }
      script.textContent = JSON.stringify(structuredData);
    }

    // Cleanup
    return () => {
      // Optional: Remove tags on unmount if needed
    };
  }, [title, description, keywords, image, url, type, structuredData]);

  return null;
}