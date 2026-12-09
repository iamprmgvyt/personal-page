(function () {
    function initBlogPage() {
        const container = document.getElementById('blog-posts-container');
        if (!container) return;

        container.innerHTML = '';

        fetch(`blog.json?v=${Date.now()}`)
            .then((response) => {
                if (!response.ok) {
                    throw new Error('Failed to load blog.json');
                }
                return response.json();
            })
            .then((data) => {
                if (!data.posts || !Array.isArray(data.posts) || data.posts.length === 0) {
                    container.innerHTML = '<p class="status-message">No blog posts found.</p>';
                    return;
                }

                container.innerHTML = '';

                data.posts.forEach((post, index) => {
                    const postCard = document.createElement('article');
                    postCard.classList.add('bot-card');
                    postCard.style.setProperty('--i', index);

                    const title = document.createElement('h3');
                    title.classList.add('bot-title');
                    title.textContent = post.title;

                    const date = document.createElement('div');
                    date.classList.add('post-date');
                    date.innerHTML = `<i class="fa-regular fa-calendar"></i> <span>${post.date}</span>`;

                    const contentDiv = document.createElement('div');
                    contentDiv.classList.add('post-content');

                    if (Array.isArray(post.content)) {
                        post.content.forEach((paragraphText) => {
                            const p = document.createElement('p');
                            p.textContent = paragraphText;
                            contentDiv.appendChild(p);
                        });
                    }

                    postCard.appendChild(title);
                    postCard.appendChild(date);
                    postCard.appendChild(contentDiv);

                    container.appendChild(postCard);
                });
            })
            .catch((error) => {
                console.error('Error fetching or rendering blog posts:', error);
                container.innerHTML = '<p class="status-message error">Could not load blog posts. Please check blog.json.</p>';
            });
    }

    if (typeof window.__registerPageInit === 'function') {
        window.__registerPageInit('blog', initBlogPage);
    } else if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initBlogPage);
    } else {
        initBlogPage();
    }
})();
