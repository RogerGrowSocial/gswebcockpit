import type { Section } from '@/lib/site'
import { HeroSection } from './sections/hero'
import { ChecklistSection, CtaSection, ProseSection, QuoteSection, SplitSection, VideoSection } from './sections/content'
import { CardsSection, FaqSection, LogosSection } from './sections/collections'
import type { SectionData } from './sections/types'

function normalize(section: Section): SectionData {
  const c = section.content as SectionData
  if (c?.v === 2) return c
  return { kind: section.section_type === 'hero' ? 'hero' : 'prose', heading: c?.heading ?? null, level: c?.level, blocks: c?.blocks ?? [] }
}

export function SectionRenderer({ sections, isHome }: { sections: Section[]; isHome: boolean }) {
  let splitCount = 0
  return (
    <>
      {sections.map((section, index) => {
        const data = normalize(section)
        switch (data.kind) {
          case 'hero':
            if (index === 0) return <HeroSection key={section.id} data={data} isHome={isHome} />
            return <SplitSection key={section.id} data={data} flip={false} />
          case 'split':
            return <SplitSection key={section.id} data={data} flip={splitCount++ % 2 === 1} />
          case 'cards':
            if (data.video) return <VideoSection key={section.id} data={data} />
            return <CardsSection key={section.id} data={data} />
          case 'logos':
            return <LogosSection key={section.id} data={data} />
          case 'faq':
            return <FaqSection key={section.id} data={data} />
          case 'quote':
            return <QuoteSection key={section.id} data={data} />
          case 'video':
            return <VideoSection key={section.id} data={data} />
          case 'cta':
            return <CtaSection key={section.id} data={data} />
          case 'checklist':
            return <ChecklistSection key={section.id} data={data} />
          default:
            return <ProseSection key={section.id} data={data} />
        }
      })}
    </>
  )
}
