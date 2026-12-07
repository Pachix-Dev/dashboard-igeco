import createMiddleware from 'next-intl/middleware';
import type {NextRequest} from 'next/server';
import {NextResponse} from 'next/server';

import {jwtVerify} from 'jose';
import {defaultLocale, localePrefix, locales} from './i18n/routing';
import {roles} from './lib/db';

const intlMiddleware = createMiddleware({
  defaultLocale,
  localePrefix,
  locales
});

const getLocalizedPath = (locale: string, path: string) => {
  if (localePrefix === 'as-needed' && locale === defaultLocale) {
    return path;
  }
  return `/${locale}${path}`;
};

const buildRedirectUrl = (req: NextRequest, locale: string, path: string) => {
  const url = req.nextUrl.clone();
  url.pathname = getLocalizedPath(locale, path);
  url.search = '';
  return url;
};

export async function middleware(req: NextRequest) {
  const intlResponse = intlMiddleware(req);

  if (intlResponse?.redirected) {
    return intlResponse;
  }

  const token = req.cookies.get('access_token')?.value;
  const locale = req.nextUrl.locale ?? defaultLocale;
  const pathname = req.nextUrl.pathname;
  const pathnameWithoutLocale = pathname.replace(/^\/(es|en|it)(?=\/|$)/, '') || '/';

  if (!pathnameWithoutLocale.startsWith('/dashboard')) {
    return intlResponse ?? NextResponse.next();
  }

  if (!token) {
    return NextResponse.redirect(buildRedirectUrl(req, locale, '/'));
  }

  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET);
    if (!secret || !process.env.JWT_SECRET) {
      console.error('JWT_SECRET is not configured');
      return NextResponse.redirect(buildRedirectUrl(req, locale, '/'));
    }

    interface JWTPayload {
      id: number;
      email: string;
      role: string;
      status?: number;
      maxsessions: number;
    }

    const {payload} = await jwtVerify(token, secret) as { payload: JWTPayload };
    const userRole = payload.role;
    const userStatus = Number(payload.status ?? 1);
    const inactiveAllowedRoutes = ['/dashboard', '/dashboard/profile'];
     
    const allowedRoutes = roles[userRole as keyof typeof roles];

    if (!allowedRoutes) {
      console.error('Invalid user role:', userRole);
      return NextResponse.redirect(buildRedirectUrl(req, locale, '/'));
    }

    const isExhibitor = userRole === 'exhibitor' || userRole === 'exhibitorplus';

    if (isExhibitor && userStatus !== 1 && !inactiveAllowedRoutes.includes(pathnameWithoutLocale)) {
      return NextResponse.redirect(buildRedirectUrl(req, locale, '/dashboard'));
    }

    if (!allowedRoutes.includes(pathnameWithoutLocale)) {
      return NextResponse.redirect(buildRedirectUrl(req, locale, '/dashboard'));
    }

    return intlResponse ?? NextResponse.next();
  } catch (error) {
    console.error('Error:', error);
    return NextResponse.redirect(buildRedirectUrl(req, locale, '/'));
  }
}

export const config = {
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)']
};
