(function () {
    function initDiscordBotsPage() {
        const container = document.getElementById('bots-container');
        if (!container) return;

        container.innerHTML = '';

        fetch(`mydiscordbot.json?v=${Date.now()}`)
            .then((response) => {
                if (!response.ok) {
                    throw new Error('Failed to load mydiscordbot.json');
                }
                return response.json();
            })
            .then((data) => {
                if (!data.bots || !Array.isArray(data.bots) || data.bots.length === 0) {
                    container.innerHTML = '<p class="status-message">No Discord bots found.</p>';
                    return;
                }

                container.innerHTML = '';

                data.bots.forEach((botData, index) => {
                    const botCard = document.createElement('div');
                    botCard.classList.add('bot-card');
                    botCard.style.setProperty('--i', index);

                    const topRow = document.createElement('div');
                    topRow.classList.add('bot-card-top');

                    const avatar = document.createElement('img');
                    avatar.classList.add('bot-avatar');
                    avatar.src = botData.image.endsWith('.png') ? botData.image : `${botData.image}.png`;
                    avatar.alt = `${botData.name} avatar`;

                    const headerInfo = document.createElement('div');
                    headerInfo.classList.add('bot-header-info');

                    const titleRow = document.createElement('div');
                    titleRow.classList.add('bot-title-row');

                    const title = document.createElement('h3');
                    title.classList.add('bot-title');
                    title.textContent = botData.name;
                    titleRow.appendChild(title);

                    const metaRow = document.createElement('div');
                    metaRow.classList.add('bot-meta-row');

                    if (botData.prefix) {
                        const prefixBadge = document.createElement('span');
                        prefixBadge.classList.add('badge-prefix');
                        prefixBadge.innerHTML = `<i class="fa-solid fa-terminal"></i> ${botData.prefix}`;
                        metaRow.appendChild(prefixBadge);
                    }

                    const statusText = botData.status || 'Online';
                    const isOffline = statusText.toLowerCase() === 'offline';
                    const statusBadge = document.createElement('span');
                    statusBadge.classList.add('status-badge');
                    if (isOffline) statusBadge.classList.add('offline');
                    statusBadge.innerHTML = `<span class="status-dot"></span> ${statusText}`;
                    metaRow.appendChild(statusBadge);

                    headerInfo.appendChild(titleRow);
                    headerInfo.appendChild(metaRow);

                    topRow.appendChild(avatar);
                    topRow.appendChild(headerInfo);

                    const description = document.createElement('p');
                    description.classList.add('bot-description');
                    description.textContent = botData.description;

                    const linksContainer = document.createElement('div');
                    linksContainer.classList.add('bot-links-container');

                    if (botData.link) {
                        const inviteLink = document.createElement('a');
                        inviteLink.classList.add('action-btn');
                        inviteLink.href = botData.link;
                        inviteLink.target = '_blank';
                        inviteLink.rel = 'noopener noreferrer';
                        inviteLink.innerHTML = '<i class="fa-brands fa-discord"></i> Invite';
                        linksContainer.appendChild(inviteLink);

                        const copyBtn = document.createElement('button');
                        copyBtn.type = 'button';
                        copyBtn.classList.add('action-btn', 'secondary');
                        const defaultHtml = '<i class="fa-solid fa-copy"></i> Copy Link';
                        copyBtn.innerHTML = defaultHtml;
                        copyBtn.addEventListener('click', () => {
                            window.copyWithFeedback(botData.link, copyBtn, defaultHtml, 'Copied!');
                        });
                        linksContainer.appendChild(copyBtn);
                    }

                    if (botData.website) {
                        const websiteUrl = /^https?:\/\//i.test(botData.website)
                            ? botData.website
                            : `https://${botData.website}`;
                        const websiteLink = document.createElement('a');
                        websiteLink.classList.add('action-btn', 'secondary');
                        websiteLink.href = websiteUrl;
                        websiteLink.target = '_blank';
                        websiteLink.rel = 'noopener noreferrer';
                        websiteLink.innerHTML = '<i class="fa-solid fa-globe"></i> Website';
                        linksContainer.appendChild(websiteLink);
                    }

                    botCard.appendChild(topRow);
                    botCard.appendChild(description);
                    botCard.appendChild(linksContainer);

                    container.appendChild(botCard);
                });
            })
            .catch((error) => {
                console.error('Error fetching or rendering Discord bots:', error);
                container.innerHTML = '<p class="status-message error">Could not load Discord bots. Please check mydiscordbot.json.</p>';
            });
    }

    if (typeof window.__registerPageInit === 'function') {
        window.__registerPageInit('discordbot', initDiscordBotsPage);
    } else if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initDiscordBotsPage);
    } else {
        initDiscordBotsPage();
    }
})();
