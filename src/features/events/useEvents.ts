import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'

import { fetchEvents } from './api'
import { parseFilters, type EventFilters } from './filters'

/** Stable cache key: serialises the filters in a deterministic order. */
export function eventsQueryKey(filters: EventFilters) {
  return [
    'events',
    {
      q: filters.q,
      category: filters.category,
      price: filters.price,
      arrondissement: filters.arrondissement,
      page: filters.page,
    },
  ] as const
}

/**
 * Source of truth = URL. The hook reads the `searchParams`, derives the filters
 * and the cache key from them, then delegates fetch/cache/retry to TanStack
 * Query. `keepPreviousData` keeps the list from flickering when the page or a
 * filter changes (smooth transition).
 */
export function useEvents() {
  const [searchParams] = useSearchParams()
  const filters = parseFilters(searchParams)

  const query = useQuery({
    queryKey: eventsQueryKey(filters),
    queryFn: ({ signal }) => fetchEvents(filters, signal),
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60 * 5,
  })

  return { ...query, filters }
}
