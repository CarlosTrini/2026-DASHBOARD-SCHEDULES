import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { ROUTES_LINKS } from '@/utils/constants';

export function middleware(request: NextRequest) {
    const token = request.cookies.get('auth_token')?.value;
    const { pathname } = request.nextUrl;

    // 1. Proteger rutas del panel de administración
    if (pathname.startsWith('/admin') && !token) {
        const loginUrl = new URL(ROUTES_LINKS.signin_route, request.url);
        // Opcional: guardar URL original para redirigir tras iniciar sesión
        // loginUrl.searchParams.set('from', pathname);
        return NextResponse.redirect(loginUrl);
    }

    // 2. Si ya está autenticado, evitar que vuelva a entrar a /auth (signin, etc.)
    if (pathname.startsWith('/auth') && token) {
        return NextResponse.redirect(new URL(ROUTES_LINKS.admin_route, request.url));
    }

    return NextResponse.next();
}

export const config = {
    /*
     * Matcher para ejecutar el middleware en:
     * - Rutas /admin y todas sus subrutas
     * - Rutas /auth y todas sus subrutas
     */
    matcher: ['/admin/:path*', '/auth/:path*'],
};
