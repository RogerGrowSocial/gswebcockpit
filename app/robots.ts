import type { MetadataRoute } from 'next'
import { getWebsite, siteIsIndexable } from '@/lib/site'

export default async function robots(): Promise<MetadataRoute.Robots> {
  const site = await getWebsite()
  if (!siteIsIndexable(site?.status)) {
    return { rules: { userAgent: '*', disallow: '/' } }
  }
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/cockpit', '/login', '/auth'] },
    sitemap: 'https://www.probouws.nl/sitemap.xml',
  }
}
