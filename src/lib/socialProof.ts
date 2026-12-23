export function reviewSource(value?: string | null) {
  try {
    const url = new URL(value ?? '');
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return false;
    return (['www.google.com', 'google.com', 'www.google.com.vn'].includes(url.hostname) && url.pathname.startsWith('/maps/'))
      || (['maps.app.goo.gl', 'maps.google.com', 'g.page'].includes(url.hostname) && url.pathname.length > 1);
  } catch { return false; }
}

export function homepageFaq(doc?: { showFaq?: boolean | null; questions?: { q?: string | null; a?: string | null }[] | null } | null) {
  return doc?.showFaq === true ? (doc.questions ?? []).flatMap(({ q, a }) => q?.trim() && a?.trim() ? [{ q: q.trim(), a: a.trim() }] : []) : [];
}
