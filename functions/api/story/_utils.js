/**
 * Shared helpers for Story API Cloudflare Pages Functions
 * (Zero KV, Zero R2 — uses Cloudflare Edge Cache + GitHub Contents API).
 *
 * Env variables required in Cloudflare Pages Dashboard:
 * - STORY_PASS: Admin login password
 * - CF_API_KEY: Cloudflare API Key/Token (verified on server only)
 * - GITHUB_TOKEN: GitHub PAT with Contents Read/Write on your repo
 * - GITHUB_REPO: e.g. "iamprmgvyt/prmgvyt.io.vn"
 * - GITHUB_BRANCH: optional, defaults to "main"
 * - SESSION_SECRET: optional HMAC signing key
 */

const MAX_FAILED_ATTEMPTS = 5;
const BLOCK_DURATION_SEC = 30 * 60; // 30 minutes
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

export function isVietnamOrLocal(request) {
    const url = new URL(request.url);
    if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') {
        return true;
    }
    const country = request.cf && request.cf.country;
    return country === 'VN';
}

export function notFoundResponse() {
    return new Response('404 - Không tìm thấy trang này.', {
        status: 404,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' }
    });
}

export function jsonResponse(data, status = 200, extraHeaders = {}) {
    return new Response(JSON.stringify(data), {
        status,
        headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-store',
            ...extraHeaders
        }
    });
}

export function getClientIp(request) {
    return (
        request.headers.get('CF-Connecting-IP') ||
        request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ||
        'unknown'
    );
}

export function timingSafeEqual(a, b) {
    if (typeof a !== 'string' || typeof b !== 'string') return false;
    const enc = new TextEncoder();
    const bufA = enc.encode(a);
    const bufB = enc.encode(b);
    if (bufA.length !== bufB.length) return false;
    let diff = 0;
    for (let i = 0; i < bufA.length; i++) {
        diff |= bufA[i] ^ bufB[i];
    }
    return diff === 0;
}

async function getSigningKey(env) {
    const secret = env.SESSION_SECRET || `${env.STORY_PASS || ''}:${env.CF_API_KEY || ''}:prmgvyt`;
    const enc = new TextEncoder();
    return crypto.subtle.importKey(
        'raw',
        enc.encode(secret),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign', 'verify']
    );
}

export async function createSessionCookie(env) {
    const exp = Date.now() + SESSION_TTL_MS;
    const payload = btoa(JSON.stringify({ role: 'admin', exp }));
    const key = await getSigningKey(env);
    const sigBuf = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
    const sig = btoa(String.fromCharCode(...new Uint8Array(sigBuf)));
    const token = `${payload}.${sig}`;

    return `story_session=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`;
}

export async function verifySession(request, env) {
    const cookieHeader = request.headers.get('Cookie') || '';
    const match = cookieHeader.match(/(?:^|;\s*)story_session=([^;]+)/);
    if (!match) return false;

    const raw = decodeURIComponent(match[1]);
    const parts = raw.split('.');
    if (parts.length !== 2) return false;

    const [payload, sigB64] = parts;
    try {
        const key = await getSigningKey(env);
        const sigBytes = Uint8Array.from(atob(sigB64), (c) => c.charCodeAt(0));
        const valid = await crypto.subtle.verify(
            'HMAC',
            key,
            sigBytes,
            new TextEncoder().encode(payload)
        );
        if (!valid) return false;

        const data = JSON.parse(atob(payload));
        return Boolean(data && data.role === 'admin' && typeof data.exp === 'number' && data.exp > Date.now());
    } catch {
        return false;
    }
}

/* ===================================================== */
/* Edge Cache IP Rate Limiter (Zero KV/R2 Required)      */
/* ===================================================== */

function rateLimitKeyUrl(ip) {
    return new Request(`https://ratelimit.prmgvyt.internal/${encodeURIComponent(ip)}`);
}

export async function checkRateLimit(ip) {
    try {
        const cache = caches.default;
        const match = await cache.match(rateLimitKeyUrl(ip));
        if (!match) return { blocked: false, remaining: MAX_FAILED_ATTEMPTS };

        const record = await match.json();
        if (record.blockedUntil && record.blockedUntil > Date.now()) {
            const mins = Math.ceil((record.blockedUntil - Date.now()) / 60000);
            return { blocked: true, minutesLeft: mins };
        }
        return {
            blocked: false,
            count: record.count || 0,
            remaining: Math.max(0, MAX_FAILED_ATTEMPTS - (record.count || 0))
        };
    } catch {
        return { blocked: false, remaining: MAX_FAILED_ATTEMPTS };
    }
}

export async function recordFailedAttempt(ip) {
    try {
        const cache = caches.default;
        const req = rateLimitKeyUrl(ip);
        const prevRes = await cache.match(req);
        let count = 1;
        if (prevRes) {
            const prev = await prevRes.json();
            if (!prev.blockedUntil || prev.blockedUntil <= Date.now()) {
                count = (prev.count || 0) + 1;
            }
        }

        const blocked = count >= MAX_FAILED_ATTEMPTS;
        const payload = {
            count,
            blockedUntil: blocked ? Date.now() + BLOCK_DURATION_SEC * 1000 : 0
        };

        await cache.put(
            req,
            new Response(JSON.stringify(payload), {
                headers: {
                    'Content-Type': 'application/json',
                    'Cache-Control': `public, max-age=${BLOCK_DURATION_SEC}`
                }
            })
        );

        return {
            blocked,
            remaining: Math.max(0, MAX_FAILED_ATTEMPTS - count)
        };
    } catch {
        return { blocked: false, remaining: MAX_FAILED_ATTEMPTS - 1 };
    }
}

export async function clearRateLimit(ip) {
    try {
        await caches.default.delete(rateLimitKeyUrl(ip));
    } catch {
        // ignore
    }
}

/* ===================================================== */
/* GitHub Contents API Helpers (Triggers CF Auto-Deploy) */
/* ===================================================== */

function githubHeaders(env) {
    return {
        Authorization: `Bearer ${env.GITHUB_TOKEN}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'prmgvyt-story-admin',
        'X-GitHub-Api-Version': '2022-11-28'
    };
}

export async function githubGetFile(env, filePath) {
    const branch = env.GITHUB_BRANCH || 'main';
    const url = `https://api.github.com/repos/${env.GITHUB_REPO}/contents/${filePath}?ref=${encodeURIComponent(branch)}`;
    const res = await fetch(url, { headers: githubHeaders(env) });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`GitHub GET failed (${res.status})`);
    return res.json();
}

export async function githubPutFile(env, filePath, base64Content, message, sha = null) {
    const branch = env.GITHUB_BRANCH || 'main';
    const url = `https://api.github.com/repos/${env.GITHUB_REPO}/contents/${filePath}`;
    const body = { message, content: base64Content, branch };
    if (sha) body.sha = sha;

    const res = await fetch(url, {
        method: 'PUT',
        headers: { ...githubHeaders(env), 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
    });
    if (!res.ok) {
        const errText = await res.text();
        throw new Error(`GitHub PUT failed (${res.status}): ${errText}`);
    }
    return res.json();
}

export async function githubDeleteFile(env, filePath, message, sha) {
    const branch = env.GITHUB_BRANCH || 'main';
    const url = `https://api.github.com/repos/${env.GITHUB_REPO}/contents/${filePath}`;
    const res = await fetch(url, {
        method: 'DELETE',
        headers: { ...githubHeaders(env), 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, sha, branch })
    });
    if (!res.ok && res.status !== 404) {
        throw new Error(`GitHub DELETE failed (${res.status})`);
    }
}

export function arrayBufferToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    const chunkSize = 0x8000;
    let binary = '';
    for (let i = 0; i < bytes.length; i += chunkSize) {
        binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    }
    return btoa(binary);
}

export function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    return arrayBufferToBase64(bytes.buffer);
}

export function base64ToUtf8(b64) {
    const binary = atob(b64.replace(/\s/g, ''));
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
}
