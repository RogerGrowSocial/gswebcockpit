export type Img = { src: string; alt: string }

export type Cta = { label: string; href: string; variant: 'primary' | 'secondary' | 'link' }

export type Block =
  | { type: 'paragraph'; text: string }
  | { type: 'heading'; text: string }
  | { type: 'quote'; text: string }
  | { type: 'list'; items: string[] }
  | { type: 'image'; src: string; alt: string }

export type Item = {
  title: string
  text: string | null
  href: string | null
  image: Img | null
  meta: string | null
  list: string[] | null
  price: string | null
  priceMonthly?: string | null
  textMonthly?: string | null
}

export type SectionData = {
  v?: number
  kind: string
  eyebrow?: string | null
  heading: string | null
  level?: number
  lead?: string[]
  checks?: string[]
  highlight?: { value: string; label?: string } | null
  ctas?: Cta[]
  image?: Img | null
  logo?: Img | null
  images?: Img[]
  items?: Item[]
  faqs?: { q: string; a: string }[]
  quote?: { text: string; author: string | null; role: string | null; image: Img | null } | null
  video?: string | null
  blocks?: Block[]
  variant?: string
}
