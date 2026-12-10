const CACHE_NAME = 'prmgvyt-assets-v4';

const PRECACHE_ASSETS = [
    '/',
    '/index.html',
    '/style.css',
    '/effects.js',
    '/script.js',
    '/avatar.png',
    '/badges/champion.png',
    '/badges/streaming.svg',
    '/badges/game-time.svg',
    '/badges/game-variety.svg',
    '/badges/account-age.svg',
    '/badges/hypesquad-brilliance.svg',
    '/badges/orb.svg',
    '/badges/quest.png',
    '/buttons.json',
    '/music/music.json',
    '/music/khong-phai.mp3',
    '/music/last-christmas.mp3',
    '/discordbot/mydiscordbot.html',
    '/discordbot/mydiscordbot-script.js',
    '/discordbot/mydiscordbot.json',
    '/discordbot/images/AICodeFixer.png',
    '/discordbot/images/ModiCore.png',
    '/discordbot/images/aio.png',
    '/projects/myprojects.html',
    '/projects/projects-script.js',
    '/projects/projects.json',
    '/api/apikey.html',
    '/api/apikey-script.js',
    '/api/apikey.json',
    '/blog/blog.html',
    '/blog/blog-script.js',
    '/blog/blog.json',
    '/story/index.html',
    '/story/story-script.js',
    '/viewsource/viewsource.html',
    '/viewsource/viewsource-script.js'
];

function isValidResponseForPath(pathname, res) {
    if (!res || !res.ok || res.status !== 200) return false;
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    const isHtmlRoute = pathname === '/' || pathname.endsWith('.html') || !pathname.split('/').pop().includes('.');
    // Never cache Cloudflare SPA HTML fallback under non-HTML assets (like .jpg, .png, .js, .css, .mp3)
    if (!isHtmlRoute && ct.includes('text/html')) {
        return false;
    }
    return true;
}

self.addEventListener('install', (event) => {
    self.skipWaiting();
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return Promise.allSettled(
                PRECACHE_ASSETS.map((url) => cache.add(url).catch(() => null))
            );
        })
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(
                keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
            )
        ).then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;

    const url = new URL(req.url);
    if (url.origin !== self.location.origin) return;

    // Never intercept backend API endpoints (/api/story/*), admin/login routes, uploaded story images, or range media requests
    if (
        url.pathname.startsWith('/api/story/') ||
        url.pathname.startsWith('/story/login') ||
        url.pathname.startsWith('/story/admin') ||
        url.pathname.startsWith('/story/images/') ||
        req.headers.has('range')
    ) {
        return;
    }

    // Network-first for JSON files (especially cache-busted ?v= requests)
    if (url.pathname.endsWith('.json')) {
        event.respondWith(
            fetch(req)
                .then((res) => {
                    if (isValidResponseForPath(url.pathname, res)) {
                        const clone = res.clone();
                        caches.open(CACHE_NAME).then((c) => c.put(url.pathname, clone));
                    }
                    return res;
                })
                .catch(() => caches.match(url.pathname))
        );
        return;
    }

    // Cache-first with background refresh (Stale-While-Revalidate) for static assets & HTML
    event.respondWith(
        caches.match(url.pathname).then((cached) => {
            const networkFetch = fetch(req)
                .then((res) => {
                    if (isValidResponseForPath(url.pathname, res)) {
                        const clone = res.clone();
                        caches.open(CACHE_NAME).then((c) => c.put(url.pathname, clone));
                    }
                    return res;
                })
                .catch(() => cached);

            return cached || networkFetch;
        })
    );
});
