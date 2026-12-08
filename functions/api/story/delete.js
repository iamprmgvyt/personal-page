import {
    isVietnamOrLocal,
    notFoundResponse,
    jsonResponse,
    verifySession,
    githubGetFile,
    githubPutFile,
    githubDeleteFile,
    utf8ToBase64,
    base64ToUtf8
} from './_utils.js';

export async function onRequestPost(context) {
    const { request, env } = context;

    if (!isVietnamOrLocal(request)) {
        return notFoundResponse();
    }

    if (!(await verifySession(request, env))) {
        return jsonResponse({ ok: false, error: 'Unauthorized.' }, 401);
    }

    if (!env.GITHUB_TOKEN || !env.GITHUB_REPO) {
        return jsonResponse({ ok: false, error: 'Server is missing GITHUB_TOKEN or GITHUB_REPO.' }, 500);
    }

    let body;
    try {
        body = await request.json();
    } catch {
        return jsonResponse({ ok: false, error: 'Invalid request.' }, 400);
    }

    const id = String(body.id || '').trim();
    if (!id) {
        return jsonResponse({ ok: false, error: 'Missing story ID.' }, 400);
    }

    try {
        const indexFile = await githubGetFile(env, 'story/stories.json');
        if (!indexFile || !indexFile.content) {
            return jsonResponse({ ok: false, error: 'stories.json not found.' }, 404);
        }

        const parsed = JSON.parse(base64ToUtf8(indexFile.content));
        const stories = Array.isArray(parsed.stories) ? parsed.stories : [];
        const target = stories.find((s) => s.id === id);
        if (!target) {
            return jsonResponse({ ok: false, error: 'Story not found.' }, 404);
        }

        const updated = stories.filter((s) => s.id !== id);
        await githubPutFile(
            env,
            'story/stories.json',
            utf8ToBase64(JSON.stringify({ stories: updated }, null, 4)),
            `story: remove ${id}`,
            indexFile.sha
        );

        if (target.imageFile) {
            const imgMeta = await githubGetFile(env, `story/images/${target.imageFile}`);
            if (imgMeta && imgMeta.sha) {
                await githubDeleteFile(
                    env,
                    `story/images/${target.imageFile}`,
                    `story: delete ${target.imageFile}`,
                    imgMeta.sha
                );
            }
        }

        return jsonResponse({ ok: true });
    } catch (err) {
        return jsonResponse({ ok: false, error: err.message || 'Xóa thất bại.' }, 500);
    }
}
