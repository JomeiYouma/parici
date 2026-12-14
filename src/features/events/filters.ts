import { CATEGORIES, type PriceFilter } from './constants'

/**
 * Domain search/filter state. The URL (`searchParams`) is its single source of
 * truth (see docs/DEMARCHE.md §2): these functions convert in both directions.
 */
export interface EventFilters {
  q: string
  category: string
  price: PriceFilter
  arrondissement: number | null
  page: number
}

export const DEFAULT_FILTERS: EventFilters = {
  q: '',
  category: '',
  price: 'all',
  arrondissement: null,
  page: 1,
}

const PRICE_VALUES: PriceFilter[] = ['all', 'gratuit', 'payant']

/** URLSearchParams → EventFilters, validating every value. */
export function parseFilters(params: URLSearchParams): EventFilters {
  const rawCategory = params.get('category') ?? ''
  const rawPrice = params.get('price') ?? 'all'
  const rawArr = Number(params.get('arr'))
  const rawPage = Number(params.get('page'))

  return {
    q: params.get('q')?.trim() ?? '',
    category: (CATEGORIES as readonly string[]).includes(rawCategory)
      ? rawCategory
      : '',
    price: PRICE_VALUES.includes(rawPrice as PriceFilter)
      ? (rawPrice as PriceFilter)
      : 'all',
    arrondissement:
      Number.isInteger(rawArr) && rawArr >= 1 && rawArr <= 20 ? rawArr : null,
    page: Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1,
  }
}

/**
 * Applies a filter patch to existing params and returns NEW params. Changing any
 * filter (other than the page) resets the page to 1. Default values are removed
 * from the URL to keep it clean.
 */
export function applyFilters(
  current: URLSearchParams,
  patch: Partial<EventFilters>,
): URLSearchParams {
  const next = new URLSearchParams(current)
  const resetsPage = Object.keys(patch).some((key) => key !== 'page')

  const setOrDelete = (key: string, value: string | null) => {
    if (value === null || value === '') next.delete(key)
    else next.set(key, value)
  }

  if (patch.q !== undefined) setOrDelete('q', patch.q.trim())
  if (patch.category !== undefined) setOrDelete('category', patch.category)
  if (patch.price !== undefined)
    setOrDelete('price', patch.price === 'all' ? null : patch.price)
  if (patch.arrondissement !== undefined)
    setOrDelete(
      'arr',
      patch.arrondissement === null ? null : String(patch.arrondissement),
    )

  if (patch.page !== undefined && patch.page > 1)
    next.set('page', String(patch.page))
  else if (patch.page !== undefined) next.delete('page')
  else if (resetsPage) next.delete('page')

  return next
}

/** True when at least one filter (other than text/page) is active. */
export function hasActiveFilters(filters: EventFilters): boolean {
  return (
    filters.category !== '' ||
    filters.price !== 'all' ||
    filters.arrondissement !== null
  )
}
