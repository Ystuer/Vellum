// Web search from the quick switcher. Vellum itself sends nothing: it opens the
// search page in the system browser (Electron routes window.open there), and only
// when the user explicitly asks, so the app keeps working fully offline.

export const WEB_SEARCH_PREFIX = '!';

/** The Google results page for `term`. */
export function googleSearchUrl(term: string): string {
  return `https://www.google.com/search?q=${encodeURIComponent(term)}`;
}

/**
 * What a switcher query would search the web for, or null when it offers no web
 * search: `!term` searches the web directly; a plain name search offers it as a
 * fallback. Tag (#) and content (?) searches stay inside the vault.
 */
export function webSearchTerm(query: string): string | null {
  const trimmed = query.trim();
  if (trimmed.startsWith(WEB_SEARCH_PREFIX)) {
    const term = trimmed.slice(WEB_SEARCH_PREFIX.length).trim();
    return term === '' ? null : term;
  }
  if (trimmed === '' || trimmed.startsWith('#') || trimmed.startsWith('?')) return null;
  return trimmed;
}

export function openWebSearch(term: string): void {
  window.open(googleSearchUrl(term), '_blank', 'noopener');
}
