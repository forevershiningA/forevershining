// Preserve existing routing until a deployment explicitly selects its market.
export function emailMarket(fallback = 'au') {
  const code = process.env.STOREFRONT_EMAIL_MARKET?.trim().toLowerCase();
  if (!code) return fallback;
  if (!['us', 'au', 'ca', 'uk', 'pl', 'eu', 'pg', 'jp'].includes(code))
    throw new Error('Invalid STOREFRONT_EMAIL_MARKET');
  return code;
}
