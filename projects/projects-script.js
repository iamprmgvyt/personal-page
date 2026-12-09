(function () {
    function initProjectsPage() {
        const container = document.getElementById('projects-container');
        if (!container) return;

        container.innerHTML = '';

        fetch(`projects.json?v=${Date.now()}`)
            .then((response) => {
                if (!response.ok) {
                    throw new Error('Failed to load projects.json');
                }
                return response.json();
            })
            .then((data) => {
                if (!data.projects || !Array.isArray(data.projects) || data.projects.length === 0) {
                    container.innerHTML = '<p class="status-message">No projects found.</p>';
                    return;
                }

                container.innerHTML = '';

                data.projects.forEach((project, index) => {
                    const projectCard = document.createElement('div');
                    projectCard.classList.add('bot-card');
                    projectCard.style.setProperty('--i', index);

                    if (project.image) {
                        const projectImage = document.createElement('img');
                        projectImage.src = project.image;
                        projectImage.alt = project.name;
                        projectImage.classList.add('project-image');
                        projectCard.appendChild(projectImage);
                    }

                    const title = document.createElement('h3');
                    title.classList.add('bot-title');
                    title.textContent = project.name;
                    projectCard.appendChild(title);

                    const description = document.createElement('p');
                    description.classList.add('bot-description');
                    description.textContent = project.description;
                    projectCard.appendChild(description);

                    if (Array.isArray(project.tech) && project.tech.length > 0) {
                        const techTags = document.createElement('div');
                        techTags.classList.add('tech-tags');
                        project.tech.forEach((tech) => {
                            const tag = document.createElement('span');
                            tag.classList.add('tech-tag');
                            tag.textContent = tech;
                            techTags.appendChild(tag);
                        });
                        projectCard.appendChild(techTags);
                    }

                    if (project.url) {
                        const linksContainer = document.createElement('div');
                        linksContainer.classList.add('bot-links-container');

                        const link = document.createElement('a');
                        link.href = project.url;
                        link.target = '_blank';
                        link.rel = 'noopener noreferrer';
                        link.classList.add('action-btn');
                        link.innerHTML = '<i class="fa-solid fa-code"></i> View Code';
                        linksContainer.appendChild(link);

                        const copyBtn = document.createElement('button');
                        copyBtn.type = 'button';
                        copyBtn.classList.add('action-btn', 'secondary');
                        const defaultHtml = '<i class="fa-solid fa-copy"></i> Copy Link';
                        copyBtn.innerHTML = defaultHtml;
                        copyBtn.addEventListener('click', () => {
                            window.copyWithFeedback(project.url, copyBtn, defaultHtml, 'Copied!');
                        });
                        linksContainer.appendChild(copyBtn);

                        projectCard.appendChild(linksContainer);
                    }

                    container.appendChild(projectCard);
                });
            })
            .catch((error) => {
                console.error('Error fetching or rendering projects:', error);
                container.innerHTML = '<p class="status-message error">Could not load projects. Please check projects.json.</p>';
            });
    }

    if (typeof window.__registerPageInit === 'function') {
        window.__registerPageInit('projects', initProjectsPage);
    } else if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initProjectsPage);
    } else {
        initProjectsPage();
    }
})();
