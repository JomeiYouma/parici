/**
 * Strips HTML tags but keeps the STRUCTURE: `<br>` and closing block tags
 * become line breaks (the open data texts separate their lines with `<br />`).
 * Render with `whitespace-pre-line`.
 */
export function stripHtml(html: string | null): string {
  if (!html) return ''
  return html
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\/\s*(p|div|li|tr|h[1-6]|ul|ol)\s*>/gi, '\n')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#39;|&rsquo;/g, '’')
    .replace(/&quot;/g, '"')
    .replace(/[^\S\n]+/g, ' ') // spaces/tabs → 1 space, but keep \n
    .replace(/ *\n */g, '\n') // remove spaces around line breaks
    .replace(/\n{3,}/g, '\n\n') // at most 2 consecutive breaks
    .trim()
}
