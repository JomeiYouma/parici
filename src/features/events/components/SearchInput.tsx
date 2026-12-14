import { Search, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

import { useDebouncedValue } from '@/shared/lib/useDebouncedValue'

import { applyFilters } from '../filters'

/**
 * Search field. Local input → 300 ms debounce → `setSearchParams` (replace, so
 * the history is not polluted on every keystroke). The URL stays the source of
 * truth; the field resyncs ONLY when the URL changes from outside (reset, shared
 * link), never in response to its own write, otherwise a keystroke typed during
 * a refresh would be overwritten.
 */
export function SearchInput() {
  const [searchParams, setSearchParams] = useSearchParams()
  const urlQuery = searchParams.get('q') ?? ''
  const [value, setValue] = useState(urlQuery)
  const debounced = useDebouncedValue(value, 300)

  // Last value THIS field synced to the URL: tells our own updates apart from a
  // URL change coming from elsewhere.
  const lastSynced = useRef(urlQuery)

  // Push the debounced value to the URL when it differs from the last sync.
  useEffect(() => {
    if (debounced === lastSynced.current) return
    lastSynced.current = debounced
    setSearchParams((prev) => applyFilters(prev, { q: debounced }), {
      replace: true,
    })
  }, [debounced, setSearchParams])

  // Only adopt the URL value when it is external (≠ what we pushed). Avoids
  // wiping out typing in progress while the list refreshes.
  useEffect(() => {
    if (urlQuery !== lastSynced.current) {
      lastSynced.current = urlQuery
      setValue(urlQuery)
    }
  }, [urlQuery])

  return (
    <div className="relative">
      <Search
        className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-ink-muted"
        aria-hidden
      />
      <input
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Rechercher un concert, une expo, un spectacle…"
        aria-label="Rechercher un événement"
        className="h-12 w-full rounded-full border border-surface-border bg-surface pl-12 pr-11 text-base text-navy shadow-sm outline-none transition-colors placeholder:text-ink-muted/80 focus:border-magenta focus-visible:outline-2 focus-visible:outline-magenta"
      />
      {value && (
        <button
          type="button"
          onClick={() => setValue('')}
          aria-label="Effacer la recherche"
          className="absolute right-3 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-ink-muted transition-colors hover:bg-navy/5 hover:text-navy"
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  )
}
