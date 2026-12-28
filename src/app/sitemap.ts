import type { MetadataRoute } from 'next'

const SITE = 'https://luvymetrics.com.br'

export default function sitemap(): MetadataRoute.Sitemap {
  return ['', '/semijoias', '/maquiagem', '/parceiros', '/criar-conta', '/entrar', '/termos', '/privacidade'].map((p) => ({
    url: SITE + p,
    lastModified: new Date('2026-12-27'),
    changeFrequency: p === '' ? 'weekly' : 'monthly',
    priority: p === '' ? 1 : 0.5,
  }))
}
