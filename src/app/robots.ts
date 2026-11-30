import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/painel', '/conta', '/planos', '/auth/'] },
    sitemap: 'https://luvymetrics.com.br/sitemap.xml',
  }
}
