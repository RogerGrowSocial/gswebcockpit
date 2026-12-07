import { ContactForm } from './contact-form'

export function ContactSection({ pagePath, standalone = false }: { pagePath: string; standalone?: boolean }) {
  const Heading = standalone ? 'h1' : 'h2'
  return (
    <section id="contact" className="bg-foreground">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-16 md:px-8 lg:grid-cols-2">
        <div className="flex flex-col gap-4">
          <Heading className="font-heading text-3xl font-bold text-background text-balance md:text-4xl">
            Zien hoe Robaws werkt voor jouw bedrijf?
          </Heading>
          <p className="max-w-md leading-relaxed text-background/75">
            Vraag een vrijblijvende demo aan. We laten zien hoe je planning, werkbonnen, projecten en facturatie in één systeem beheert.
          </p>
        </div>
        <div className="rounded-xl bg-background p-6 md:p-8">
          <ContactForm pagePath={pagePath} />
        </div>
      </div>
    </section>
  )
}
