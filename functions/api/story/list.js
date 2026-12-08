import { jsonResponse, githubGetFile, base64ToUtf8 } from './_utils.js';

export async function onRequestGet(context) {
    const { env } = context;

    // Prefer live GitHub stories.json so newly uploaded stories appear immediately
    if (env.GITHUB_TOKEN && env.GITHUB_REPO) {
        try {
            const file = await githubGetFile(env, 'story/stories.json');
            if (file && file.content) {
                const parsed = JSON.parse(base64ToUtf8(file.content));
                return jsonResponse({
                    stories: Array.isArray(parsed.stories) ? parsed.stories : []
                });
            }
        } catch {
            // Fall through to static asset fallback
        }
    }

    return jsonResponse({ stories: [] });
}
