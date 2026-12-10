//Language copied links should translate to, empty string keeps the original
let selectedLanguage = '';
chrome.storage.sync.get({ language: '' }, result => {
    selectedLanguage = result.language;
});
chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'sync' && changes.language) {
        selectedLanguage = changes.language.newValue || '';
    }
});


const likeSelector = '[data-engagement-action="like"], [data-testid="like"], [data-testid="unlike"]';
const containerClass = 'copy-link-button-container';
const statusPath = /^\/[a-z0-9_]+\/status\/\d+(?=\/|$)/i;

function getStatusPath(link, allowSuffix = false) {
    if (link?.origin !== location.origin) return null;

    const match = link.pathname.match(statusPath);
    if (match && (allowSuffix || match[0] === link.pathname)) return match[0];
    return null;
}

function getButtonLink(actionGroup) {
    // An analytics link in the action bar belongs to this post, even if it quotes another.
    const analyticsLink = actionGroup.querySelector('a[href*="/status/"][href*="/analytics"]');
    const analyticsPath = getStatusPath(analyticsLink, true);
    if (analyticsPath) return analyticsPath;

    const article = actionGroup.closest('article');
    const post = article || actionGroup;
    let fallback = null;
    // The old timestamp uses <time>. The new one exposes a tooltip trigger.
    for (const link of post.querySelectorAll('a[href*="/status/"]')) {
        if (link.closest('article') !== article) continue;
        const path = getStatusPath(link);
        if (!path) continue;
        if (link.querySelector('time') || link.hasAttribute('data-base-ui-tooltip-trigger')) return path;
        fallback ??= path;
    }
    return fallback;
}

function addButtons() {
    for (const likeButton of document.querySelectorAll(likeSelector)) {
        const actionGroup = likeButton.closest('[role="group"]');
        if (!actionGroup || actionGroup.querySelector(`:scope > .${containerClass}`)) continue;

        // Use the direct child of the action bar, regardless of how the control is wrapped.
        let anchor = likeButton;
        while (anchor.parentElement !== actionGroup) anchor = anchor.parentElement;
        createButton(actionGroup, anchor);
    }
}

function createButton(actionGroup, anchor) {
    //Create the button element
    const button = document.createElement('button');
    button.type = 'button';
    button.classList.add('copy-link-button');
    button.innerText = 'FixUpX';
    button.style.color = 'rgb(113, 118, 123)';
    button.style.backgroundColor = '#0000';
    button.style.border = '2px solid rgb(113, 118, 123)';
    button.style.borderRadius = '12px';
    button.style.fontFamily = 'TwitterChirp';
    button.style.width = '65px';
    button.style.textAlign = 'center';
    button.style.verticalAlign = 'middle';
    button.style.cursor = 'pointer';
    button.style.height = '24px';
    button.style.fontWeight = '500';
    button.style.fontSize = '14px';

    function buttonDefaultState() {
        button.innerText = 'FixUpX';
        button.style.color = 'rgb(113, 118, 123)';
        button.style.borderColor = 'rgb(113, 118, 123)';
    }

    function buttonSuccess(message) {
        button.innerText = 'Copied';
        button.style.color = '#0f0f';
        button.style.borderColor = '#0f0f';
        if (message) console.debug(message);
        setTimeout(() => {
            buttonDefaultState();
        }, 2000);
    }

    function buttonFailure(message) {
        button.innerText = 'Failed';
        button.style.color = '#f00f';
        button.style.borderColor = '#f00f';
        if (message) console.error(message);
        setTimeout(() => {
            buttonDefaultState();
        }, 2000);
    }

    //Add an event listener for button click
    button.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        const postUrl = getButtonLink(actionGroup);
        if (postUrl) {
            //Append the selected language so the embed translates the post
            let finalUrl = 'https://fixupx.com' + postUrl;
            if (selectedLanguage) {
                finalUrl = finalUrl + '/' + selectedLanguage;
            }
            navigator.clipboard.writeText(finalUrl)
                .then(() => {
                    buttonSuccess()
                })
                .catch(err => {
                    buttonFailure(err)
                });
        } else {
            buttonFailure();
        }
    });

    //Create the buttonContainer element
    const buttonContainer = document.createElement('div');
    buttonContainer.classList.add(containerClass);
    buttonContainer.style.margin = 'auto';
    buttonContainer.appendChild(button);
    buttonContainer.style.display = 'flex';
    buttonContainer.style.flex = '1.25';
    buttonContainer.style.justifyContent = 'flex-start';
    buttonContainer.style.minWidth = '70px';

    anchor.after(buttonContainer);
}

let scanScheduled = false;
const observer = new MutationObserver(() => {
    if (scanScheduled) return;
    scanScheduled = true;
    requestAnimationFrame(() => {
        scanScheduled = false;
        addButtons();
    });
});
observer.observe(document.body, {
    childList: true,
    subtree: true,
    attributeFilter: ['data-engagement-action', 'data-testid']
});
addButtons();
