import { CollectionList } from '@/components/cockpit/collection-list'

export const dynamic = 'force-dynamic'

export default async function NewsCockpitPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = '' } = await searchParams
  return <CollectionList kind="news" q={q} />
}
