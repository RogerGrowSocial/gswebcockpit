import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Figtree, Inter } from 'next/font/google'
import { BackToTop } from '@/components/site/back-to-top'
import { CookieBanner } from '@/components/site/cookie-banner'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const figtree = Figtree({ subsets: ['latin'], variable: '--font-figtree', weight: ['600', '700', '800'] })

export const metadata: Metadata = {
  metadataBase: new URL('https://www.probouws.nl'),
  title: {
    default: 'Probouws | Online voor bouw & techniek',
    template: '%s',
  },
  description:
    'Gebruiksvriendelijke, moderne en flexibele bedrijfssoftware voor de bouw en techniek. Altijd de juiste gegevens bij de hand met Robaws.',
  generator: 'v0.app',
}

export const viewport: Viewport = {
  themeColor: '#eb620d',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="nl" className={`${inter.variable} ${figtree.variable} bg-background`}>
      <body className="font-sans antialiased">
        {children}
        <BackToTop />
        <CookieBanner />
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
