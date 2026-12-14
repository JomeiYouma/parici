/** Data source and filter configuration. */

export const API_BASE =
  'https://opendata.paris.fr/api/explore/v2.1/catalog/datasets/que-faire-a-paris-'

export const RECORDS_ENDPOINT = `${API_BASE}/records`

/** Events per page (1/2/3-column grid depending on the viewport). */
export const PAGE_SIZE = 12

/**
 * Curated categories. The source's `qfap_tags` are combined strings
 * ("Concert;Festival") that read poorly as a raw facet, so a controlled list is
 * exposed instead, filtered with `qfap_tags like "<label>"`.
 */
export const CATEGORIES = [
  'Concert',
  'Festival',
  'Exposition',
  'Théâtre',
  'Spectacle',
  'Danse',
  'Cinéma',
  'Atelier',
  'Visite guidée',
  'Balade urbaine',
  'Conférence',
  'Animation',
  'Brocante',
  'Loisirs',
] as const

export type Category = (typeof CATEGORIES)[number]

/** Paris arrondissements 1–20 for the location filter. */
export const ARRONDISSEMENTS = Array.from({ length: 20 }, (_, i) => i + 1)

export const PRICE_OPTIONS = [
  { value: 'all', label: 'Tous les tarifs' },
  { value: 'gratuit', label: 'Gratuit' },
  { value: 'payant', label: 'Payant' },
] as const

export type PriceFilter = (typeof PRICE_OPTIONS)[number]['value']
