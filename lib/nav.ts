export type NavLink = { label: string; href: string; description?: string }

const sol = (label: string, slug: string): NavLink => ({ label, href: `/oplossingen/${slug}` })

export const AUDIENCE_GROUPS: { title: string; links: NavLink[] }[] = [
  {
    title: 'Bouw',
    links: [
      sol('Bouw- en aannemersbedrijf', 'erp-software-bouw'),
      sol('Schilders', 'software-voor-schilders'),
      sol('Dakdekkers', 'software-voor-dakdekkers'),
      sol('Afbouw', 'software-voor-afbouwbedrijven'),
      sol('Vloerenbedrijven', 'software-voor-vloerenbedrijven'),
      sol('Gevelbedrijven', 'software-voor-gevelbedrijven'),
      sol('Renovatiebedrijven', 'software-voor-renovatiebedrijven'),
      sol('Sloopbedrijven', 'software-voor-sloopbedrijven'),
      sol('Mutatieonderhoud', 'software-voor-mutatieonderhoud'),
      sol('Reparatie & onderhoud', 'software-voor-reparatie-en-onderhoudsbedrijven'),
      sol('Timmerbedrijven', 'software-voor-timmerbedrijven'),
      sol('Kozijnenbedrijven', 'software-voor-kozijnenbedrijven'),
      sol('Prefab bouwen', 'software-voor-prefab-bouwbedrijven'),
    ],
  },
  {
    title: 'Installatie',
    links: [
      sol('Installatiebedrijf', 'erp-software-installatiebedrijven'),
      sol('Warmtepompbedrijven', 'software-voor-warmtepompbedrijven'),
      sol('Beveiligingsinstallateurs', 'software-voor-beveiligingsinstallateurs'),
      sol('Brandmeldinstallateurs', 'software-voor-brandmeldinstallateurs'),
      sol('Laadpaalinstallateurs', 'software-voor-laadpaalinstallateurs'),
      sol('Service- & onderhoudsbedrijven', 'software-voor-service-en-onderhoudsbedrijven'),
      sol('Elektrotechniek', 'software-voor-elektrotechnische-installatiebedrijven'),
      sol('Loodgietersbedrijven', 'software-voor-loodgietersbedrijven'),
      sol('Klimaat & HVAC', 'software-voor-klimaat-en-hvac-bedrijven'),
      sol('CV & verwarming', 'software-voor-cv-en-verwarmingsbedrijven'),
      sol('Sanitairbedrijven', 'software-voor-sanitairbedrijven'),
      sol('Zonnepanelenbedrijven', 'software-voor-zonnepanelenbedrijven'),
      sol('Regeltechniek', 'software-voor-regeltechniekbedrijven'),
    ],
  },
  {
    title: 'Infra',
    links: [
      sol('Infrabedrijf', 'software-voor-infra'),
      sol('Grondverzetbedrijven', 'software-voor-grondverzetbedrijven'),
      sol('Wegenbouwbedrijven', 'software-voor-wegenbouwbedrijven'),
      sol('Kabel- & leidingbedrijven', 'software-voor-kabel-en-leidingbedrijven'),
      sol('Rioolbedrijven', 'software-voor-rioolbedrijven'),
      sol('Groenvoorziening', 'software-voor-groenvoorzieningsbedrijven'),
      sol('Civiele aannemers', 'software-voor-civiele-aannemers'),
      sol('Bestratingsbedrijven', 'software-voor-bestratingsbedrijven'),
    ],
  },
]

export const FEATURE_LINKS: NavLink[] = [
  { label: 'Projecten', description: 'Overzicht van al je werk', href: '/functie/projecten' },
  { label: 'Calculatie', description: 'Snel en scherp begroten', href: '/functie/calculaties' },
  { label: 'Planning', description: 'Plan mensen en materieel', href: '/functie/planning' },
  { label: 'Facturatie', description: 'Factureer in een klik', href: '/functie/facturatie' },
  { label: 'Urenregistratie', description: 'Uren direct verwerkt', href: '/functie/urenregistratie-en-hrm' },
  { label: 'Inkoop & magazijn', description: 'Grip op materiaal', href: '/functie/bestellingen-en-voorraad' },
  { label: 'Werkbonnen & app', description: 'Alles onderweg geregeld', href: '/functie/mobiele-werkbon' },
  { label: 'Rapportages', description: 'Inzicht in je marge', href: '/functie/dashboards-en-workflows' },
]

export const MORE_LINKS: NavLink[] = [
  { label: 'Integraties', description: 'Koppel je favoriete tools', href: '/integraties' },
  { label: 'Wappy', description: 'De app voor op de bouw', href: '/wappy' },
  { label: 'Robaws', description: 'Ons platform', href: '/robaws' },
  { label: 'Over ons', description: 'Wie we zijn', href: '/over-ons' },
  { label: 'Contact', description: 'Neem contact op', href: '/contact' },
  { label: 'Referenties', description: 'Klanten aan het woord', href: '/referenties' },
]

export type MegaKey = 'audience' | 'features' | 'more'

export const MAIN_NAV: ({ label: string; href: string; mega?: undefined } | { label: string; mega: MegaKey; href?: undefined })[] = [
  { label: 'Voor wie', mega: 'audience' },
  { label: 'Prijzen', href: '/prijzen' },
  { label: 'Functies', mega: 'features' },
  { label: 'Referenties', href: '/referenties' },
  { label: "Video's", href: '/videos' },
  { label: 'Nieuws', href: '/nieuws' },
  { label: 'Meer', mega: 'more' },
]

export const CONTACT = {
  phone: '088 244 46 90',
  phoneHref: 'tel:+31882444690',
  email: 'info@probouws.nl',
  hours: 'Ma t/m vr van 08:00 tot 17:00 uur bereikbaar.',
  demoHref: '/demo-aanvragen',
  loginHref: 'https://app.robaws.com/',
}
