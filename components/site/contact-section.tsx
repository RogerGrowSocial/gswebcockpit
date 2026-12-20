import { Check, Phone } from 'lucide-react'
import { CONTACT } from '@/lib/nav'
import { ContactForm } from './contact-form'

const DEMO_POINTS = [
  { title: 'Inzicht in jullie huidige werkwijze', text: 'We bespreken jullie processen en waar je tijd kunt besparen.' },
  { title: 'Een demo afgestemd op je bedrijf', text: 'Je ziet de Robaws-functies die voor jullie organisatie relevant zijn.' },
  { title: 'Persoonlijk advies over de volgende stap', text: 'We bespreken de inrichting, koppelingen en begeleiding bij de overstap.' },
]

export function ContactSection({ pagePath, standalone = false }: { pagePath: string; standalone?: boolean }) {
  const Heading = standalone ? 'h1' : 'h2'
  return (
    <section id="contact" className="bg-foreground">
      <div className="mx-auto grid max-w-7xl items-start gap-10 px-5 py-14 md:px-8 lg:grid-cols-2 lg:gap-16">
        <div className="flex flex-col gap-4">
          <Heading className="font-heading text-3xl font-bold text-background text-balance md:text-4xl">
            Zien hoe Robaws werkt voor jouw bedrijf?
          </Heading>
          <p className="max-w-md leading-relaxed text-background/75">
            Vraag een vrijblijvende demo aan. We laten zien hoe je planning, werkbonnen, projecten en facturatie in één systeem beheert.
          </p>
          {pagePath === '/' && (
            <div className="mt-4 flex max-w-lg flex-col gap-6">
              <ul className="grid gap-5">
                {DEMO_POINTS.map((point) => (
                  <li key={point.title} className="flex items-start gap-3">
                    <span className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                      <Check aria-hidden className="size-4" strokeWidth={2.5} />
                    </span>
                    <div className="space-y-1">
                      <p className="font-semibold text-background">{point.title}</p>
                      <p className="text-sm leading-relaxed text-background/75">{point.text}</p>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="flex flex-col gap-1 border-t border-background/15 pt-5">
                <p className="text-sm text-background/75">Liever direct een specialist spreken?</p>
                <a href={CONTACT.phoneHref} className="inline-flex items-center gap-2 self-start py-1 text-lg font-semibold text-background transition-colors hover:text-primary">
                  <Phone aria-hidden className="size-4 text-primary" />
                  {CONTACT.phone}
                </a>
                <p className="text-xs text-background/65">{CONTACT.hours}</p>
              </div>
            </div>
          )}
        </div>
        <div className="rounded-xl bg-background p-6 md:p-8">
          <ContactForm pagePath={pagePath} />
        </div>
      </div>
    </section>
  )
}
