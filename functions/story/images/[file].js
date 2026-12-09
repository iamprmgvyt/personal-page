export async function onRequestGet(context) {
    const { request, env, params } = context;
    const file = params.file;

    if (!file || !/^[a-zA-Z0-9._-]+$/.test(file)) {
        return new Response('Not found', { status: 404 });
    }

    // 1. Try deployed static asset on Cloudflare Pages CDN first
    try {
        if (env.ASSETS) {
            const assetRes = await env.ASSETS.fetch(request);
            const ct = (assetRes.headers.get('content-type') || '').toLowerCase();
            if (assetRes.ok && ct.startsWith('image/')) {
                return assetRes;
            }
        }
    } catch (_) {
        // Fall through to GitHub live fetch
    }

    // 2. Fallback to GitHub directly so newly uploaded images display immediately before Pages finishes building
    if (env.GITHUB_TOKEN && env.GITHUB_REPO) {
        const branch = env.GITHUB_BRANCH || 'main';
        const ghUrl = `https://api.github.com/repos/${env.GITHUB_REPO}/contents/story/images/${encodeURIComponent(file)}?ref=${encodeURIComponent(branch)}`;
        const ghRes = await fetch(ghUrl, {
            headers: {
                Authorization: `Bearer ${env.GITHUB_TOKEN}`,
                Accept: 'application/vnd.github.raw+json',
                'User-Agent': 'prmgvyt-story-image',
                'X-GitHub-Api-Version': '2022-11-28'
            }
        });

        if (ghRes.ok) {
            const ext = file.split('.').pop()?.toLowerCase();
            const mimeMap = {
                jpg: 'image/jpeg',
                jpeg: 'image/jpeg',
                png: 'image/png',
                webp: 'image/webp',
                gif: 'image/gif'
            };
            return new Response(ghRes.body, {
                status: 200,
                headers: {
                    'Content-Type': mimeMap[ext] || 'image/jpeg',
                    'Cache-Control': 'public, max-age=3600'
                }
            });
        }
    }

    return new Response('Image not found', { status: 404 });
}
