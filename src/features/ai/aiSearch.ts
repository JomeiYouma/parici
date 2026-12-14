import { CATEGORIES, type PriceFilter } from '@/features/events/constants'

/** Filters suggested by the AI, already clamped to the domain. */
export interface AiFilters {
  q: string
  category: string
  price: PriceFilter
  arrondissement: number | null
}

export type AiSearchResult =
  | { status: 'ok'; filters: AiFilters; explanation: string | null }
  | { status: 'not_configured' }
  | { status: 'error'; message: string }

const PRICES: PriceFilter[] = ['all', 'gratuit', 'payant']

/** Client-side defence: revalidate whatever the server returns. */
function normalize(raw: Record<string, unknown>): AiFilters {
  const price = PRICES.includes(raw.price as PriceFilter)
    ? (raw.price as PriceFilter)
    : 'all'
  const category =
    typeof raw.category === 'string' &&
    (CATEGORIES as readonly string[]).includes(raw.category)
      ? raw.category
      : ''
  const arr = Number(raw.arrondissement)
  const arrondissement =
    Number.isInteger(arr) && arr >= 1 && arr <= 20 ? arr : null
  const q = typeof raw.q === 'string' ? raw.q.trim() : ''
  return { q, category, price, arrondissement }
}

/**
 * Asks the backend to turn a wish into filters. Never throws: every case (not
 * configured, unavailable locally, network error) is returned as a status.
 */
export async function requestAiFilters(
  prompt: string,
): Promise<AiSearchResult> {
  let response: Response
  try {
    response = await fetch('/api/ai-search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt }),
    })
  } catch {
    return {
      status: 'error',
      message: 'Impossible de contacter la recherche IA.',
    }
  }

  // 404 = serverless function missing (local dev without `vercel dev`): from the
  // user's point of view the AI is not available, so show the same message as
  // when no key is set.
  if (response.status === 404) {
    return { status: 'not_configured' }
  }

  if (!response.ok) {
    return {
      status: 'error',
      message: 'La recherche IA est momentanément indisponible.',
    }
  }

  const data = (await response.json()) as {
    ok: boolean
    reason?: string
    filters?: Record<string, unknown>
    explanation?: string | null
  }

  if (!data.ok) {
    if (data.reason === 'not_configured') return { status: 'not_configured' }
    return {
      status: 'error',
      message: 'La recherche IA est momentanément indisponible.',
    }
  }

  return {
    status: 'ok',
    filters: normalize(data.filters ?? {}),
    explanation: data.explanation ?? null,
  }
}

/** The AI is hidden when explicitly disabled (VITE_AI_ENABLED="false"). */
export function isAiEnabled(): boolean {
  return import.meta.env.VITE_AI_ENABLED !== 'false'
}
