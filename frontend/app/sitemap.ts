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

  // Dynamic blog posts
  const blogPosts = [
    'how-to-get-us-whatsapp-number-nigeria',
    'why-your-otp-is-not-arriving',
    'best-vpns-for-nigerians-2026',
  ].map((slug) => ({
    url: `${baseUrl}/blog/${slug}`,
    lastModified: new Date().toISOString(),
    changeFrequency: 'monthly' as const,
    priority: 0.7,
  }));

  return [...routes, ...blogPosts];
}