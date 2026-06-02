import type { MetadataRoute } from 'next'

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://chessclear.com'

  const routes = [
    { url: '/', changeFrequency: 'weekly' as const, priority: 1.0 },
    { url: '/analyze', changeFrequency: 'monthly' as const, priority: 0.9 },
    { url: '/play', changeFrequency: 'monthly' as const, priority: 0.8 },
    { url: '/puzzles', changeFrequency: 'weekly' as const, priority: 0.8 },
    { url: '/puzzles/blitz', changeFrequency: 'monthly' as const, priority: 0.7 },
    { url: '/wrapped', changeFrequency: 'yearly' as const, priority: 0.7 },
    { url: '/about', changeFrequency: 'monthly' as const, priority: 0.5 },
    { url: '/contact', changeFrequency: 'monthly' as const, priority: 0.4 },
    { url: '/privacy-policy', changeFrequency: 'yearly' as const, priority: 0.3 },
    { url: '/terms', changeFrequency: 'yearly' as const, priority: 0.3 },
    { url: '/settings', changeFrequency: 'monthly' as const, priority: 0.3 },
    { url: '/attributions', changeFrequency: 'yearly' as const, priority: 0.2 },
  ]

  return routes.map(({ url, changeFrequency, priority }) => ({
    url: `${siteUrl}${url}`,
    lastModified: new Date(),
    changeFrequency,
    priority,
  }))
}
