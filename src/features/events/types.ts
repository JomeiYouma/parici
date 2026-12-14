/**
 * Typing boundary between the open data source and the app domain.
 *
 * `ApiEvent` describes ONLY the fields actually used from the "Que faire à
 * Paris ?" API (Opendatasoft Explore v2.1). Every field may be null: the open
 * data is heterogeneous. The `mapper` is the only place allowed to know this
 * shape (anti-corruption layer, see docs/DEMARCHE.md §1).
 */
export interface ApiEvent {
  id: string | null
  url: string | null
  title: string | null
  lead_text: string | null
  description: string | null
  date_start: string | null
  date_end: string | null
  date_description: string | null
  cover_url: string | null
  cover_alt: string | null
  address_name: string | null
  address_street: string | null
  address_zipcode: string | null
  address_city: string | null
  lat_lon: { lat: number; lon: number } | null
  price_type: string | null
  price_detail: string | null
  qfap_tags: string | null
  pmr: boolean | null
  blind: boolean | null
  deaf: boolean | null
}

export interface ApiRecordsResponse {
  total_count: number
  results: ApiEvent[]
}

/** Valid geographic coordinates (the open data's 0,0 is discarded). */
export interface GeoPoint {
  lat: number
  lon: number
}

/** Domain model: the ONLY shape the components know about. */
export interface DomainEvent {
  id: string
  title: string
  /** Short summary, plain text (HTML stripped). */
  summary: string
  /** Long description, plain text (HTML stripped). */
  description: string
  /** URL of the official Paris.fr page. */
  sourceUrl: string | null
  image: { url: string; alt: string } | null
  dateStart: Date | null
  dateEnd: Date | null
  /** Date label provided by the source, e.g. "Du 1er au 5 juin". */
  dateLabel: string | null
  isFree: boolean
  priceLabel: string | null
  categories: string[]
  place: {
    name: string | null
    street: string | null
    zipcode: string | null
    city: string | null
    /** Paris arrondissement (1–20) when it can be derived from the postcode. */
    arrondissement: number | null
  }
  geo: GeoPoint | null
  accessibility: {
    reducedMobility: boolean
    blind: boolean
    deaf: boolean
  }
}
