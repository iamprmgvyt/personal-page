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

    if (!env.STORY_PASS || !env.CF_API_KEY) {
        return jsonResponse(
            { ok: false, error: 'Server chưa cấu hình STORY_PASS hoặc CF_API_KEY trong Cloudflare Pages.' },
            500
        );
    }

    const ip = getClientIp(request);
    const rate = await checkRateLimit(ip);
    if (rate.blocked) {
        return jsonResponse(
            { ok: false, error: `IP của bạn đã bị tạm khóa do nhập sai nhiều lần. Thử lại sau ${rate.minutesLeft} phút.` },
            403
        );
    }

    let body;
    try {
        body = await request.json();
    } catch {
        return jsonResponse({ ok: false, error: 'Dữ liệu gửi lên không hợp lệ.' }, 400);
    }

    const password = String(body.password || '');
    const apiKey = String(body.apiKey || '');

    const passOk = timingSafeEqual(password, env.STORY_PASS);
    const keyOk = timingSafeEqual(apiKey, env.CF_API_KEY);

    if (!passOk || !keyOk) {
        const result = await recordFailedAttempt(ip);
        if (result.blocked) {
            return jsonResponse(
                { ok: false, error: 'Sai mật khẩu hoặc API Key quá 5 lần. IP đã bị chặn 30 phút!' },
                403
            );
        }
        return jsonResponse(
            { ok: false, error: `Sai mật khẩu hoặc CF API Key! Còn ${result.remaining} lần thử.` },
            401
        );
    }

    await clearRateLimit(ip);
    const cookie = await createSessionCookie(env);

    return jsonResponse(
        { ok: true, message: 'Đăng nhập thành công!' },
        200,
        { 'Set-Cookie': cookie }
    );
}
