import { isVietnamOrLocal, notFoundResponse, verifySession } from '../api/story/_utils.js';

export async function onRequest(context) {
    const { request, env, next } = context;
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '');

    const isProtectedRoute =
        path === '/story/login' ||
        path === '/story/admin' ||
        path.startsWith('/story/login/') ||
        path.startsWith('/story/admin/');

    if (isProtectedRoute) {
        // Strict geo-block: non-VN IPs get 404 "Page not found"
        if (!isVietnamOrLocal(request)) {
            return notFoundResponse();
        }

        // Protect /story/admin HTML page on the edge
        if (path === '/story/admin' || path === '/story/admin/index.html') {
            const authed = await verifySession(request, env);
            if (!authed) {
                return Response.redirect(new URL('/story/login/', url.origin).toString(), 302);
            }
        }
    }

    return next();
}
