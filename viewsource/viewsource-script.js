(function () {
    function initViewSourcePage() {
        const fileButtonsContainer = document.querySelector('.file-buttons-container');
        const codeViewerContainer = document.querySelector('.code-viewer-container');
        if (!fileButtonsContainer || !codeViewerContainer) return;

        fileButtonsContainer.innerHTML = '';
        codeViewerContainer.innerHTML = '';

        async function loadFiles() {
            try {
                const response = await fetch(`viewsource.json?v=${Date.now()}`);
                if (!response.ok) {
                    throw new Error('Failed to load viewsource.json');
                }
                const data = await response.json();

                if (!data.files || !Array.isArray(data.files) || data.files.length === 0) {
                    fileButtonsContainer.innerHTML = '<p class="status-message">No source files found.</p>';
                    return;
                }

                fileButtonsContainer.innerHTML = '';

                data.files.forEach((file, index) => {
                    const button = document.createElement('button');
                    button.type = 'button';
                    button.classList.add('file-button', 'stagger-item');
                    button.style.setProperty('--i', index);
                    button.textContent = file.name;

                    button.addEventListener('click', () => {
                        renderCodeBlock(file);
                        document.querySelectorAll('.file-button').forEach((btn) => btn.classList.remove('active'));
                        button.classList.add('active');
                    });

                    fileButtonsContainer.appendChild(button);
                });

                const firstBtn = fileButtonsContainer.querySelector('.file-button');
                if (firstBtn) {
                    firstBtn.click();
                }
            } catch (error) {
                console.error('Error loading files:', error);
                fileButtonsContainer.innerHTML = '<p class="status-message error">Could not load source files. Please check viewsource.json.</p>';
            }
        }

        function renderCodeBlock(file) {
            codeViewerContainer.innerHTML = '';

            const codeBlock = document.createElement('div');
            codeBlock.classList.add('code-block');

            const header = document.createElement('div');
            header.classList.add('code-block-header');

            const fileNameSpan = document.createElement('span');
            fileNameSpan.innerHTML = `<i class="fa-regular fa-file-code"></i> ${file.name}`;

            const copyBtn = document.createElement('button');
            copyBtn.type = 'button';
            copyBtn.classList.add('action-btn', 'secondary');
            copyBtn.style.padding = '5px 10px';
            copyBtn.style.fontSize = '0.75rem';
            const defaultHtml = '<i class="fa-solid fa-copy"></i> Copy';
            copyBtn.innerHTML = defaultHtml;
            copyBtn.addEventListener('click', () => {
                window.copyWithFeedback(file.content, copyBtn, defaultHtml, 'Copied!');
            });

            header.appendChild(fileNameSpan);
            header.appendChild(copyBtn);

            const preElement = document.createElement('pre');
            const codeElement = document.createElement('code');
            codeElement.textContent = file.content;

            preElement.appendChild(codeElement);
            codeBlock.appendChild(header);
            codeBlock.appendChild(preElement);
            codeViewerContainer.appendChild(codeBlock);
        }

        loadFiles();
    }

    if (typeof window.__registerPageInit === 'function') {
        window.__registerPageInit('viewsource', initViewSourcePage);
    } else if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initViewSourcePage);
    } else {
        initViewSourcePage();
    }
})();
