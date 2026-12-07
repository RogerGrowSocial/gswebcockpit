import { can, requirePermission } from '@/lib/cockpit'
import { toggleRedirect } from '@/app/cockpit/actions'
import { PageHeader, Panel } from '@/components/cockpit/ui'
import { RedirectForm } from '@/components/cockpit/redirect-form'

export const dynamic = 'force-dynamic'

export default async function Redirects() {
  const { supabase, website } = await requirePermission('website.view')
  const mayManage = await can('redirects.manage')
  const { data } = await supabase
    .from('redirects')
    .select('id, source_path, destination, status_code, is_active, hit_count')
    .eq('website_id', website.id)
    .order('source_path')
    .limit(1000)

  return (
    <>
      <PageHeader title="Redirects" description="Stuur oude URLs door zodat bezoekers en Google niets kwijtraken." />
      {mayManage && <RedirectForm />}
      <div className="mt-4 overflow-x-auto rounded-lg border border-border bg-card">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-border bg-muted/60 text-xs text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">Van</th>
              <th scope="col" className="px-4 py-3 font-medium">Naar</th>
              <th scope="col" className="px-4 py-3 font-medium">Code</th>
              <th scope="col" className="px-4 py-3 font-medium">Hits</th>
              <th scope="col" className="px-4 py-3 font-medium"><span className="sr-only">Actie</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data?.map((r) => (
              <tr key={r.id} className={r.is_active ? '' : 'text-muted-foreground'}>
                <td className="px-4 py-3 font-mono text-xs">{r.source_path}</td>
                <td className="px-4 py-3 font-mono text-xs">{r.destination}</td>
                <td className="px-4 py-3">{r.status_code}</td>
                <td className="px-4 py-3">{r.hit_count}</td>
                <td className="px-4 py-3 text-right">
                  {mayManage && (
                    <form action={toggleRedirect}>
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="active" value={String(r.is_active)} />
                      <button className="text-xs text-primary">{r.is_active ? 'Uitzetten' : 'Aanzetten'}</button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!data?.length && <Panel className="border-0"><p className="text-sm text-muted-foreground">Nog geen redirects.</p></Panel>}
      </div>
    </>
  )
}
