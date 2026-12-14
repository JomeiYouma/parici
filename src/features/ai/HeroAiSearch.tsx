import { Info, Loader2, Search, Sparkles } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { useSearchParams } from 'react-router-dom'

import { scrollToEvents } from '@/features/events/anchor'
import { applyFilters } from '@/features/events/filters'

import { isAiEnabled, requestAiFilters } from './aiSearch'

/**
 * Search by wish, embedded discreetly in the hero (replaces the badge).
 * The LLM turns the wish into filters; without a key (or on error) it falls
 * back to a keyword search. Either way the user gets results and is taken to
 * the list.
 */
export function HeroAiSearch() {
  const [, setSearchParams] = useSearchParams()
  const [prompt, setPrompt] = useState('')
  const [loading, setLoading] = useState(false)
  const [hint, setHint] = useState<string | null>(null)

  // The notification closes by itself after a few seconds.
  useEffect(() => {
    if (!hint) return
    const timer = setTimeout(() => setHint(null), 6000)
    return () => clearTimeout(timer)
  }, [hint])

  const keywordSearch = (text: string) =>
    setSearchParams((prev) =>
      applyFilters(prev, {
        q: text,
        category: '',
        price: 'all',
        arrondissement: null,
      }),
    )

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const text = prompt.trim()
    if (!text || loading) return

    setHint(null)

    if (!isAiEnabled()) {
      keywordSearch(text)
      scrollToEvents()
      return
    }

    setLoading(true)
    const result = await requestAiFilters(text)
    setLoading(false)

    if (result.status === 'ok') {
      setSearchParams((prev) => applyFilters(prev, result.filters))
      setHint(result.explanation)
    } else {
      keywordSearch(text)
      if (result.status === 'not_configured') {
        setHint('Clé OpenAI non configurée.')
      } else {
        setHint(result.message)
      }
    }
    scrollToEvents()
  }

  return (
    <div className="mx-auto w-full max-w-md">
      <form onSubmit={submit} className="relative">
        <label htmlFor="hero-ai" className="sr-only">
          Décrivez l’événement que vous cherchez
        </label>
        <input
          id="hero-ai"
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Décrivez votre envie de sortie…"
          maxLength={400}
          className="h-12 w-full rounded-full border border-surface-border bg-surface/85 pl-12 pr-14 text-base text-navy shadow-sm backdrop-blur outline-none transition-colors placeholder:text-ink-muted focus:border-magenta focus-visible:outline-2 focus-visible:outline-magenta"
        />
        {/* After the input in the DOM (and z-10) so it sits ABOVE the input background */}
        <Sparkles
          className="pointer-events-none absolute left-4 top-1/2 z-10 size-5 -translate-y-1/2 fill-magenta text-magenta"
          aria-hidden
        />
        <button
          type="submit"
          disabled={loading || !prompt.trim()}
          aria-label="Lancer la recherche"
          className="absolute right-1.5 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-magenta text-white transition-colors hover:bg-magenta-strong focus-visible:outline-2 focus-visible:outline-magenta disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="size-4 animate-spin motion-reduce:animate-none" />
          ) : (
            <Search className="size-4" />
          )}
        </button>
      </form>

      {hint &&
        createPortal(
          <div
            className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4"
            role="status"
            aria-live="polite"
          >
            <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-surface-border bg-surface px-4 py-2.5 text-sm font-medium text-navy shadow-lg">
              <Info className="size-4 shrink-0 text-magenta" aria-hidden />
              <span>{hint}</span>
            </div>
          </div>,
          document.body,
        )}
    </div>
  )
}
