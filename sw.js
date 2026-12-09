const CACHE_NAME = 'prmgvyt-assets-v1';

const PRECACHE_ASSETS = [
    '/',
    '/index.html',
    '/style.css',
    '/effects.js',
    '/script.js',
    '/avatar.png',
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

    // Never intercept API endpoints, admin/login routes, or range media requests
    if (
        url.pathname.startsWith('/api/') ||
        url.pathname.startsWith('/story/login') ||
        url.pathname.startsWith('/story/admin') ||
        req.headers.has('range')
    ) {
        return;
    }

    // Network-first for JSON files (especially cache-busted ?v= requests)
    if (url.pathname.endsWith('.json')) {
        event.respondWith(
            fetch(req)
                .then((res) => {
                    if (res.ok) {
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
                    if (res.ok && res.status === 200) {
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
