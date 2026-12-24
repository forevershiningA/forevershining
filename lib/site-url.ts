// Public metadata and transactional links must use a trusted origin, never a request header.
export function resolveSiteUrl(value?: string) {
  const url = new URL(value?.trim() || 'https://forevershining.org');
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (
    (url.protocol !== 'https:' && !(local && url.protocol === 'http:')) ||
    url.username ||
    url.password ||
    url.pathname !== '/' ||
    url.search ||
    url.hash
  ) {
    throw new Error(
      'Expected an HTTPS site origin without credentials, path, query or fragment',
    );
  }
  return url.origin;
}
function configuredOrigin() {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    process.env.NEXT_PUBLIC_BASE_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim()
  );
}
export const SITE_URL = resolveSiteUrl(configuredOrigin());
export function getAppOrigin() {
  const configured = configuredOrigin();
  if (configured) return resolveSiteUrl(configured);
  if (process.env.VERCEL_URL && process.env.VERCEL_ENV !== 'production')
    return resolveSiteUrl('https://' + process.env.VERCEL_URL);
  return process.env.NODE_ENV === 'production'
    ? SITE_URL
    : resolveSiteUrl('http://localhost:' + (process.env.PORT || '3000'));
}
