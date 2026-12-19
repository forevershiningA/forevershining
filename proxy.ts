import { NextRequest, NextResponse } from 'next/server';
import { verifySessionFromRequest } from '#/lib/auth/session';
import { resolveUnitSystemFromCountry } from '#/lib/unit-system';
import { isHiddenDesignPath } from '#/lib/design-hidden';

// Only protect raw API endpoints — /my-account pages handle their own auth UI
const PROTECTED_API = ['/api/account', '/api/orders'];

// Block direct access to raw (non-anonymized) price-quote HTML files.
// Anonymized copies are served from html-anon/ — see scripts/anonymize-price-quotes.ts
const BLOCKED_PATHS = /^\/ml\/[^/]+\/saved-designs\/html\/[^/]+\.html$/;

// Do not attach Set-Cookie to public SEO pages. Doing so makes otherwise
// static ISR responses private and prevents Vercel's edge cache from storing
// them. These pages use the storefront's US/imperial default until a visitor
// enters the designer.
function isPublicSeoPath(pathname: string): boolean {
  if (
    pathname === '/' ||
    pathname === '/designs' ||
    pathname === '/memorials' ||
    pathname === '/terms' ||
    pathname === '/privacy' ||
    pathname === '/api/catalog/designer-options'
  ) {
    return true;
  }
  if (pathname.startsWith('/memorials/')) return true;
  if (pathname.startsWith('/products/')) return true;

  const parts = pathname.split('/').filter(Boolean);
  return parts[0] === 'designs' && parts.length <= 4;
}

export async function proxy(request: NextRequest) {
  const host = request.headers.get('host')?.split(':')[0]?.toLowerCase();
  if (host === 'www.forevershining.org') {
    const canonicalUrl = request.nextUrl.clone();
    canonicalUrl.protocol = 'https:';
    canonicalUrl.host = 'forevershining.org';
    return NextResponse.redirect(canonicalUrl, 308);
  }

  const { pathname } = request.nextUrl;
  // Resolve the country before the App Router can render an empty redirect page.
  if (pathname === '/memorials/cemetery-requirements') {
    const saved = request.cookies.get('guide-country')?.value;
    const country = saved === 'canada' || saved === 'australia' ? saved : 'usa';
    const destination = request.nextUrl.clone();
    destination.pathname = pathname + '/' + country;
    const redirect = NextResponse.redirect(destination);
    redirect.headers.set('Cache-Control', 'private, no-store');
    return redirect;
  }
  if (isHiddenDesignPath(pathname)) {
    return new NextResponse(null, {
      status: 404,
      headers: { 'X-Robots-Tag': 'noindex' },
    });
  }
  const isProtected = PROTECTED_API.some((r) => pathname.startsWith(r));
  const isBlocked = BLOCKED_PATHS.test(pathname);
  const countryHeader =
    request.headers.get('x-vercel-ip-country') ??
    request.headers.get('x-country-code');
  const resolvedUnitSystem = resolveUnitSystemFromCountry(countryHeader);
  const existingUnitSystem = request.cookies.get('unit_system')?.value;
  const hasUserUnitSystem =
    request.cookies.get('unit_system_user')?.value === '1';

  if (!isProtected) {
    if (isBlocked) {
      return new NextResponse(null, { status: 404 });
    }
    const response = NextResponse.next();
    if (
      !hasUserUnitSystem &&
      !isPublicSeoPath(pathname) &&
      existingUnitSystem !== resolvedUnitSystem
    ) {
      response.cookies.set('unit_system', resolvedUnitSystem, {
        path: '/',
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
      });
    }
    return response;
  }

  const session = await verifySessionFromRequest(request);
  if (!session) {
    const unauthorised = NextResponse.json(
      { error: 'Unauthorised' },
      { status: 401 },
    );
    if (!hasUserUnitSystem && existingUnitSystem !== resolvedUnitSystem) {
      unauthorised.cookies.set('unit_system', resolvedUnitSystem, {
        path: '/',
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
      });
    }
    return unauthorised;
  }

  const response = NextResponse.next();
  if (!hasUserUnitSystem && existingUnitSystem !== resolvedUnitSystem) {
    response.cookies.set('unit_system', resolvedUnitSystem, {
      path: '/',
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
    });
  }
  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map|txt|woff2?|ttf)$).*)',
  ],
};
