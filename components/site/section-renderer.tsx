import Link from 'next/link'
import type { Block, Section } from '@/lib/site'

function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case 'heading':
      return <h3 className="font-heading text-xl font-bold text-foreground text-balance">{block.text}</h3>
    case 'quote':
      return (
        <blockquote className="border-l-4 border-accent pl-5 text-lg italic leading-relaxed text-foreground">
          {block.text}
        </blockquote>
      )
    case 'list':
      return (
        <ul className="flex flex-col gap-2">
          {block.items.map((item, i) => (
            <li key={i} className="flex gap-3 leading-relaxed text-muted-foreground">
              <span aria-hidden className="mt-2.5 size-1.5 shrink-0 rounded-full bg-primary" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      )
    case 'image':
      return (
        <img
          src={block.src || '/placeholder.svg'}
          alt={block.alt}
          loading="lazy"
          className="h-auto max-h-[480px] w-full rounded-lg bg-muted object-contain"
        />
      )
    default:
      return <p className="leading-relaxed text-muted-foreground text-pretty">{block.text}</p>
  }
}

function Hero({ section, isHome }: { section: Section; isHome: boolean }) {
  const { heading, blocks } = section.content
  const image = blocks.find((b) => b.type === 'image') as Extract<Block, { type: 'image' }> | undefined
  const textBlocks = blocks.filter((b) => b.type !== 'image').slice(0, 3)
  return (
    <section className="bg-secondary">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-16 md:px-8 md:py-24 lg:grid-cols-2">
        <div className="flex flex-col gap-6">
          <h1 className="font-heading text-4xl font-extrabold leading-tight text-foreground text-balance md:text-5xl">
            {heading}
          </h1>
          {textBlocks.map((b, i) => (
            <BlockView key={i} block={b} />
          ))}
          <div className="flex flex-wrap gap-3">
            <Link
              href="/contact"
              className="rounded-md bg-primary px-5 py-3 font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              {isHome ? 'Plan een gratis demo' : 'Neem contact op'}
            </Link>
            <Link
              href="/oplossingen"
              className="rounded-md border border-foreground/20 px-5 py-3 font-semibold text-foreground hover:bg-background"
            >
              Bekijk oplossingen
            </Link>
          </div>
        </div>
        {image && (
          <img src={image.src || '/placeholder.svg'} alt={image.alt} className="h-auto w-full rounded-xl object-contain" />
        )}
      </div>
    </section>
  )
}

export function SectionRenderer({ sections, isHome }: { sections: Section[]; isHome: boolean }) {
  return (
    <>
      {sections.map((section, index) => {
        if (section.section_type === 'hero') return <Hero key={section.id} section={section} isHome={isHome} />
        const { heading, blocks } = section.content
        if (!heading && !blocks.length) return null
        const Tag = section.content.level === 1 ? 'h1' : 'h2'
        return (
          <section key={section.id} className={index % 2 === 1 ? 'bg-background' : 'bg-secondary/50'}>
            <div className="mx-auto flex max-w-3xl flex-col gap-5 px-5 py-14 md:px-8">
              {heading && (
                <Tag className="font-heading text-3xl font-bold text-foreground text-balance">{heading}</Tag>
              )}
              {blocks.map((b, i) => (
                <BlockView key={i} block={b} />
              ))}
            </div>
          </section>
        )
      })}
    </>
  )
}
