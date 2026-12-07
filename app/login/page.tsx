import type { Metadata } from 'next'
import { LoginForm } from './login-form'

export const metadata: Metadata = {
  title: 'Inloggen | GrowSocial Website Cockpit',
  robots: { index: false, follow: false },
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>
}) {
  const { next, error } = await searchParams

  return (
    <main className="flex min-h-svh items-center justify-center bg-muted px-4 py-12">
      <div className="flex w-full max-w-sm flex-col gap-8 rounded-lg border border-border bg-card p-8 shadow-sm">
        <div className="flex flex-col gap-2">
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            GrowSocial
          </p>
          <h1 className="text-2xl font-semibold text-card-foreground text-balance">
            Website Cockpit
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Log in met je account om websites te beheren.
          </p>
        </div>
        {error === 'callback' && (
          <p role="alert" className="text-sm text-destructive">
            De inloglink is verlopen of ongeldig. Log opnieuw in.
          </p>
        )}
        <LoginForm next={next} />
      </div>
    </main>
  )
}
