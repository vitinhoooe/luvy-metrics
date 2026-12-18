import type { MetadataRoute } from 'next'

const SITE = 'https://luvymetrics.com.br'

export default function sitemap(): MetadataRoute.Sitemap {
  return ['', '/parceiros', '/criar-conta', '/entrar', '/termos', '/privacidade'].map((p) => ({
    url: SITE + p,
    lastModified: new Date('2026-11-30'),
    changeFrequency: p === '' ? 'weekly' : 'monthly',
    priority: p === '' ? 1 : 0.5,
  }))
}
