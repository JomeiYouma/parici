import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import type { DomainEvent } from '@/features/events/types'
import { stripHtml } from '@/shared/lib/stripHtml'

/**
 * Lightweight snapshot of a favorited event. Stores just enough to render the
 * favorites list offline, without another network call.
 */
export interface FavoriteEvent {
  id: string
  title: string
  image: { url: string; alt: string } | null
  dateLabel: string | null
  isFree: boolean
  categories: string[]
  arrondissement: number | null
  addedAt: number
}

interface FavoritesState {
  items: Record<string, FavoriteEvent>
  toggle: (event: DomainEvent) => void
  remove: (id: string) => void
  clear: () => void
}

function toSnapshot(event: DomainEvent, addedAt: number): FavoriteEvent {
  return {
    id: event.id,
    title: event.title,
    image: event.image,
    dateLabel: event.dateLabel,
    isFree: event.isFree,
    categories: event.categories,
    arrondissement: event.place.arrondissement,
    addedAt,
  }
}

/**
 * Favorites store persisted in localStorage. The toggle is synchronous: the
 * heart in the UI reacts immediately (optimistic update), with no network call
 * (see docs/DEMARCHE.md §2).
 */
export const useFavoritesStore = create<FavoritesState>()(
  persist(
    (set) => ({
      items: {},
      toggle: (event) =>
        set((state) => {
          const next = { ...state.items }
          if (next[event.id]) {
            delete next[event.id]
          } else {
            // Date.now() is called here on purpose (real user action).
            next[event.id] = toSnapshot(event, Date.now())
          }
          return { items: next }
        }),
      remove: (id) =>
        set((state) => {
          if (!state.items[id]) return state
          const next = { ...state.items }
          delete next[id]
          return { items: next }
        }),
      clear: () => set({ items: {} }),
    }),
    {
      name: 'parici:favorites',
      version: 2,
      // Favorites saved before HTML stripping existed may contain tags
      // (e.g. "<br />" in the date label): sanitise them on load.
      migrate: (persisted, version) => {
        const state = (persisted ?? {}) as {
          items?: Record<string, FavoriteEvent>
        }
        if (version < 2 && state.items) {
          const items: Record<string, FavoriteEvent> = {}
          for (const [id, fav] of Object.entries(state.items)) {
            items[id] = {
              ...fav,
              title: stripHtml(fav.title),
              dateLabel: fav.dateLabel ? stripHtml(fav.dateLabel) : null,
            }
          }
          return { items } as FavoritesState
        }
        return state as FavoritesState
      },
    },
  ),
)

/** Targeted selector: re-renders only when THIS favorite changes (perf). */
export function useIsFavorite(id: string): boolean {
  return useFavoritesStore((state) => Boolean(state.items[id]))
}

/** Total number of favorites (header badge). */
export function useFavoritesCount(): number {
  return useFavoritesStore((state) => Object.keys(state.items).length)
}
