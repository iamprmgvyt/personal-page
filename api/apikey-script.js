(function () {
    function initApiKeysPage() {
        const container = document.getElementById('api-keys-container');
        if (!container) return;

        container.innerHTML = '';

        fetch(`apikey.json?v=${Date.now()}`)
            .then((response) => {
                if (!response.ok) {
                    throw new Error('Failed to load apikey.json');
                }
                return response.json();
            })
            .then((data) => {
                if (!data.apikeys || !Array.isArray(data.apikeys) || data.apikeys.length === 0) {
                    container.innerHTML = '<p class="status-message">No API keys found.</p>';
                    return;
                }

                container.innerHTML = '';

                data.apikeys.forEach((apiKeyData, index) => {
                    const keyCard = document.createElement('div');
                    keyCard.classList.add('bot-card');
                    keyCard.style.setProperty('--i', index);

                    const title = document.createElement('h3');
                    title.classList.add('bot-title');
                    title.textContent = apiKeyData.name;

                    const description = document.createElement('p');
                    description.classList.add('bot-description');
                    description.textContent = apiKeyData.description;

                    const keyContainer = document.createElement('div');
                    keyContainer.classList.add('key-container');

                    const keyText = document.createElement('span');
                    keyText.classList.add('key-text');
                    keyText.textContent = apiKeyData.key;
                    keyContainer.appendChild(keyText);

                    const copyButton = document.createElement('button');
                    copyButton.type = 'button';
                    copyButton.classList.add('action-btn');
                    const defaultHtml = '<i class="fa-solid fa-copy"></i> Copy';
                    copyButton.innerHTML = defaultHtml;

                    copyButton.addEventListener('click', () => {
                        window.copyWithFeedback(apiKeyData.key, copyButton, defaultHtml, 'Copied!');
                    });

                    keyContainer.appendChild(copyButton);

                    keyCard.appendChild(title);
                    keyCard.appendChild(description);
                    keyCard.appendChild(keyContainer);

                    container.appendChild(keyCard);
                });
            })
            .catch((error) => {
                console.error('Error fetching or rendering API keys:', error);
                container.innerHTML = '<p class="status-message error">Could not load API keys. Please check apikey.json.</p>';
            });
    }

    if (typeof window.__registerPageInit === 'function') {
        window.__registerPageInit('apikey', initApiKeysPage);
    } else if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initApiKeysPage);
    } else {
        initApiKeysPage();
    }
})();
