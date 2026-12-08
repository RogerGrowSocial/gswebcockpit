export type SiteType = 'website' | 'webshop'
export type SiteStatus = 'live' | 'ontwikkeling' | 'gepland'

export type Site = {
  slug: string
  name: string
  type: SiteType
  status: SiteStatus
  description: string
  url?: string
  previewUrl?: string
  repo?: string
}

// Voeg een nieuwe website of webshop toe door hier een regel bij te zetten.
export const SITES: Site[] = [
  {
    slug: 'probouws',
    name: 'Probouws',
    type: 'website',
    status: 'ontwikkeling',
    description: 'Rebuild van probouws.nl met eigen cockpit voor pagina’s, nieuws en referenties.',
    url: 'https://www.probouws.nl',
    repo: 'https://github.com/RogerGrowSocial/gswebcockpit/tree/v0/gs-cockpit',
  },
  {
    slug: 'lammy-yarns',
    name: 'Lammy Yarns',
    type: 'webshop',
    status: 'gepland',
    description: 'B2B groothandelsshop met dealeraccounts, kleurkaarten en bestellen op rekening.',
  },
]

export const ADD_SITE_URL = 'https://github.com/RogerGrowSocial/gswebcockpit/edit/main/lib/sites.ts'
