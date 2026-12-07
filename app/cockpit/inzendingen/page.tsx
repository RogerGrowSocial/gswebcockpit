import Link from 'next/link'
import { can, requirePermission } from '@/lib/cockpit'
import { updateSubmissionStatus } from '@/app/cockpit/actions'
import { PageHeader, Panel, StatusBadge, STATUS_LABELS, formatDate } from '@/components/cockpit/ui'

export const dynamic = 'force-dynamic'
const STATUSES = ['new', 'in_progress', 'handled', 'spam', 'archived']

export default async function Submissions({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status = '' } = await searchParams
  const { supabase, website } = await requirePermission('submissions.view')
  const mayManage = await can('submissions.manage')

  let q = supabase
    .from('form_submissions')
    .select('id, data, status, page_path, created_at, is_test')
    .eq('website_id', website.id)
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .limit(200)
  if (STATUSES.includes(status)) q = q.eq('status', status)
  const { data } = await q

  return (
    <>
      <PageHeader title="Inzendingen" description="Demo aanvragen en contactformulieren van de website." />
      <nav aria-label="Filter op status" className="mb-4 flex flex-wrap gap-2 text-sm">
        {['', ...STATUSES].map((s) => (
          <Link
            key={s || 'all'}
            href={s ? `/cockpit/inzendingen?status=${s}` : '/cockpit/inzendingen'}
            aria-current={status === s ? 'page' : undefined}
            className={`rounded-full border px-3 py-1 ${status === s ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-foreground'}`}
          >
            {s ? STATUS_LABELS[s] ?? s : 'Alles'}
          </Link>
        ))}
      </nav>
      {!data?.length ? (
        <Panel><p className="text-sm text-muted-foreground">Geen inzendingen gevonden.</p></Panel>
      ) : (
        <ul className="flex flex-col gap-3">
          {data.map((s) => {
            const d = s.data as Record<string, string>
            return (
              <li key={s.id}>
                <Panel>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex flex-col gap-1">
                      <p className="font-semibold">{d.name} {d.company && <span className="font-normal text-muted-foreground">bij {d.company}</span>}</p>
                      <p className="text-sm">
                        <a href={`mailto:${d.email}`} className="text-primary">{d.email}</a>
                        {d.phone && <span className="text-muted-foreground"> {d.phone}</span>}
                      </p>
                      <p className="text-xs text-muted-foreground">{formatDate(s.created_at)} via {s.page_path || 'onbekend'}{s.is_test ? ' (test)' : ''}</p>
                    </div>
                    <StatusBadge status={s.status} />
                  </div>
                  {d.message && <p className="mt-3 whitespace-pre-line text-sm leading-relaxed">{d.message}</p>}
                  {mayManage && (
                    <form action={updateSubmissionStatus} className="mt-4 flex flex-wrap gap-2">
                      <input type="hidden" name="id" value={s.id} />
                      {STATUSES.filter((x) => x !== s.status).map((x) => (
                        <button key={x} name="status" value={x} className="rounded-md border border-border px-3 py-1.5 text-xs hover:bg-muted">
                          {STATUS_LABELS[x]}
                        </button>
                      ))}
                    </form>
                  )}
                </Panel>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
