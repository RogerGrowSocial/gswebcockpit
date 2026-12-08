import Link from 'next/link'
import { requireSuperAdmin } from '@/lib/cockpit'
import { PageHeader, Panel } from '@/components/cockpit/ui'
import { NewWebsiteForm } from '@/components/cockpit/new-website-form'

export const dynamic = 'force-dynamic'

export default async function NewWebsitePage() {
  const { supabase } = await requireSuperAdmin()
  const { data: orgs } = await supabase
    .from('organizations')
    .select('id, name')
    .eq('kind', 'client')
    .is('deleted_at', null)
    .order('name')

  return (
    <>
      <Link href="/cockpit" className="mb-4 inline-block text-sm text-muted-foreground hover:text-foreground">
        Terug naar alle websites
      </Link>
      <PageHeader title="Website toevoegen" description="Maak een nieuwe klantwebsite aan. Instellingen, branding en het domein worden direct klaargezet." />
      <Panel className="max-w-2xl">
        <NewWebsiteForm organizations={orgs ?? []} />
      </Panel>
    </>
  )
}
