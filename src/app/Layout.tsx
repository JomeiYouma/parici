import { Outlet, ScrollRestoration } from 'react-router-dom'

import { Footer } from './Footer'
import { Header } from './Header'

/** Shell shared by every route. */
export function Layout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-navy focus:px-4 focus:py-2 focus:text-paper"
      >
        Aller au contenu
      </a>
      <Header />
      <main id="main" className="flex-1">
        <Outlet />
      </main>
      <Footer />
      {/*
        Key the scroll position by pathname: changing a filter (same route,
        only the searchParams change) no longer jumps back to the top. A real
        route change (e.g. /event/:id) keeps its own scroll position.
      */}
      <ScrollRestoration getKey={(location) => location.pathname} />
    </div>
  )
}
