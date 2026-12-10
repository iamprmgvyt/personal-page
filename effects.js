/**
 * Shared visual effects, preloader, continuous music playback, soft SPA navigation,
 * automatic seasonal themes, and Lanyard Discord presence for the prmgvyt ecosystem.
 */

(function () {
    const DISCORD_USER_ID = '1262304052361035857';
    const MUSIC_STATE_KEY = 'prmgvyt_music_state';

    const LUNAR_NEW_YEAR_DATES = [
        '2025-01-29',
        '2026-02-17',
        '2027-02-06',
        '2028-01-26',
        '2029-02-13',
        '2030-02-03'
    ];

    const PRELOAD_URLS = [
        '/',
        '/index.html',
        '/avatar.png',
        '/badges/champion.png',
        '/badges/streaming.svg',
        '/badges/game-time.svg',
        '/badges/game-variety.svg',
        '/badges/account-age.svg',
        '/badges/hypesquad-brilliance.svg',
        '/badges/orb.svg',
        '/badges/quest.png',
        '/style.css',
        '/script.js',
        '/buttons.json',
        '/music/music.json',
        '/discordbot/mydiscordbot.html',
        '/discordbot/mydiscordbot-script.js',
        '/discordbot/mydiscordbot.json',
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

    // Heavy images warmed right after audio is ready so they never delay music startup
    const BACKGROUND_PRELOAD_URLS = [
        '/discordbot/images/AICodeFixer.png',
        '/discordbot/images/ModiCore.png',
        '/discordbot/images/aio.png'
    ];

    const pageInits = Object.create(null);
    const loadedScripts = new Set();
    const preloadedHtml = Object.create(null);
    let activeEventKey = 'default';
    let lanyardTimer = null;

    // Start warming lightweight pages/JSONs & music manifest immediately at parse time
    const earlyBoot = (() => {
        if (window.location.protocol === 'file:') return null;
        const isRootLanding = window.location.pathname === '/' || window.location.pathname.endsWith('/index.html');
        if (!isRootLanding) return null;

        let completed = 0;
        const listeners = new Set();
        const total = PRELOAD_URLS.length;

        const notify = () => {
            const pct = Math.min(100, Math.round((completed / total) * 100));
            listeners.forEach((fn) => fn(pct));
        };

        const fetchAsset = async (url) => {
            try {
                const res = await fetch(url, { cache: 'force-cache' });
                if (res.ok && (url.endsWith('.html') || url === '/')) {
                    preloadedHtml[url] = await res.text();
                }
                return res;
            } catch (_) {
                return null;
            } finally {
                completed++;
                notify();
            }
        };

        const assetPromises = PRELOAD_URLS.map((u) => fetchAsset(u));
        const musicPromise = fetch(`/music/music.json?v=${Date.now()}`)
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null);

        const allAssetsDone = Promise.allSettled(assetPromises);

        return {
            musicPromise,
            allAssetsDone,
            getPct: () => Math.min(100, Math.round((completed / total) * 100)),
            subscribe: (fn) => {
                listeners.add(fn);
                fn(Math.min(100, Math.round((completed / total) * 100)));
                return () => listeners.delete(fn);
            }
        };
    })();

    window.__registerPageInit = function (key, fn) {
        pageInits[key] = fn;
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', fn, { once: true });
        } else {
            fn();
        }
    };

    document.addEventListener('DOMContentLoaded', () => {
        markInitialScriptsLoaded();
        registerServiceWorker();
        initVideoFallback();
        initSpotlightAndTilt();
        initClickRipples();
        initPageTransitions();
        initCursorGlow();
        initCustomCursor();

        activeEventKey = detectActiveEvent();
        applyEventTheme(activeEventKey);
        initParticles(activeEventKey);
        initLanyard();
        initMusicAndPreloader();
    });

    function markInitialScriptsLoaded() {
        document.querySelectorAll('script[src]').forEach((s) => {
            try {
                const abs = new URL(s.getAttribute('src'), window.location.href).pathname;
                loadedScripts.add(abs);
            } catch (_) {
                // ignore
            }
        });
    }

    function registerServiceWorker() {
        if (window.location.protocol === 'file:' || !('serviceWorker' in navigator)) return;
        navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    /* ===================================================== */
    /* 1. Automatic Seasonal & Event Theme Engine            */
    /* ===================================================== */

    function detectActiveEvent(now = new Date()) {
        const year = now.getFullYear();
        const month = now.getMonth() + 1;
        const day = now.getDate();

        for (const dateStr of LUNAR_NEW_YEAR_DATES) {
            const [y, m, d] = dateStr.split('-').map(Number);
            if (Math.abs(y - year) <= 1) {
                const tetDate = new Date(y, m - 1, d);
                const today = new Date(year, month - 1, day);
                const diffDays = Math.round((today - tetDate) / (1000 * 60 * 60 * 24));
                if (diffDays >= -8 && diffDays <= 7) {
                    return 'tet';
                }
            }
        }

        if (month === 12 && day >= 1 && day <= 28) return 'christmas';
        if ((month === 12 && day >= 29) || (month === 1 && day <= 5)) return 'newyear';
        if (month === 2 && day >= 12 && day <= 15) return 'valentine';
        if ((month === 10 && day >= 25) || (month === 11 && day <= 1)) return 'halloween';

        return 'default';
    }

    function applyEventTheme(eventKey) {
        if (eventKey === 'default') return;

        document.body.classList.add(`theme-${eventKey}`);
        const card = document.querySelector('.profile-card');
        const iconWrap = document.querySelector('.block-icon-wrap');
        const footer = document.querySelector('.card-footer');

        if (card && !card.querySelector('.event-lights') && (eventKey === 'christmas' || eventKey === 'tet' || eventKey === 'newyear')) {
            const lights = document.createElement('div');
            lights.className = 'event-lights';
            lights.setAttribute('aria-hidden', 'true');
            for (let i = 0; i < 14; i++) {
                const bulb = document.createElement('span');
                bulb.className = 'event-bulb';
                lights.appendChild(bulb);
            }
            card.prepend(lights);
        }

        if (iconWrap && !iconWrap.querySelector('.event-hat, .event-charm')) {
            if (eventKey === 'christmas') iconWrap.insertAdjacentHTML('beforeend', getSantaHatSvg());
            else if (eventKey === 'tet') iconWrap.insertAdjacentHTML('beforeend', getTetLanternSvg());
            else if (eventKey === 'halloween') iconWrap.insertAdjacentHTML('beforeend', getWitchHatSvg());
            else if (eventKey === 'newyear') iconWrap.insertAdjacentHTML('beforeend', getNewYearCrownSvg());
            else if (eventKey === 'valentine') iconWrap.insertAdjacentHTML('beforeend', getValentineHeartSvg());
        }

        if (footer && !footer.querySelector('.event-tag')) {
            const labels = {
                christmas: '🎄 Merry Christmas',
                tet: '🧧 Chúc Mừng Năm Mới',
                newyear: '🎆 Happy New Year',
                halloween: '🎃 Happy Halloween',
                valentine: '💖 Happy Valentine\'s'
            };
            if (labels[eventKey]) {
                const tag = document.createElement('div');
                tag.className = 'event-tag';
                tag.textContent = labels[eventKey];
                footer.appendChild(document.createElement('br'));
                footer.appendChild(tag);
            }
        }
    }

    function getSantaHatSvg() {
        return `
        <svg class="event-hat" viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <path d="M12 44 C14 20, 32 8, 50 18 C44 26, 44 36, 46 44 Z" fill="#E53935" stroke="#B71C1C" stroke-width="2"/>
            <path d="M46 16 C53 18, 56 26, 54 31" stroke="#E53935" stroke-width="6" stroke-linecap="round"/>
            <circle cx="54" cy="32" r="6" fill="#FFFFFF" stroke="#E0E0E0" stroke-width="1.5"/>
            <rect x="8" y="40" width="42" height="11" rx="5.5" fill="#FFFFFF" stroke="#E0E0E0" stroke-width="1.5"/>
        </svg>`;
    }

    function getTetLanternSvg() {
        return `
        <svg class="event-charm" viewBox="0 0 40 56" fill="none" aria-hidden="true">
            <line x1="20" y1="0" x2="20" y2="10" stroke="#FFD54F" stroke-width="2"/>
            <rect x="14" y="9" width="12" height="4" rx="2" fill="#FFD54F"/>
            <ellipse cx="20" cy="24" rx="13" ry="13" fill="#D32F2F" stroke="#FFD54F" stroke-width="1.8"/>
            <ellipse cx="20" cy="24" rx="6" ry="13" fill="none" stroke="#FFCA28" stroke-width="1.2" opacity="0.8"/>
            <rect x="14" y="36" width="12" height="4" rx="2" fill="#FFD54F"/>
            <line x1="17" y1="40" x2="16" y2="52" stroke="#FFD54F" stroke-width="1.6" stroke-linecap="round"/>
            <line x1="20" y1="40" x2="20" y2="54" stroke="#FF5252" stroke-width="1.8" stroke-linecap="round"/>
            <line x1="23" y1="40" x2="24" y2="52" stroke="#FFD54F" stroke-width="1.6" stroke-linecap="round"/>
        </svg>`;
    }

    function getWitchHatSvg() {
        return `
        <svg class="event-hat" viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <path d="M16 44 L30 10 L46 44 Z" fill="#2D1B4E" stroke="#7E57C2" stroke-width="2"/>
            <rect x="21" y="35" width="20" height="5" rx="2" fill="#FF7043"/>
            <ellipse cx="31" cy="45" rx="23" ry="6" fill="#23143D" stroke="#7E57C2" stroke-width="2"/>
        </svg>`;
    }

    function getNewYearCrownSvg() {
        return `
        <svg class="event-hat" viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <path d="M12 46 L16 20 L26 32 L32 14 L38 32 L48 20 L52 46 Z" fill="#FFD54F" stroke="#FFA000" stroke-width="2" stroke-linejoin="round"/>
            <circle cx="32" cy="12" r="3" fill="#FFF59D"/>
            <circle cx="15" cy="18" r="2.5" fill="#FFF59D"/>
            <circle cx="49" cy="18" r="2.5" fill="#FFF59D"/>
        </svg>`;
    }

    function getValentineHeartSvg() {
        return `
        <svg class="event-charm" viewBox="0 0 40 44" fill="none" aria-hidden="true">
            <path d="M20 38 C20 38 5 27 5 16 C5 10 10 6 15 6 C18 6 20 8.5 20 8.5 C20 8.5 22 6 25 6 C30 6 35 10 35 16 C35 27 20 38 20 38 Z" fill="#EC407A" stroke="#F8BBD0" stroke-width="2"/>
        </svg>`;
    }

    /* ===================================================== */
    /* 2. Lanyard Live Discord Status Integration            */
    /* ===================================================== */

    function initLanyard() {
        if (lanyardTimer) {
            clearInterval(lanyardTimer);
            lanyardTimer = null;
        }

        const fetchPresence = () => {
            const statusContainer = document.querySelector('[data-lanyard-status]');
            const presenceContainer = document.getElementById('discord-presence');
            if (!statusContainer && !presenceContainer) return;

            fetch(`https://api.lanyard.rest/v1/users/${DISCORD_USER_ID}`)
                .then((res) => {
                    if (!res.ok) throw new Error('Lanyard request failed');
                    return res.json();
                })
                .then((payload) => {
                    if (!payload.success || !payload.data) return;
                    renderLanyardStatus(payload.data, statusContainer, presenceContainer);
                })
                .catch(() => {
                    if (statusContainer) {
                        const dot = statusContainer.querySelector('.status-dot');
                        const text = statusContainer.querySelector('.lanyard-text');
                        if (dot) dot.className = 'status-dot offline';
                        if (text) text.textContent = 'Discord';
                    }
                });
        };

        fetchPresence();
        lanyardTimer = setInterval(fetchPresence, 20000);
    }

    function renderLanyardStatus(data, statusContainer, presenceContainer) {
        const status = data.discord_status || 'offline';
        const statusLabels = {
            online: 'Online',
            idle: 'Idle',
            dnd: 'Do Not Disturb',
            offline: 'Offline'
        };

        if (statusContainer) {
            const dot = statusContainer.querySelector('.status-dot');
            const text = statusContainer.querySelector('.lanyard-text');
            if (dot) dot.className = `status-dot ${status}`;
            if (text) text.textContent = statusLabels[status] || 'Offline';
        }

        if (!presenceContainer) return;

        // Hide the full Discord Presence card when offline; top-left status dot already indicates Offline
        if (status === 'offline') {
            presenceContainer.innerHTML = '';
            presenceContainer.hidden = true;
            return;
        }

        const user = data.discord_user || {};
        const avatarFallback = window.location.protocol === 'file:' ? 'avatar.png' : '/avatar.png';
        const avatarUrl = user.avatar
            ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=128`
            : avatarFallback;

        if (data.listening_to_spotify && data.spotify) {
            const sp = data.spotify;
            presenceContainer.innerHTML = buildPresenceHtml({
                art: sp.album_art_url || avatarUrl,
                status,
                label: '<i class="fa-brands fa-spotify"></i> Listening to Spotify',
                labelClass: 'spotify',
                title: sp.song,
                sub: `by ${sp.artist}`,
                fallback: avatarFallback
            });
            presenceContainer.hidden = false;
            return;
        }

        const activities = Array.isArray(data.activities) ? data.activities : [];
        const game = activities.find((a) => a.type === 0);
        if (game) {
            let gameArt = avatarUrl;
            if (game.assets && game.assets.large_image) {
                const img = game.assets.large_image;
                gameArt = img.startsWith('mp:external/')
                    ? `https://media.discordapp.net/external/${img.slice(12)}`
                    : `https://cdn.discordapp.com/app-assets/${game.application_id}/${img}.png`;
            }
            presenceContainer.innerHTML = buildPresenceHtml({
                art: gameArt,
                status,
                label: '<i class="fa-solid fa-gamepad"></i> Playing',
                labelClass: '',
                title: game.name,
                sub: game.details || game.state || 'Active on Discord',
                fallback: avatarFallback
            });
            presenceContainer.hidden = false;
            return;
        }

        const custom = activities.find((a) => a.type === 4);
        const displayName = user.global_name || user.username || 'prmgvyt';
        const customText = custom && custom.state
            ? `${custom.emoji && custom.emoji.name ? `${custom.emoji.name} ` : ''}${custom.state}`
            : `Status: ${statusLabels[status] || 'Offline'}`;

        presenceContainer.innerHTML = buildPresenceHtml({
            art: avatarUrl,
            status,
            label: '<i class="fa-brands fa-discord"></i> Discord Presence',
            labelClass: '',
            title: displayName,
            sub: customText,
            fallback: avatarFallback
        });
        presenceContainer.hidden = false;
    }

    function buildPresenceHtml({ art, status, label, labelClass, title, sub, fallback }) {
        return `
            <div class="discord-presence">
                <div class="presence-art-wrap">
                    <img class="presence-art" src="${escapeHtml(art)}" alt="Discord activity" onerror="this.src='${escapeHtml(fallback)}'">
                    <span class="presence-badge status-dot ${escapeHtml(status)}"></span>
                </div>
                <div class="presence-info">
                    <div class="presence-label ${escapeHtml(labelClass)}">${label}</div>
                    <div class="presence-title">${escapeHtml(title)}</div>
                    <div class="presence-sub">${escapeHtml(sub)}</div>
                </div>
            </div>
        `;
    }

    function escapeHtml(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    /* ===================================================== */
    /* 3. Interactive Animations & Soft SPA Router           */
    /* ===================================================== */

    function initVideoFallback() {
        const video = document.querySelector('.bg-video');
        if (!video) return;

        video.addEventListener('error', () => {
            video.style.display = 'none';
        });

        const source = video.querySelector('source');
        if (source) {
            source.addEventListener('error', () => {
                video.style.display = 'none';
            });
        }
    }

    function initSpotlightAndTilt() {
        const card = document.querySelector('.profile-card');
        if (!card || card.__tiltBound) return;
        card.__tiltBound = true;

        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const isTouch = window.matchMedia('(pointer: coarse)').matches;

        let targetRx = 0;
        let targetRy = 0;
        let currentRx = 0;
        let currentRy = 0;
        let rafId = null;

        function animateTilt() {
            currentRx += (targetRx - currentRx) * 0.12;
            currentRy += (targetRy - currentRy) * 0.12;

            card.style.transform = `rotateX(${currentRx.toFixed(2)}deg) rotateY(${currentRy.toFixed(2)}deg)`;

            if (Math.abs(targetRx - currentRx) > 0.02 || Math.abs(targetRy - currentRy) > 0.02) {
                rafId = requestAnimationFrame(animateTilt);
            } else {
                if (targetRx === 0 && targetRy === 0) {
                    card.style.transform = '';
                }
                rafId = null;
            }
        }

        card.addEventListener('mousemove', (e) => {
            const rect = card.getBoundingClientRect();
            const px = (e.clientX - rect.left) / rect.width;
            const py = (e.clientY - rect.top) / rect.height;

            card.style.setProperty('--mouse-x', `${(px * 100).toFixed(1)}%`);
            card.style.setProperty('--mouse-y', `${(py * 100).toFixed(1)}%`);

            if (!reduceMotion && !isTouch) {
                targetRy = (px - 0.5) * 6;
                targetRx = (0.5 - py) * 5;
                if (!rafId) rafId = requestAnimationFrame(animateTilt);
            }
        });

        card.addEventListener('mouseleave', () => {
            targetRx = 0;
            targetRy = 0;
            if (!rafId && !reduceMotion && !isTouch) {
                rafId = requestAnimationFrame(animateTilt);
            }
        });
    }

    function initClickRipples() {
        document.addEventListener('click', (e) => {
            const btn = e.target.closest('.link-button, .action-btn, .nav-pill, .file-button');
            if (!btn) return;

            const rect = btn.getBoundingClientRect();
            const size = Math.max(rect.width, rect.height);
            const ripple = document.createElement('span');
            ripple.className = 'ripple-wave';
            ripple.style.width = `${size}px`;
            ripple.style.height = `${size}px`;
            ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
            ripple.style.top = `${e.clientY - rect.top - size / 2}px`;

            btn.appendChild(ripple);
            ripple.addEventListener('animationend', () => ripple.remove());
        });
    }

    function isSoftNavEligible(targetUrl) {
        if (window.location.protocol === 'file:') return false;
        if (targetUrl.origin !== window.location.origin) return false;

        const path = targetUrl.pathname;
        // Never soft-navigate protected Edge-authenticated routes or Edge API endpoints
        if (path.startsWith('/story/login') || path.startsWith('/story/admin') || path.startsWith('/api/story/')) {
            return false;
        }
        return true;
    }

    function initPageTransitions() {
        document.addEventListener('click', (e) => {
            const link = e.target.closest('a[href]');
            if (!link) return;
            const href = link.getAttribute('href');
            if (!href || href.startsWith('#') || link.target === '_blank' || /^https?:\/\//i.test(href)) {
                return;
            }
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

            let targetUrl;
            try {
                targetUrl = new URL(href, window.location.href);
            } catch {
                return;
            }

            if (!isSoftNavEligible(targetUrl)) {
                e.preventDefault();
                document.body.classList.add('page-leaving');
                setTimeout(() => {
                    window.location.href = targetUrl.href;
                }, 200);
                return;
            }

            e.preventDefault();
            navigateSoft(targetUrl, true);
        });

        window.addEventListener('popstate', () => {
            const targetUrl = new URL(window.location.href);
            if (isSoftNavEligible(targetUrl)) {
                navigateSoft(targetUrl, false);
            }
        });
    }

    async function navigateSoft(targetUrl, pushState) {
        const card = document.querySelector('.profile-card');
        if (!card) {
            window.location.href = targetUrl.href;
            return;
        }

        const key = targetUrl.pathname;
        let html = preloadedHtml[key];

        card.classList.add('soft-leaving');

        try {
            if (!html) {
                const res = await fetch(targetUrl.href);
                if (!res.ok) throw new Error('Failed to fetch page');
                html = await res.text();
                preloadedHtml[key] = html;
            }
        } catch {
            window.location.href = targetUrl.href;
            return;
        }

        const doc = new DOMParser().parseFromString(html, 'text/html');
        const nextCard = doc.querySelector('.profile-card');
        if (!nextCard) {
            window.location.href = targetUrl.href;
            return;
        }

        // Wait briefly for soft exit transition to feel smooth
        await new Promise((r) => setTimeout(r, 150));

        if (pushState) {
            window.history.pushState({}, '', targetUrl.href);
        }

        document.title = doc.title || document.title;
        document.body.classList.toggle('wide-card', doc.body.classList.contains('wide-card'));

        // Keep/swap story lightbox modal if needed
        const existingLightbox = document.getElementById('story-lightbox');
        if (existingLightbox) existingLightbox.remove();
        const nextLightbox = doc.getElementById('story-lightbox');
        if (nextLightbox) {
            document.body.appendChild(nextLightbox);
        }

        // Swap card content without touching <audio>, #music-pill, <video>, or <canvas>
        card.innerHTML = nextCard.innerHTML;
        card.classList.remove('soft-leaving');
        card.classList.remove('soft-entering');
        void card.offsetWidth;
        card.classList.add('soft-entering');

        // Re-apply active seasonal decorations, Lanyard, and page script
        applyEventTheme(activeEventKey);
        initLanyard();
        await runTargetPageScripts(doc, targetUrl);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    async function runTargetPageScripts(doc, targetUrl) {
        const scriptEls = Array.from(doc.querySelectorAll('script[src]'));
        for (const el of scriptEls) {
            const rawSrc = el.getAttribute('src') || '';
            if (!rawSrc || rawSrc.includes('effects.js')) continue;

            const resolvedUrl = new URL(rawSrc, targetUrl.href);
            const initKey = inferPageInitKey(resolvedUrl.pathname);

            if (loadedScripts.has(resolvedUrl.pathname) && initKey && typeof pageInits[initKey] === 'function') {
                pageInits[initKey]();
                continue;
            }

            await new Promise((resolve) => {
                const script = document.createElement('script');
                script.src = resolvedUrl.href;
                script.onload = () => {
                    loadedScripts.add(resolvedUrl.pathname);
                    resolve();
                };
                script.onerror = () => resolve();
                document.body.appendChild(script);
            });
        }
    }

    function inferPageInitKey(pathname) {
        if (pathname.endsWith('/script.js')) return 'hub';
        if (pathname.includes('mydiscordbot-script.js')) return 'discordbot';
        if (pathname.includes('projects-script.js')) return 'projects';
        if (pathname.includes('apikey-script.js')) return 'apikey';
        if (pathname.includes('blog-script.js')) return 'blog';
        if (pathname.includes('story-script.js')) return 'story';
        if (pathname.includes('viewsource-script.js')) return 'viewsource';
        return null;
    }

    function initParticles(eventKey) {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        const canvas = document.getElementById('bg-particles');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        let width = (canvas.width = window.innerWidth);
        let height = (canvas.height = window.innerHeight);

        const mouse = { x: -9999, y: -9999 };
        window.addEventListener('mousemove', (e) => {
            mouse.x = e.clientX;
            mouse.y = e.clientY;
        });
        window.addEventListener('mouseleave', () => {
            mouse.x = -9999;
            mouse.y = -9999;
        });

        const isFallingEvent = eventKey === 'christmas' || eventKey === 'tet' || eventKey === 'valentine';
        const baseCount = eventKey === 'christmas' ? 64 : 42;
        const particleCount = Math.min(baseCount, Math.floor((width * height) / 23000));

        const particles = Array.from({ length: particleCount }, () => createParticle(width, height, eventKey, true));

        window.addEventListener('resize', () => {
            width = canvas.width = window.innerWidth;
            height = canvas.height = window.innerHeight;
        });

        function createParticle(w, h, ev, randomY) {
            const y = randomY ? Math.random() * h : -10;
            if (ev === 'christmas') {
                return {
                    x: Math.random() * w,
                    y,
                    r: Math.random() * 2.8 + 1.1,
                    vx: (Math.random() - 0.5) * 0.5,
                    vy: Math.random() * 0.95 + 0.45,
                    sway: Math.random() * Math.PI * 2,
                    alpha: Math.random() * 0.55 + 0.3,
                    color: '255, 255, 255'
                };
            }
            if (ev === 'tet') {
                const isMai = Math.random() > 0.45;
                return {
                    x: Math.random() * w,
                    y,
                    r: Math.random() * 3.2 + 2.2,
                    vx: (Math.random() - 0.5) * 0.6,
                    vy: Math.random() * 0.8 + 0.4,
                    sway: Math.random() * Math.PI * 2,
                    alpha: Math.random() * 0.5 + 0.35,
                    color: isMai ? '255, 213, 79' : '255, 138, 175'
                };
            }
            if (ev === 'newyear') {
                return {
                    x: Math.random() * w,
                    y: Math.random() * h,
                    r: Math.random() * 2.2 + 0.8,
                    vx: (Math.random() - 0.5) * 0.4,
                    vy: -(Math.random() * 0.6 + 0.2),
                    sway: Math.random() * Math.PI * 2,
                    alpha: Math.random() * 0.6 + 0.2,
                    color: Math.random() > 0.4 ? '255, 215, 64' : '180, 190, 255'
                };
            }
            if (ev === 'halloween') {
                return {
                    x: Math.random() * w,
                    y: Math.random() * h,
                    r: Math.random() * 2.2 + 0.8,
                    vx: (Math.random() - 0.5) * 0.4,
                    vy: -(Math.random() * 0.5 + 0.15),
                    sway: 0,
                    alpha: Math.random() * 0.5 + 0.2,
                    color: Math.random() > 0.5 ? '255, 112, 67' : '186, 104, 200'
                };
            }
            if (ev === 'valentine') {
                return {
                    x: Math.random() * w,
                    y,
                    r: Math.random() * 2.8 + 1.4,
                    vx: (Math.random() - 0.5) * 0.4,
                    vy: Math.random() * 0.6 + 0.25,
                    sway: Math.random() * Math.PI * 2,
                    alpha: Math.random() * 0.5 + 0.25,
                    color: '244, 143, 177'
                };
            }
            return {
                x: Math.random() * w,
                y: Math.random() * h,
                r: Math.random() * 1.9 + 0.6,
                vx: (Math.random() - 0.5) * 0.35,
                vy: (Math.random() - 0.5) * 0.35 - 0.12,
                sway: 0,
                alpha: Math.random() * 0.45 + 0.15,
                color: '180, 190, 255'
            };
        }

        function draw() {
            ctx.clearRect(0, 0, width, height);
            for (let i = 0; i < particles.length; i++) {
                const p = particles[i];
                p.sway += 0.02;

                const dx = p.x - mouse.x;
                const dy = p.y - mouse.y;
                const dist = Math.hypot(dx, dy);
                if (dist > 0 && dist < 110) {
                    const force = (110 - dist) / 110;
                    p.x += (dx / dist) * force * 1.4;
                    p.y += (dy / dist) * force * 1.4;
                }

                p.x += p.vx + (isFallingEvent ? Math.sin(p.sway) * 0.4 : 0);
                p.y += p.vy;

                if (isFallingEvent && p.y > height + 10) {
                    particles[i] = createParticle(width, height, eventKey, false);
                    continue;
                }
                if (p.x < -10) p.x = width + 10;
                if (p.x > width + 10) p.x = -10;
                if (p.y < -10) p.y = height + 10;
                if (p.y > height + 10) p.y = -10;

                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(${p.color}, ${p.alpha})`;
                ctx.fill();

                if (!isFallingEvent) {
                    for (let j = i + 1; j < particles.length; j++) {
                        const q = particles[j];
                        const d = Math.hypot(p.x - q.x, p.y - q.y);
                        if (d < 95) {
                            ctx.beginPath();
                            ctx.moveTo(p.x, p.y);
                            ctx.lineTo(q.x, q.y);
                            ctx.strokeStyle = `rgba(${p.color}, ${(1 - d / 95) * 0.14})`;
                            ctx.lineWidth = 0.7;
                            ctx.stroke();
                        }
                    }
                }
            }
            requestAnimationFrame(draw);
        }

        draw();
    }

    /* ===================================================== */
    /* 4. Global Toast & Copy Helpers                        */
    /* ===================================================== */

    window.showToast = function (message) {
        let toast = document.getElementById('global-toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'global-toast';
            toast.className = 'toast';
            toast.innerHTML = `<i class="fa-solid fa-circle-check"></i><span></span>`;
            document.body.appendChild(toast);
        }

        toast.querySelector('span').textContent = message;
        toast.classList.add('show');

        clearTimeout(toast._hideTimer);
        toast._hideTimer = setTimeout(() => {
            toast.classList.remove('show');
        }, 2200);
    };

    window.copyWithFeedback = function (text, button, defaultHtml, successText = 'Copied!') {
        if (!navigator.clipboard) {
            window.showToast('Clipboard not available on this context.');
            return;
        }

        navigator.clipboard.writeText(text).then(() => {
            button.classList.add('copied');
            button.innerHTML = `<i class="fa-solid fa-check"></i> ${successText}`;
            button.disabled = true;
            window.showToast(successText);

            setTimeout(() => {
                button.classList.remove('copied');
                button.innerHTML = defaultHtml;
                button.disabled = false;
            }, 2000);
        }).catch(() => {
            window.showToast('Failed to copy to clipboard.');
        });
    };

    /* ===================================================== */
    /* 5. Preloader + Continuous Music Across All Pages      */
    /* ===================================================== */

    function ensureMusicUi() {
        let pill = document.getElementById('music-pill');
        let audio = document.getElementById('bg-music');

        if (!pill) {
            pill = document.createElement('div');
            pill.id = 'music-pill';
            pill.className = 'music-pill';
            pill.setAttribute('aria-label', 'Background music player');
            pill.innerHTML = `
                <button id="music-toggle" class="music-btn" type="button" aria-label="Play or pause music">
                    <i class="fa-solid fa-play"></i>
                </button>
                <div class="music-meta">
                    <div class="music-eq" aria-hidden="true"><span></span><span></span><span></span></div>
                    <span id="music-title" class="music-title">Loading...</span>
                </div>
                <button id="music-next" class="music-btn" type="button" title="Switch track" aria-label="Next track">
                    <i class="fa-solid fa-forward-step"></i>
                </button>
                <input id="music-volume" class="music-volume" type="range" min="0" max="1" step="0.05" value="0.45" aria-label="Volume">
                <div class="music-progress" aria-hidden="true">
                    <div id="music-progress-fill" class="music-progress-fill"></div>
                </div>
            `;
            document.body.appendChild(pill);
        }

        if (!audio) {
            audio = document.createElement('audio');
            audio.id = 'bg-music';
            audio.preload = 'auto';
            audio.loop = true;
            document.body.appendChild(audio);
        }

        return { pill, audio };
    }

    function readSavedMusicState() {
        try {
            const raw = sessionStorage.getItem(MUSIC_STATE_KEY);
            return raw ? JSON.parse(raw) : null;
        } catch {
            return null;
        }
    }

    function saveMusicState(state) {
        try {
            sessionStorage.setItem(MUSIC_STATE_KEY, JSON.stringify(state));
        } catch {
            // ignore
        }
    }

    async function initMusicAndPreloader() {
        // Skip music player on protected login/admin pages
        const p = window.location.pathname;
        if (p.startsWith('/story/login') || p.startsWith('/story/admin')) {
            return;
        }

        const { pill, audio } = ensureMusicUi();
        const enterScreen = document.getElementById('enter-screen');
        const toggleBtn = document.getElementById('music-toggle');
        const nextBtn = document.getElementById('music-next');
        const titleEl = document.getElementById('music-title');
        const volumeEl = document.getElementById('music-volume');
        const progressFill = document.getElementById('music-progress-fill');

        const isFileProtocol = window.location.protocol === 'file:';
        const rootPrefix = isFileProtocol ? '' : '/';

        let playlist = await discoverPlaylist(rootPrefix);
        let saved = readSavedMusicState();
        let currentIndex = saved && Number.isInteger(saved.index) ? saved.index : 0;

        function formatTrackTitle(filename) {
            return decodeURIComponent(filename)
                .replace(/\.[^/.]+$/, '')
                .replace(/[-_]+/g, ' ')
                .trim();
        }

        async function discoverPlaylist(prefix) {
            const tracks = [];
            const seen = new Set();

            const addTrack = (title, src) => {
                const clean = src.replace(/^\/+/, '');
                const path = clean.startsWith('music/') ? clean : `music/${clean}`;
                const fullSrc = `${prefix}${path}`;
                if (seen.has(fullSrc)) return;
                seen.add(fullSrc);
                tracks.push({
                    title: title || formatTrackTitle(path.split('/').pop()),
                    src: fullSrc
                });
            };

            const isLocalHost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
            if (earlyBoot && prefix === '/') {
                try {
                    const data = await earlyBoot.musicPromise;
                    if (data && Array.isArray(data.tracks)) {
                        data.tracks.forEach((t) => {
                            if (t && t.src) addTrack(t.title, t.src);
                        });
                    }
                } catch (_) {
                    // ignore
                }
            } else {
                try {
                    const res = await fetch(`${prefix}music/music.json?v=${Date.now()}`);
                    if (res.ok) {
                        const data = await res.json();
                        if (Array.isArray(data.tracks)) {
                            data.tracks.forEach((t) => {
                                if (t && t.src) addTrack(t.title, t.src);
                            });
                        }
                    }
                } catch (_) {
                    // ignore
                }
            }

            // Only probe directory listing on localhost dev servers (avoids wasted 404 on static CDNs)
            if (isLocalHost) {
                try {
                    const dirRes = await fetch(`${prefix}music/`);
                    if (dirRes.ok) {
                        const html = await dirRes.text();
                        const doc = new DOMParser().parseFromString(html, 'text/html');
                        doc.querySelectorAll('a[href]').forEach((a) => {
                            const href = a.getAttribute('href') || '';
                            if (/\.(mp3|mp4|wav|ogg|m4a|aac|flac|webm)$/i.test(href)) {
                                const file = href.split('/').pop();
                                addTrack(formatTrackTitle(file), `music/${file}`);
                            }
                        });
                    }
                } catch (_) {
                    // ignore
                }
            }

            return tracks;
        }

        function persistNow() {
            saveMusicState({
                index: currentIndex,
                currentTime: Number.isFinite(audio.currentTime) ? audio.currentTime : 0,
                playing: !audio.paused && !audio.ended,
                volume: audio.volume
            });
        }

        function syncPlayState() {
            const isPlaying = !audio.paused && !audio.ended;
            pill.classList.toggle('playing', isPlaying);
            if (toggleBtn) {
                toggleBtn.innerHTML = isPlaying
                    ? '<i class="fa-solid fa-pause"></i>'
                    : '<i class="fa-solid fa-play"></i>';
            }
            persistNow();
        }

        function loadTrack(index, autoPlay = false, seekTime = 0) {
            if (playlist.length === 0) {
                if (titleEl) titleEl.textContent = 'No sound';
                pill.style.display = 'none';
                return;
            }
            pill.style.display = '';
            currentIndex = (index + playlist.length) % playlist.length;
            const track = playlist[currentIndex];
            audio.src = track.src;
            if (titleEl) titleEl.textContent = track.title;

            if (seekTime > 0) {
                const applySeek = () => {
                    if (Number.isFinite(audio.duration) && seekTime < audio.duration) {
                        audio.currentTime = seekTime;
                    }
                };
                if (audio.readyState >= 1) applySeek();
                else audio.addEventListener('loadedmetadata', applySeek, { once: true });
            }

            if (autoPlay) {
                audio.play().then(syncPlayState).catch(() => syncPlayState());
            }
        }

        const initialVolume = saved && typeof saved.volume === 'number'
            ? saved.volume
            : (volumeEl ? parseFloat(volumeEl.value) : 0.45);
        audio.volume = initialVolume;
        if (volumeEl) volumeEl.value = String(initialVolume);

        const initialTime = saved && typeof saved.currentTime === 'number' ? saved.currentTime : 0;
        const shouldResume = Boolean(saved && saved.playing && !enterScreen);

        if (!enterScreen) {
            loadTrack(currentIndex, shouldResume, initialTime);
        }

        // If a direct sub-page load was previously playing and autoplay is blocked until interaction,
        // resume smoothly on first pointer/key interaction.
        if (shouldResume) {
            const resumeOnce = () => {
                if (audio.paused) {
                    audio.play().then(syncPlayState).catch(() => {});
                }
                document.removeEventListener('pointerdown', resumeOnce);
                document.removeEventListener('keydown', resumeOnce);
            };
            document.addEventListener('pointerdown', resumeOnce, { once: true });
            document.addEventListener('keydown', resumeOnce, { once: true });
        }

        audio.addEventListener('timeupdate', () => {
            if (progressFill && audio.duration) {
                const pct = Math.min(100, (audio.currentTime / audio.duration) * 100);
                progressFill.style.width = `${pct.toFixed(1)}%`;
            }
            persistNow();
        });

        audio.addEventListener('play', syncPlayState);
        audio.addEventListener('pause', syncPlayState);
        window.addEventListener('beforeunload', persistNow);

        // Run preloader animation on index.html and wait until audio canplay before revealing "click to enter..."
        if (enterScreen) {
            let assetsReady = false;
            const loaderEl = document.getElementById('enter-loader');
            const enterTextEl = document.getElementById('enter-text');

            // Start native streaming buffer on <audio> immediately
            loadTrack(currentIndex, false, 0);
            audio.preload = 'auto';
            audio.load();

            if (loaderEl && enterTextEl) {
                await runPreloader(audio);
                loaderEl.classList.add('done');
                enterTextEl.hidden = false;
                enterTextEl.classList.remove('waiting');
                enterTextEl.classList.add('ready');
                assetsReady = true;

                // Warm heavier images and secondary tracks silently in background
                warmSecondaryAssets(playlist.slice(1));
            } else {
                if (enterTextEl) {
                    enterTextEl.hidden = false;
                    enterTextEl.classList.remove('waiting');
                    enterTextEl.classList.add('ready');
                }
                assetsReady = true;
            }

            const enterSite = () => {
                if (!assetsReady || enterScreen.classList.contains('hidden')) return;
                enterScreen.classList.add('hidden');
                if (playlist.length > 0) {
                    audio.play().then(syncPlayState).catch(() => syncPlayState());
                }
            };

            enterScreen.addEventListener('click', enterSite);
            enterScreen.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    enterSite();
                }
            });
        }

        if (toggleBtn) {
            toggleBtn.addEventListener('click', () => {
                if (playlist.length === 0) return;
                if (audio.paused) {
                    audio.play().then(syncPlayState).catch(() => syncPlayState());
                } else {
                    audio.pause();
                    syncPlayState();
                }
            });
        }

        if (nextBtn) {
            nextBtn.addEventListener('click', () => {
                if (playlist.length === 0) return;
                loadTrack(currentIndex + 1, true, 0);
            });
        }

        if (volumeEl) {
            volumeEl.addEventListener('input', () => {
                audio.volume = parseFloat(volumeEl.value);
                persistNow();
            });
        }
    }

    function waitForAudioCanPlay(audio, maxWaitMs = 2600) {
        if (!audio || !audio.src) return Promise.resolve();
        // readyState >= 3 (HAVE_FUTURE_DATA) means audio can start immediately with 0ms delay
        if (audio.readyState >= 3) return Promise.resolve();

        return new Promise((resolve) => {
            let done = false;
            const finish = () => {
                if (done) return;
                done = true;
                audio.removeEventListener('canplay', finish);
                audio.removeEventListener('canplaythrough', finish);
                audio.removeEventListener('error', finish);
                resolve();
            };

            audio.addEventListener('canplay', finish, { once: true });
            audio.addEventListener('canplaythrough', finish, { once: true });
            audio.addEventListener('error', finish, { once: true });
            setTimeout(finish, maxWaitMs);
        });
    }

    function warmSecondaryAssets(extraTracks) {
        if (window.location.protocol === 'file:') return;
        BACKGROUND_PRELOAD_URLS.forEach((url) => {
            fetch(url, { cache: 'force-cache', priority: 'low' }).catch(() => {});
        });
        if (Array.isArray(extraTracks)) {
            extraTracks.forEach((t) => {
                if (t && t.src) {
                    fetch(t.src, { cache: 'force-cache', priority: 'low' }).catch(() => {});
                }
            });
        }
    }

    async function runPreloader(audio) {
        const barFill = document.getElementById('loader-bar-fill');
        const statusEl = document.getElementById('loader-status');

        if (window.location.protocol === 'file:') {
            if (barFill) barFill.style.width = '100%';
            if (statusEl) statusEl.textContent = 'Ready 100%';
            return;
        }

        let assetsPct = earlyBoot ? earlyBoot.getPct() : 0;
        let audioReady = Boolean(audio && audio.readyState >= 3);

        const renderProgress = () => {
            // 70% weight for lightweight pages/scripts, 30% weight for audio canplay readiness
            const pct = Math.min(100, Math.round(assetsPct * 0.7 + (audioReady ? 30 : 10)));
            if (barFill) barFill.style.width = `${pct}%`;
            if (statusEl) statusEl.textContent = `Loading resources... ${pct}%`;
        };

        renderProgress();

        const unsub = earlyBoot
            ? earlyBoot.subscribe((p) => {
                assetsPct = p;
                renderProgress();
            })
            : () => {};

        const assetsWait = earlyBoot
            ? earlyBoot.allAssetsDone
            : Promise.allSettled(
                PRELOAD_URLS.map((url) =>
                    fetch(url, { cache: 'force-cache' })
                        .then(async (res) => {
                            if (res.ok && (url.endsWith('.html') || url === '/')) {
                                preloadedHtml[url] = await res.text();
                            }
                        })
                        .catch(() => {})
                )
            );

        const audioWait = waitForAudioCanPlay(audio, 2500).then(() => {
            audioReady = true;
            renderProgress();
        });

        await Promise.race([
            Promise.all([assetsWait, audioWait]),
            new Promise((resolve) => setTimeout(resolve, 2600))
        ]);

        unsub();
        if (barFill) barFill.style.width = '100%';
        if (statusEl) statusEl.textContent = 'Ready 100%';
        await new Promise((resolve) => setTimeout(resolve, 140));
    }

    function initCursorGlow() {
        if (window.matchMedia('(pointer: coarse)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            return;
        }
        const glow = document.createElement('div');
        glow.className = 'cursor-glow';
        document.body.appendChild(glow);

        window.addEventListener('mousemove', (e) => {
            glow.style.opacity = '1';
            glow.style.left = `${e.clientX}px`;
            glow.style.top = `${e.clientY}px`;
        });
        document.addEventListener('mouseleave', () => {
            glow.style.opacity = '0';
        });
    }

    function initCustomCursor() {
        if (!window.matchMedia('(pointer: fine)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            return;
        }

        const dot = document.createElement('div');
        dot.className = 'custom-cursor-dot';
        const ring = document.createElement('div');
        ring.className = 'custom-cursor-ring';
        document.body.appendChild(ring);
        document.body.appendChild(dot);
        document.body.classList.add('has-custom-cursor');

        let mouseX = -100;
        let mouseY = -100;
        let ringX = -100;
        let ringY = -100;
        let visible = false;

        function animateRing() {
            ringX += (mouseX - ringX) * 0.18;
            ringY += (mouseY - ringY) * 0.18;
            ring.style.left = `${ringX.toFixed(1)}px`;
            ring.style.top = `${ringY.toFixed(1)}px`;
            requestAnimationFrame(animateRing);
        }
        requestAnimationFrame(animateRing);

        window.addEventListener('mousemove', (e) => {
            mouseX = e.clientX;
            mouseY = e.clientY;
            dot.style.left = `${mouseX}px`;
            dot.style.top = `${mouseY}px`;
            if (!visible) {
                visible = true;
                dot.style.opacity = '1';
                ring.style.opacity = '1';
            }

            const interactive = e.target.closest('a, button, input, textarea, .discord-badge, .story-card, .enter-screen');
            ring.classList.toggle('hovering', Boolean(interactive));
        });

        window.addEventListener('mousedown', () => {
            dot.classList.add('clicking');
            ring.classList.add('clicking');
        });

        window.addEventListener('mouseup', () => {
            dot.classList.remove('clicking');
            ring.classList.remove('clicking');
        });

        document.addEventListener('mouseleave', () => {
            visible = false;
            dot.style.opacity = '0';
            ring.style.opacity = '0';
        });
    }
})();
