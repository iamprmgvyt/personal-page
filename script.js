(function () {
    function initHubPage() {
        const linksContainer = document.querySelector('.links-container');
        if (!linksContainer) return;

        linksContainer.innerHTML = '';
        linksContainer.classList.remove('expanded');

        fetch(`buttons.json?v=${Date.now()}`)
            .then((response) => {
                if (!response.ok) {
                    throw new Error('Failed to load buttons.json');
                }
                return response.json();
            })
            .then((data) => {
                const visibleButtonsLimit = 4;
                const buttons = Array.isArray(data.buttons) ? data.buttons : [];

                if (buttons.length === 0) {
                    linksContainer.innerHTML = '<p class="status-message">No links found.</p>';
                    return;
                }

                linksContainer.innerHTML = '';

                if (buttons.length > visibleButtonsLimit) {
                    const hiddenButtonsArray = [];

                    buttons.slice(0, visibleButtonsLimit).forEach((buttonData, index) => {
                        linksContainer.appendChild(createButton(buttonData, index));
                    });

                    buttons.slice(visibleButtonsLimit).forEach((buttonData, index) => {
                        const button = createButton(buttonData, index);
                        button.classList.add('hidden-button');
                        hiddenButtonsArray.push(button);
                    });

                    const showMoreButton = document.createElement('a');
                    showMoreButton.href = '#';
                    showMoreButton.classList.add('link-button', 'show-more-btn', 'stagger-item');
                    showMoreButton.style.setProperty('--i', visibleButtonsLimit);
                    showMoreButton.innerHTML = 'Show More <i class="fa-solid fa-chevron-down"></i>';
                    linksContainer.appendChild(showMoreButton);

                    showMoreButton.addEventListener('click', function (event) {
                        event.preventDefault();

                        if (linksContainer.classList.contains('expanded')) {
                            linksContainer.classList.remove('expanded');
                            showMoreButton.innerHTML = 'Show More <i class="fa-solid fa-chevron-down"></i>';
                            linksContainer.querySelectorAll('.hidden-button').forEach((btn) => {
                                linksContainer.removeChild(btn);
                            });
                        } else {
                            linksContainer.classList.add('expanded');
                            showMoreButton.innerHTML = 'Show Less <i class="fa-solid fa-chevron-up"></i>';

                            hiddenButtonsArray.forEach((btn, idx) => {
                                btn.style.setProperty('--i', idx);
                                linksContainer.insertBefore(btn, showMoreButton);
                            });

                            setTimeout(() => {
                                showMoreButton.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                            }, 100);
                        }
                    });
                } else {
                    buttons.forEach((buttonData, index) => {
                        linksContainer.appendChild(createButton(buttonData, index));
                    });
                }
            })
            .catch((error) => {
                console.error('Error fetching or processing data:', error);
                linksContainer.innerHTML = '<p class="status-message error">Could not load buttons. Please check buttons.json.</p>';
            });
    }

    function createButton(buttonData, index) {
        const button = document.createElement('a');
        button.href = buttonData.url;
        button.classList.add('link-button', 'hub-link', 'stagger-item');
        button.style.setProperty('--i', index);

        if (/^https?:\/\//i.test(buttonData.url)) {
            button.target = '_blank';
            button.rel = 'noopener noreferrer';
        }

        button.innerHTML = `
            <span class="hub-link-left">
                <span class="hub-link-icon"><i class="${buttonData.icon}"></i></span>
                <span>${buttonData.name}</span>
            </span>
            <i class="fa-solid fa-chevron-right hub-link-arrow"></i>
        `;
        return button;
    }

    if (typeof window.__registerPageInit === 'function') {
        window.__registerPageInit('hub', initHubPage);
    } else if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initHubPage);
    } else {
        initHubPage();
    }
})();
