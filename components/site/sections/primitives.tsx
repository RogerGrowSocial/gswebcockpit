import Link from 'next/link'
import { ArrowRight, Check, Phone } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Block, Cta, Img } from './types'

export function safeHref(href: string | null | undefined) {
  if (!href) return null
  if (href.startsWith('/') && !href.startsWith('//')) return href
  if (/^(https?:|mailto:|tel:)/i.test(href)) return href
  if (href.startsWith('#')) return href
  return null
}

export function SmartLink({
  href,
  className,
  children,
  ...rest
}: { href: string; className?: string; children: React.ReactNode } & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>) {
  if (href.startsWith('/') || href.startsWith('#')) {
    return (
      <Link href={href} className={className} {...rest}>
        {children}
      </Link>
    )
  }
  return (
    <a href={href} className={className} target="_blank" rel="noopener noreferrer" {...rest}>
      {children}
    </a>
  )
}

export function Container({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn('mx-auto w-full max-w-7xl px-5 md:px-8', className)}>{children}</div>
}

export function Eyebrow({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={cn('flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-primary', className)}>
      <span aria-hidden className="h-0.5 w-6 rounded-full bg-primary" />
      {children}
    </p>
  )
}

export function Heading({
  level = 2,
  children,
  className,
}: {
  level?: number
  children: React.ReactNode
  className?: string
}) {
  const base = 'font-heading font-extrabold tracking-tight text-foreground text-balance'
  if (level === 1)
    return <h1 className={cn(base, 'text-4xl leading-[1.08] md:text-5xl lg:text-6xl', className)}>{children}</h1>
  return <h2 className={cn(base, 'text-3xl leading-tight md:text-4xl', className)}>{children}</h2>
}

export function SectionIntro({
  eyebrow,
  heading,
  lead,
  level = 2,
  center,
}: {
  eyebrow?: string | null
  heading?: string | null
  lead?: string[]
  level?: number
  center?: boolean
}) {
  if (!eyebrow && !heading && !lead?.length) return null
  return (
    <div className={cn('flex max-w-3xl flex-col gap-4', center && 'mx-auto items-center text-center')}>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      {heading && <Heading level={level}>{heading}</Heading>}
      {lead?.map((p, i) => (
        <p key={i} className="text-lg leading-relaxed text-muted-foreground text-pretty">
          {p}
        </p>
      ))}
    </div>
  )
}

export function Ctas({ ctas, className, inverted }: { ctas?: Cta[]; className?: string; inverted?: boolean }) {
  const valid = (ctas ?? []).filter((c) => c.label && safeHref(c.href)).slice(0, 3)
  if (!valid.length) return null
  return (
    <div className={cn('flex flex-wrap items-center gap-3', className)}>
      {valid.map((c, i) => {
        const href = safeHref(c.href)!
        if (c.variant === 'link')
          return (
            <SmartLink
              key={i}
              href={href}
              className={cn(
                'group inline-flex items-center gap-1.5 px-1 py-3 font-semibold',
                inverted ? 'text-background' : 'text-primary',
              )}
            >
              {c.label}
              <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5" />
            </SmartLink>
          )
        return (
          <SmartLink
            key={i}
            href={href}
            className={cn(
              'inline-flex items-center justify-center gap-2 rounded-lg px-6 py-3.5 text-base font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-2',
              c.variant === 'primary'
                ? 'bg-primary text-primary-foreground shadow-sm hover:-translate-y-0.5 hover:shadow-md'
                : inverted
                  ? 'border border-background/30 text-background hover:bg-background/10'
                  : 'border border-border bg-background text-foreground hover:border-foreground/30',
            )}
          >
            {href.startsWith('tel:') && <Phone aria-hidden className="size-4" />}
            {c.label}
            {c.variant === 'primary' && !href.startsWith('tel:') && <ArrowRight aria-hidden className="size-4" />}
          </SmartLink>
        )
      })}
    </div>
  )
}

export function CheckList({ items, columns }: { items?: string[]; columns?: boolean }) {
  if (!items?.length) return null
  return (
    <ul className={cn('grid gap-3', columns && items.length > 5 && 'sm:grid-cols-2 sm:gap-x-8')}>
      {items.map((item, i) => (
        <li key={i} className="flex items-start gap-3 leading-relaxed text-foreground">
          <span aria-hidden className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10">
            <Check className="size-3.5 text-primary" strokeWidth={3} />
          </span>
          <span className="text-pretty">{item}</span>
        </li>
      ))}
    </ul>
  )
}

export function Picture({ image, className, eager }: { image: Img; className?: string; eager?: boolean }) {
  return (
    <img
      src={image.src || '/placeholder.svg'}
      alt={image.alt || ''}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      className={cn('h-auto w-full', className)}
    />
  )
}

export function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case 'heading':
      return <h3 className="mt-4 font-heading text-2xl font-bold text-foreground text-balance">{block.text}</h3>
    case 'quote':
      return (
        <blockquote className="my-2 rounded-xl bg-secondary px-6 py-5 text-lg font-medium leading-relaxed text-foreground">
          {block.text}
        </blockquote>
      )
    case 'list':
      return <CheckList items={block.items} />
    case 'image':
      return <Picture image={block} className="my-2 max-h-[520px] rounded-xl object-contain" />
    default:
      return <p className="text-lg leading-relaxed text-muted-foreground text-pretty">{block.text}</p>
  }
}
