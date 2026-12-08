import {
    isVietnamOrLocal,
    notFoundResponse,
    jsonResponse,
    getClientIp,
    timingSafeEqual,
    createSessionCookie,
    checkRateLimit,
    recordFailedAttempt,
    clearRateLimit
} from './_utils.js';

export async function onRequestPost(context) {
    const { request, env } = context;

    if (!isVietnamOrLocal(request)) {
        return notFoundResponse();
    }

    if (!env.STORY_PASS) {
        return jsonResponse(
            { ok: false, error: 'Server is missing STORY_PASS.' },
            500
        );
    }

    const ip = getClientIp(request);
    const rate = await checkRateLimit(ip);
    if (rate.blocked) {
        return jsonResponse(
            { ok: false, error: `Your IP is temporarily blocked. Try again in ${rate.minutesLeft} min.` },
            403
        );
    }

    let body;
    try {
        body = await request.json();
    } catch {
        return jsonResponse({ ok: false, error: 'Invalid request body.' }, 400);
    }

    const password = String(body.password || '');
    const passOk = timingSafeEqual(password, env.STORY_PASS);

    if (!passOk) {
        const result = await recordFailedAttempt(ip);
        if (result.blocked) {
            return jsonResponse(
                { ok: false, error: 'Too many failed attempts. Your IP is blocked for 30 minutes.' },
                403
            );
        }
        return jsonResponse(
            { ok: false, error: `Invalid password. ${result.remaining} attempts left.` },
            401
        );
    }

    await clearRateLimit(ip);
    const cookie = await createSessionCookie(env);

    return jsonResponse(
        { ok: true, message: 'Signed in successfully!' },
        200,
        { 'Set-Cookie': cookie }
    );
}
