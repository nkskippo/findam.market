// Serve robots.txt to allow search engine crawling
Deno.serve(async (req) => {
  const robotsTxt = `User-agent: *
Allow: /

User-agent: Googlebot
Allow: /

User-agent: Bingbot
Allow: /

User-agent: Slurp
Allow: /

Sitemap: ${new URL(req.url).origin}/sitemap.xml

# Allow all search engines to crawl all pages
# No restrictions on crawl rate`;

  return new Response(robotsTxt, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain',
      'Cache-Control': 'public, max-age=86400'
    }
  });
});