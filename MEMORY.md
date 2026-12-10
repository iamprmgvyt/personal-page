# Project Memory — prmgvyt Ecosystem (`prmgvyt.io.vn`)

> Reference log for future AI agents and maintainers. Keep all secrets out of this file and out of `viewsource/viewsource.json`.

## 1. Repository & Hosting
- **GitHub Repo**: `https://github.com/iamprmgvyt/personal-page` (branch `main`).
- **Hosting**: **Cloudflare Pages** (`prmgvyt` project) auto-deploying from `main`.
- **Upload Limit**: Cloudflare Pages enforces a **25 MB per-file limit**.
  - Example: `music/khong-phai.mp4` and `music/last-christmas.mp4` were converted to lightweight 96 kbps audio-only MP3s (`music/khong-phai.mp3` at 1.78 MB and `music/last-christmas.mp3` at 3.19 MB via `imageio_ffmpeg`); `effects.js` streams audio natively and gates `click to enter...` on `canplay` (`readyState >= 3`, capped at 2.6s) while deferring heavy bot PNG warming until after audio is ready.

---

## 2. Unified Design System (`style.css`, `effects.js`)
All pages share a unified **Dark Glassmorphism** aesthetic:
- **Background**:
  - Fullscreen `<video class="bg-video" autoplay muted loop playsinline>` pointing to `bg-minecraft.mp4` (`../bg-minecraft.mp4` or `../../bg-minecraft.mp4` on nested pages). `bg-minecraft.mp4` is a 4.91 MB 720p muted H.264 `+faststart` loop of Public Domain Glacier Bay Night Sky with Aurora Borealis & Moon (sourced from Wikimedia Commons).
  - If the video fails to load, `initVideoFallback()` in `effects.js` hides the `<video>` element cleanly so the animated dark mesh gradient, `.bg-orb` glows, and interactive `<canvas id="bg-particles">` render seamlessly underneath the `rgba(0, 0, 0, 0.6)` `.bg-overlay`.
- **Main Card (`.profile-card`)**:
  - `max-width: 450px` (`680px` when `body.wide-card` is set on `viewsource` and `story`), translucent frosted glass `background: rgba(18, 19, 28, 0.44)`, `backdrop-filter: blur(18px) saturate(135%)`, `border-radius: 32px`, `border: 1px solid rgba(255, 255, 255, 0.16)`, softened `.bg-overlay` (`rgba(0, 0, 0, 0.48)`) so the background video shows through cleanly.
  - Rotating conic aura behind square `.block-icon` (`border-radius: 22px`, `avatar.png`).
- **Typography & Colors**:
  - Google Font **`Quicksand`** (`500`, `600`, `700`) + **FontAwesome `6.5.1`**.
  - Primary text `#ffffff`, secondary `#aaaaaa`, Discord accent `#5865F2`, success/copy feedback `#43a047`.
- **Navigation & Footer**:
  - Top corners inside `.profile-card`: left pill (`Hub` / back link or Lanyard status on `index.html`), right pill (`https://discord.gg/CVT5e2Q5MZ`).
  - Bottom footer: `&copy; 2026 prmgvyt. All rights reserved.`
- **Interactive JS Animations (`effects.js`)**:
  - `initSpotlightAndTilt()`: cursor-tracking radial spotlight (`--mouse-x`, `--mouse-y`) + smooth `requestAnimationFrame` 3D tilt on `.profile-card` (disabled on coarse pointers & `prefers-reduced-motion`).
  - `initClickRipples()`: `.ripple-wave` on `.link-button`, `.action-btn`, `.nav-pill`, `.file-button`.
  - `initParticles()`: mouse-reactive canvas particles (constellation lines in default mode; falling snow/petals in seasonal modes).
  - `initPageTransitions()`: smooth exit fade on internal `.html` navigation.
  - `initCursorGlow()` & `initCustomCursor()`: soft `.cursor-glow` follower plus 0ms hardware SVG custom cursor on `@media (pointer: fine)` paired with a GPU `translate3d` trailing glass ring.
  - `copyWithFeedback()` & `showToast()`: turns copy buttons green (`#43a047`) with toast notification.

---

## 3. Hub (`index.html`, `script.js`, `buttons.json`, `sw.js`) — guns.lol Style
- **Preloader + Entry Screen (`#enter-screen`)**:
  - Before revealing `click to enter...`, `#enter-loader` runs `runPreloader()` in `effects.js` (spinning avatar ring, progress bar, percentage `0% -> 100%`) to preload and warm browser/`sw.js` cache for all sub-page HTMLs, scripts, JSONs, bot images, and the primary audio track (with a 4s timeout safeguard).
  - Once complete, `#enter-loader` fades out and reveals centered `click to enter...` (no subtitle), unlocking audio playback on click/Enter/Space.
- **Continuous Music & Soft SPA Navigation (`#music-pill`, `effects.js`, `sw.js`)**:
  - **Soft SPA Router (`navigateSoft`)**: Intercepts internal navigation across Hub and all public sub-pages (`/discordbot/`, `/projects/`, `/api/`, `/blog/`, `/story/`, `/viewsource/`) and swaps `.profile-card` + runs `__registerPageInit` hooks without unmounting `<audio id="bg-music">` or `#music-pill`, so audio continues playing seamlessly at the exact timestamp across page switches.
  - **`sessionStorage` Sync (`prmgvyt_music_state`)**: Continuously saves `{ index, currentTime, playing, volume }` so direct sub-page visits or reloads resume at the saved timestamp.
  - **Service Worker (`sw.js`)**: Uses `CACHE_NAME = 'prmgvyt-assets-v4'`. Pre-caches static assets for instant transitions (including `/api/apikey*` and `/badges/*`), uses Network-First for `.json`, bypasses `/api/story/*`, `/story/login*`, `/story/admin*`, `/story/images/*`, and rejects caching Cloudflare Pages `text/html` SPA fallbacks under non-HTML paths.
  - Play/Pause, animated equalizer bars, track switcher, volume slider, and `#music-progress-fill` progress hairline.
  - **No hardcoded playlist in JS**: `discoverPlaylist()` in `effects.js` loads `music/music.json?v=${Date.now()}` and also scans `music/` directory listings if exposed by the server.
  - Current tracks in `music/`: `khong-phai.mp3` (1.78 MB) and `last-christmas.mp3` (3.19 MB).
- **Profile Details**:
  - Heading is `prmgvyt` (no wave emoji), followed by `.discord-badges-row` (8 official Discord badge icons in `badges/` with hover tooltips) and `.profile-badges` (`Developer`, `Vietnam`, `prmgvyt`).
  - Link buttons (`.hub-link`) render from `buttons.json?v=${Date.now()}` with an icon box, label, and sliding arrow (includes GitHub, YouTube, Discord, Facebook, Gaming Story, Blog, My Projects, My Discord Bots, API Keys, Source Of Web).

---

## 4. Lanyard Live Discord Status (`effects.js`)
- Polls `https://api.lanyard.rest/v1/users/1262304052361035857` every 20 seconds.
- Updates `[data-lanyard-status]` dot/text (`Online`, `Idle`, `Do Not Disturb`, `Offline`) on all statuses.
- `#discord-presence` card on `index.html` is shown when status is `online`, `idle`, or `dnd` (prioritizing Spotify → Playing activity → Custom status), and hidden automatically when `offline` so only the top-left gray Offline dot shows.

---

## 5. Automatic Seasonal / Event Themes (`effects.js`, `style.css`)
`detectActiveEvent()` automatically applies seasonal themes based on local date (no manual toggle button):
- **Christmas (`theme-christmas`, Dec 1–28)**: SVG Santa hat on `.block-icon-wrap`, twinkling top fairy lights (`.event-lights`), falling snow particles, red/green aura & `🎄 Merry Christmas` footer tag.
- **Tết Nguyên Đán (`theme-tet`, Lunar New Year lookup 2025–2030, `-8` to `+7` days)**: SVG red lantern charm, red/gold fairy lights, falling apricot/peach petals, `🧧 Chúc Mừng Năm Mới` footer tag.
- **New Year (`theme-newyear`, Dec 29–Jan 5)**, **Valentine (`theme-valentine`, Feb 12–15)**, **Halloween (`theme-halloween`, Oct 25–Nov 1)**.

---

## 6. Sub-Pages & Data Files
All JSON fetches include `?v=${Date.now()}` cache-busting:
- `discordbot/` (`mydiscordbot.html`, `mydiscordbot-script.js`, `mydiscordbot.json`): displays `name`, `description`, `prefix`, `status`, `Invite`, `Copy Link`, and `Website`.
- `projects/` (`myprojects.html`, `projects-script.js`, `projects.json`): displays project cards, tech tags, `View Code`, `Copy Link`.
- `api/` (`apikey.html`, `apikey-script.js`, `apikey.json`): displays public API keys with copy button. *(An old OpenAI key was removed from `apikey.json` so GitHub Push Protection does not block pushes).*
- `blog/` (`blog.html`, `blog-script.js`, `blog.json`): displays blog posts.
- `viewsource/` (`viewsource.html`, `viewsource-script.js`, `viewsource.json`): public code viewer for 23 frontend files.

---

## 7. Gaming Story System (`story/`, `functions/`)
Built natively on **Cloudflare Pages Functions** with **zero R2 and zero KV** (no credit card required):
- **Storage**: `functions/api/story/upload.js` and `delete.js` commit uploaded images to `story/images/` and update `story/stories.json` via the **GitHub Contents API**, which triggers Cloudflare Pages to auto-deploy. `functions/story/images/[file].js` serves deployed static images via `env.ASSETS` and falls back to live GitHub raw contents so newly uploaded screenshots appear immediately before Pages finishes building.
- **Public Gallery (`/story`, `story/index.html`, `story/story-script.js`)**:
  - Accessible worldwide. Fetches `/api/story/list` (live GitHub `stories.json`) with fallback to static `stories.json`. Supports fullscreen lightbox preview.
- **Geo-Blocked Admin (`/story/login/`, `/story/admin/`, `functions/story/_middleware.js`)**:
  - All UI and API strings are in **English**.
  - **Vietnam-only**: `isVietnamOrLocal()` checks `request.cf.country === 'VN'` (plus `localhost`/`127.0.0.1`). Non-VN IPs hitting `/story/login`, `/story/admin`, or protected APIs receive `404 - Page not found.`.
  - **Auth**: `/story/login/` checks `STORY_PASS` only (the CF API Key input field was removed from the login form) using `timingSafeEqual()`, and sets an HMAC-SHA256 signed `HttpOnly; Secure; SameSite=Strict` `story_session` cookie.
  - **Brute-Force Protection**: `functions/api/story/_utils.js` uses Cloudflare Edge Cache (`caches.default`) to track failed login attempts per `CF-Connecting-IP` (5 failures → 30-minute block with `403`).
- **Required Cloudflare Pages Environment Variables** (Encrypted on server, never in client files):
  - `STORY_PASS`: Admin password for `/story/login`.
  - `GITHUB_TOKEN`: Fine-grained GitHub PAT with `Contents: Read and write` on `iamprmgvyt/personal-page`.
  - `GITHUB_REPO`: `iamprmgvyt/personal-page`.
  - Optional: `GITHUB_BRANCH` (default `main`), `SESSION_SECRET`, `CF_API_KEY`.

---

## 8. Guardrails for Future Agents
1. **Never expose private/admin/secret files in `viewsource/viewsource.json`**: Keep `story/login/*`, `story/admin/*`, `functions/*`, and `MEMORY.md` **excluded** when regenerating `viewsource/viewsource.json`.
2. **Never store tokens, passwords, or real API secrets in git-tracked files** (GitHub Push Protection `GH013` will block pushes).
3. **Whenever public frontend files change**, regenerate `viewsource/viewsource.json` from disk, run `node --check` on edited `.js` files, validate `.json` files, and push to `origin main`.

---

## 9. Recent Commit History
- `8941acb` — `feat: add preloader before click-to-enter, sw.js cache & seamless continuous music via soft SPA routing`
- `74cc44b` — `docs: add MEMORY.md for future agents`
- `332eff1` — `style: add avatar aura halo, profile badges, icon-boxed hub links & music progress`
- `c68b0a5` — `chore: require only STORY_PASS on /story/login`
- `5c664f6` — `chore: translate Story UI & API messages to English`
- `f123bdb` — `feat: upgrade dark glassmorphism UI, guns.lol music, Lanyard status, auto themes & gaming story`
