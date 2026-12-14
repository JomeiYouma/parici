/** Anchor of the list section + smooth scroll to it (CTA, search). */
export const EVENTS_ANCHOR = 'events'

export function scrollToEvents(smooth = true) {
  document.getElementById(EVENTS_ANCHOR)?.scrollIntoView({
    behavior: smooth ? 'smooth' : 'auto',
    block: 'start',
  })
}
