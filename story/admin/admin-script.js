document.addEventListener('DOMContentLoaded', function () {
    const form = document.getElementById('upload-form');
    const fileInput = document.getElementById('story-image');
    const previewImg = document.getElementById('image-preview');
    const dropLabel = document.getElementById('dropzone-label');
    const titleInput = document.getElementById('story-title');
    const gameInput = document.getElementById('story-game');
    const captionInput = document.getElementById('story-caption');
    const errorBox = document.getElementById('upload-error');
    const submitBtn = document.getElementById('upload-submit');
    const listEl = document.getElementById('admin-story-list');
    const logoutBtn = document.getElementById('logout-btn');

    fileInput.addEventListener('change', () => {
        const file = fileInput.files && fileInput.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (e) => {
            previewImg.src = e.target.result;
            previewImg.hidden = false;
            dropLabel.textContent = file.name;
        };
        reader.readAsDataURL(file);
    });

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        errorBox.hidden = true;

        const file = fileInput.files && fileInput.files[0];
        if (!file) {
            errorBox.textContent = 'Please select an image to upload.';
            errorBox.hidden = false;
            return;
        }

        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Uploading...';

        try {
            const fd = new FormData();
            fd.append('image', file);
            fd.append('title', titleInput.value.trim());
            fd.append('game', gameInput.value.trim());
            fd.append('caption', captionInput.value.trim());

            const res = await fetch('/api/story/upload', {
                method: 'POST',
                body: fd
            });

            const data = await res.json();
            if (!res.ok || !data.ok) {
                throw new Error(data.error || 'Upload failed.');
            }

            window.showToast('Story published!');
            form.reset();
            previewImg.hidden = true;
            dropLabel.textContent = 'Click or drag & drop a gaming screenshot here';
            loadStories();
        } catch (err) {
            errorBox.textContent = err.message;
            errorBox.hidden = false;
        } finally {
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<i class="fa-solid fa-upload"></i> Publish Story';
        }
    });

    if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
            await fetch('/api/story/logout', { method: 'POST' });
            window.location.href = '/story/login/';
        });
    }

    async function loadStories() {
        listEl.innerHTML = '<p class="status-message">Loading stories...</p>';
        try {
            const res = await fetch(`/api/story/list?v=${Date.now()}`);
            const data = await res.json();
            const stories = Array.isArray(data.stories) ? data.stories : [];

            if (stories.length === 0) {
                listEl.innerHTML = '<p class="status-message">No stories posted yet.</p>';
                return;
            }

            listEl.innerHTML = '';
            stories.forEach((story, index) => {
                const item = document.createElement('div');
                item.classList.add('bot-card', 'admin-story-item');
                item.style.setProperty('--i', index);

                item.innerHTML = `
                    <img src="${story.image}" alt="${escapeHtml(story.title)}" class="bot-avatar">
                    <div class="bot-header-info">
                        <h4 class="bot-title">${escapeHtml(story.title)}</h4>
                        <p class="bot-description" style="margin: 2px 0 0;">${escapeHtml(story.game || 'Gaming')}</p>
                    </div>
                `;

                const delBtn = document.createElement('button');
                delBtn.type = 'button';
                delBtn.className = 'action-btn secondary';
                delBtn.style.padding = '8px 12px';
                delBtn.style.fontSize = '0.8rem';
                delBtn.innerHTML = '<i class="fa-solid fa-trash"></i>';
                delBtn.addEventListener('click', async () => {
                    delBtn.disabled = true;
                    const r = await fetch('/api/story/delete', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ id: story.id })
                    });
                    if (r.ok) {
                        window.showToast('Story deleted!');
                        loadStories();
                    } else {
                        delBtn.disabled = false;
                        window.showToast('Failed to delete story.');
                    }
                });

                item.appendChild(delBtn);
                listEl.appendChild(item);
            });
        } catch {
            listEl.innerHTML = '<p class="status-message error">Could not load stories.</p>';
        }
    }

    function escapeHtml(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    loadStories();
});
