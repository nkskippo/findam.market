import { useEffect } from 'react';

export default function GoogleTag() {
  useEffect(() => {
    // Check if already loaded
    if (document.querySelector('script[src*="googletagmanager.com/gtag"]')) {
      return;
    }

    // Add gtag.js script
    const gtagScript = document.createElement('script');
    gtagScript.async = true;
    gtagScript.src = 'https://www.googletagmanager.com/gtag/js?id=G-C58FYM14MW';
    document.head.appendChild(gtagScript);

    // Add inline script
    const inlineScript = document.createElement('script');
    inlineScript.innerHTML = `
      window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      gtag('js', new Date());
      gtag('config', 'G-C58FYM14MW');
    `;
    document.head.appendChild(inlineScript);
  }, []);

  return null;
}