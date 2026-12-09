(function () {
    function initStoryPage() {
        const container = document.getElementById('story-container');
        if (!container) return;

        container.innerHTML = '';

        const lightbox = document.getElementById('story-lightbox');
        const lightboxImg = document.getElementById('lightbox-img');
        const lightboxGame = document.getElementById('lightbox-game');
        const lightboxTitle = document.getElementById('lightbox-title');
        const lightboxCaption = document.getElementById('lightbox-caption');
        const lightboxClose = document.getElementById('lightbox-close');

        async function fetchStories() {
            try {
                const apiRes = await fetch(`/api/story/list?v=${Date.now()}`);
                if (apiRes.ok) {
                    const data = await apiRes.json();
                    if (Array.isArray(data.stories) && data.stories.length > 0) {
                        return data.stories;
                    }
                }
            } catch {
                // Fallback to static stories.json
            }
            const storiesUrl = window.location.protocol === 'file:' ? 'stories.json' : '/story/stories.json';
            const staticRes = await fetch(`${storiesUrl}?v=${Date.now()}`);
            if (!staticRes.ok) throw new Error('Failed to load stories');
            const staticData = await staticRes.json();
            return Array.isArray(staticData.stories) ? staticData.stories : [];
        }

        fetchStories()
            .then((stories) => {
                if (stories.length === 0) {
                    container.innerHTML = '<p class="status-message" style="grid-column: 1 / -1;">No stories posted yet.</p>';
                    return;
                }

                container.innerHTML = '';

                stories.forEach((story, index) => {
                    const card = document.createElement('article');
                    card.classList.add('bot-card', 'story-card');
                    card.style.setProperty('--i', index);

                    const imgWrap = document.createElement('div');
                    imgWrap.className = 'story-img-wrap';

                    const img = document.createElement('img');
                    img.src = story.image;
                    img.alt = story.title || 'Gaming screenshot';
                    img.loading = 'lazy';
                    img.className = 'story-thumb';
                    img.onerror = () => {
                        if (!img.dataset.retried) {
                            img.dataset.retried = '1';
                            img.src = `${story.image}${story.image.includes('?') ? '&' : '?'}v=${Date.now()}`;
                        }
                    };
                    imgWrap.appendChild(img);

                    if (story.game) {
                        const gameTag = document.createElement('span');
                        gameTag.className = 'story-game-badge';
                        gameTag.innerHTML = `<i class="fa-solid fa-gamepad"></i> ${escapeHtml(story.game)}`;
                        imgWrap.appendChild(gameTag);
                    }

                    const body = document.createElement('div');
                    body.className = 'story-body';

                    const title = document.createElement('h3');
                    title.className = 'bot-title';
                    title.textContent = story.title || 'Gaming Moment';

                    const caption = document.createElement('p');
                    caption.className = 'bot-description';
                    caption.textContent = story.caption || '';

                    const time = document.createElement('div');
                    time.className = 'post-date';
                    time.innerHTML = `<i class="fa-regular fa-clock"></i> <span>${formatDate(story.createdAt)}</span>`;

                    body.appendChild(title);
                    if (story.caption) body.appendChild(caption);
                    body.appendChild(time);

                    card.appendChild(imgWrap);
                    card.appendChild(body);

                    card.addEventListener('click', () => openLightbox(story));
                    container.appendChild(card);
                });
            })
            .catch(() => {
                container.innerHTML = '<p class="status-message" style="grid-column: 1 / -1;">No stories posted yet.</p>';
            });

        function openLightbox(story) {
            if (!lightbox) return;
            lightboxImg.src = story.image;
            lightboxGame.textContent = story.game || 'Gaming';
            lightboxTitle.textContent = story.title || 'Gaming Moment';
            lightboxCaption.textContent = story.caption || '';
            lightbox.classList.add('open');
            lightbox.setAttribute('aria-hidden', 'false');
        }

        function closeLightbox() {
            if (!lightbox) return;
            lightbox.classList.remove('open');
            lightbox.setAttribute('aria-hidden', 'true');
        }

        if (lightboxClose) lightboxClose.onclick = closeLightbox;
        if (lightbox) {
            lightbox.onclick = (e) => {
                if (e.target === lightbox) closeLightbox();
            };
        }
        if (!window.__storyEscBound) {
            window.__storyEscBound = true;
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') {
                    const lb = document.getElementById('story-lightbox');
                    if (lb) {
                        lb.classList.remove('open');
                        lb.setAttribute('aria-hidden', 'true');
                    }
                }
            });
        }

        function formatDate(iso) {
            if (!iso) return '';
            try {
                return new Date(iso).toLocaleDateString('en-US', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric'
                });
            } catch {
                return '';
            }
        }

        function escapeHtml(str) {
            return String(str ?? '')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;');
        }
    }

    if (typeof window.__registerPageInit === 'function') {
        window.__registerPageInit('story', initStoryPage);
    } else if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initStoryPage);
    } else {
        initStoryPage();
    }
})();
