// frontend/app/sitemap.ts
import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://www.otp360.store';

  // Static public pages
  const routes = [
    '',
    '/about',
    '/blog',
    '/help',
    '/login',
    '/signup',
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date().toISOString(),
    changeFrequency: 'weekly' as const,
    priority:
      route === '' ? 1.0 :
      route === '/help' || route === '/blog' ? 0.9 :
      0.8,
  }));

  // Dynamic blog posts — must match slugs in app/blog/[slug]/BlogPostContent.tsx
  const blogPosts = [
    'what-is-otp-verification-2026',
    'us-whatsapp-number-nigeria-2026',
    'otp-not-arriving-fix-2026',
    'best-vpns-nigerians-2026',
    'social-media-logs-guide-2026',
    'textnow-logs-guide-2026',
    'virtual-number-rentals-2026',
    'gift-delivery-usa-canada-2026',
  ].map((slug) => ({
    url: `${baseUrl}/blog/${slug}`,
    lastModified: new Date().toISOString(),
    changeFrequency: 'monthly' as const,
    priority: 0.7,
  }));

  return [...routes, ...blogPosts];
}