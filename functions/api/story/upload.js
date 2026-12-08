import {
    isVietnamOrLocal,
    notFoundResponse,
    jsonResponse,
    verifySession,
    githubGetFile,
    githubPutFile,
    arrayBufferToBase64,
    utf8ToBase64,
    base64ToUtf8
} from './_utils.js';

const MAX_FILE_SIZE = 18 * 1024 * 1024; // 18 MB

export async function onRequestPost(context) {
    const { request, env } = context;

    if (!isVietnamOrLocal(request)) {
        return notFoundResponse();
    }

    if (!(await verifySession(request, env))) {
        return jsonResponse({ ok: false, error: 'Phiên đăng nhập hết hạn hoặc chưa đăng nhập.' }, 401);
    }

    if (!env.GITHUB_TOKEN || !env.GITHUB_REPO) {
        return jsonResponse(
            { ok: false, error: 'Chưa cấu hình GITHUB_TOKEN hoặc GITHUB_REPO trong Cloudflare Pages.' },
            500
        );
    }

    let formData;
    try {
        formData = await request.formData();
    } catch {
        return jsonResponse({ ok: false, error: 'Form upload không hợp lệ.' }, 400);
    }

    const file = formData.get('image');
    const title = String(formData.get('title') || '').trim().slice(0, 100);
    const game = String(formData.get('game') || '').trim().slice(0, 60);
    const caption = String(formData.get('caption') || '').trim().slice(0, 500);

    if (!file || typeof file.arrayBuffer !== 'function' || file.size === 0) {
        return jsonResponse({ ok: false, error: 'Vui lòng chọn ảnh để đăng.' }, 400);
    }

    if (!file.type || !file.type.startsWith('image/')) {
        return jsonResponse({ ok: false, error: 'Chỉ hỗ trợ tải lên file ảnh.' }, 400);
    }

    if (file.size > MAX_FILE_SIZE) {
        return jsonResponse({ ok: false, error: 'Ảnh vượt quá giới hạn 18 MB.' }, 400);
    }

    const extMap = {
        'image/png': 'png',
        'image/jpeg': 'jpg',
        'image/jpg': 'jpg',
        'image/webp': 'webp',
        'image/gif': 'gif'
    };
    const ext = extMap[file.type] || 'png';
    const id = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
    const imageFileName = `${id}.${ext}`;
    const imagePath = `story/images/${imageFileName}`;

    try {
        // 1. Push image file to GitHub (triggers Cloudflare Pages auto-deploy)
        const imgBase64 = arrayBufferToBase64(await file.arrayBuffer());
        await githubPutFile(env, imagePath, imgBase64, `story: add ${imageFileName}`);

        // 2. Update story/stories.json
        const indexFile = await githubGetFile(env, 'story/stories.json');
        let stories = [];
        let indexSha = null;
        if (indexFile && indexFile.content) {
            indexSha = indexFile.sha;
            const parsed = JSON.parse(base64ToUtf8(indexFile.content));
            if (Array.isArray(parsed.stories)) stories = parsed.stories;
        }

        const newStory = {
            id,
            title: title || 'Gaming Moment',
            game: game || 'Gaming',
            caption,
            image: `/story/images/${imageFileName}`,
            imageFile: imageFileName,
            createdAt: new Date().toISOString()
        };

        stories.unshift(newStory);
        await githubPutFile(
            env,
            'story/stories.json',
            utf8ToBase64(JSON.stringify({ stories }, null, 4)),
            `story: update stories.json (${id})`,
            indexSha
        );

        return jsonResponse({ ok: true, story: newStory });
    } catch (err) {
        return jsonResponse({ ok: false, error: err.message || 'Upload thất bại.' }, 500);
    }
}
