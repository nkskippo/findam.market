import { useEffect } from 'react';

export default function StructuredData({ type, data }) {
  useEffect(() => {
    let structuredData = {};

    switch (type) {
      case 'organization':
        structuredData = {
          "@context": "https://schema.org",
          "@type": "Organization",
          "name": "FindAm",
          "url": "https://findam.market",
          "logo": "https://findam.market/logo.png",
          "description": "Cameroon's trusted online marketplace for buying, selling, and renting",
          "foundingLocation": {
            "@type": "Place",
            "address": {
              "@type": "PostalAddress",
              "addressCountry": "CM"
            }
          },
          "sameAs": [
            "https://facebook.com/findam",
            "https://twitter.com/findam",
            "https://instagram.com/findam"
          ]
        };
        break;

      case 'product':
        if (data) {
          structuredData = {
            "@context": "https://schema.org",
            "@type": "Product",
            "name": data.title,
            "description": data.description,
            "image": data.media?.map(m => m.url) || data.images || [],
            "brand": {
              "@type": "Brand",
              "name": data.product_brand || "FindAm Seller"
            },
            "offers": {
              "@type": "Offer",
              "price": data.price?.toString() || "0",
              "priceCurrency": "XAF",
              "availability": data.status === 'active' 
                ? "https://schema.org/InStock" 
                : "https://schema.org/OutOfStock",
              "url": `https://findam.market/AdDetails?id=${data.id}`,
              "itemCondition": data.product_condition 
                ? `https://schema.org/${data.product_condition === 'used' ? 'UsedCondition' : 'NewCondition'}`
                : "https://schema.org/NewCondition",
              "seller": {
                "@type": "Organization",
                "name": data.shop_name || data.seller_name || "FindAm Seller"
              }
            },
            "aggregateRating": data.rating ? {
              "@type": "AggregateRating",
              "ratingValue": data.rating,
              "reviewCount": data.reviewCount || 1
            } : undefined
          };
        }
        break;

      case 'breadcrumb':
        if (data && data.items) {
          structuredData = {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            "itemListElement": data.items.map((item, index) => ({
              "@type": "ListItem",
              "position": index + 1,
              "name": item.name,
              "item": item.url
            }))
          };
        }
        break;

      case 'website':
        structuredData = {
          "@context": "https://schema.org",
          "@type": "WebSite",
          "name": "FindAm",
          "url": "https://findam.market",
          "potentialAction": {
            "@type": "SearchAction",
            "target": "https://findam.market/Listings?search={search_term_string}",
            "query-input": "required name=search_term_string"
          }
        };
        break;

      case 'localbusiness':
        if (data) {
          structuredData = {
            "@context": "https://schema.org",
            "@type": "LocalBusiness",
            "name": data.shop_name,
            "image": data.logo || data.shop_logo,
            "address": {
              "@type": "PostalAddress",
              "addressLocality": data.city,
              "addressCountry": "CM"
            },
            "url": `https://findam.market/VendorShop?seller=${data.id}`,
            "telephone": data.phone || data.whatsapp
          };
        }
        break;

      case 'classified':
        if (data) {
          structuredData = {
            "@context": "https://schema.org",
            "@type": "ClassifiedAd",
            "name": data.title,
            "description": data.description,
            "datePosted": data.created_date,
            "price": data.price?.toString() || "0",
            "priceCurrency": "XAF",
            "url": `https://findam.market/AdDetails?id=${data.id}`
          };
        }
        break;

      default:
        return;
    }

    const scriptId = `structured-data-${type}`;
    const existingScript = document.getElementById(scriptId);
    
    if (existingScript) {
      existingScript.remove();
    }

    const script = document.createElement('script');
    script.id = scriptId;
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(structuredData);

    document.head.appendChild(script);

    return () => {
      const el = document.getElementById(scriptId);
      if (el) el.remove();
    };
  }, [type, data]);

  return null;
}