import { CollectionList } from '@/components/cockpit/collection-list'

export const dynamic = 'force-dynamic'

export default async function ReferencesCockpitPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = '' } = await searchParams
  return <CollectionList kind="reference" q={q} />
}
