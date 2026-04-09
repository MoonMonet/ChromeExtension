const observer = new MutationObserver((mutations, obs) => {
    const rightContent = document.querySelector('ytmusic-nav-bar .right-content');
    const settingsButtonNative = document.querySelector('ytmusic-settings-button');
    
    if (rightContent && settingsButtonNative && !document.getElementById('moonmonet-settings-btn')) {
        injectSettingsButton(rightContent, settingsButtonNative);
    }
});

observer.observe(document.body, { childList: true, subtree: true });

const GITHUB_CSS_URL = "https://raw.githubusercontent.com/MoonMonet/YTMTheme/refs/heads/main/moonmonet.css";

setTimeout(() => checkForUpdates(), 3000);

function injectSettingsButton(rightContentContainer, nativeSettingsBtn) {
    const btn = document.createElement('button');
    btn.id = 'moonmonet-settings-btn';
    btn.ariaLabel = "Theme Settings";
    btn.innerHTML = `<svg height="24px" viewBox="0 -960 960 960" width="24px" fill="#ffffff"><path d="M483-80q-84 0-157.5-32t-128-86.5Q143-253 111-326.5T79-484q0-124 68.5-225T331-857q14-5 29-3.5t25 9.5q8 7 12.5 19.5T402-799q2 79 32 150.5T520-521q56 56 128 86t151 32q21 0 32 3.5t18 11.5q8 10 10.5 26t-2.5 29q-46 115-148 184T483-80Zm0-80q88 0 163-44t118-121q-86-8-163-43.5T463-465q-61-61-97-138t-43-163q-77 43-120.5 118.5T159-484q0 135 94.5 229.5T483-160Zm-20-305Zm109-203-64-64q-12-12-12-28t12-28l64-64q12-12 28-12t28 12l64 64q12 12 12 28t-12 28l-64 64q-12 12-28 12t-28-12Zm200 120-24-24q-12-12-12-28t12-28l24-24q12-12 28-12t28 12l24 24q12 12 12 28t-12 28l-24 24q-12 12-28 12t-28-12Z"/></svg>`;
    
    rightContentContainer.insertBefore(btn, nativeSettingsBtn);

    const popup = document.createElement('div');
    popup.id = 'moonmonet-settings-popup';
    popup.innerHTML = `
        <h2>Theme Settings</h2>
        
        <div class="moonmonet-setting-row" style="position: relative; z-index: 10;">
            <span>Theme</span>
            <div class="md-dropdown" id="theme-dropdown">
                <div class="md-dropdown-value" id="theme-dropdown-value">MoonMonet</div>
                <svg viewBox="0 0 24 24"><path d="M7 10l5 5 5-5z"/></svg>
                <div class="md-dropdown-menu">
                    <div class="md-dropdown-item" data-value="moonmonet">MoonMonet</div>
                    <div class="md-dropdown-item" data-value="rose_gold">Rose Gold</div>
                    <div class="md-dropdown-item" data-value="ocean_blue">Ocean Blue</div>
                </div>
            </div>
        </div>

        <div class="moonmonet-setting-row">
            <span>Player Bar Glassmorphism</span>
            <label class="moonmonet-switch">
                <input type="checkbox" id="setting-glassmorphism" checked>
                <span class="moonmonet-slider"></span>
            </label>
        </div>

        <hr style="border: 0; border-bottom: 1px solid var(--md-sys-color-surface-variant, #49454f); margin: 8px 0;" />
        
        <div id="moonmonet-update-container" style="display: flex; justify-content: space-between; align-items: center; font-size: 11px;">
            <span id="moonmonet-version-text" style="color: var(--md-sys-color-on-surface-variant, #cac4d0);">Version: checking...</span>
            <button id="moonmonet-reset-btn" style="background: transparent; color: var(--md-sys-color-primary); border: 1px solid var(--md-sys-color-primary); padding: 2px 8px; border-radius: 99px; cursor: pointer; font-family: inherit;">Reset Cache</button>
        </div>
    `;
    
    document.body.appendChild(popup);

    document.getElementById('moonmonet-reset-btn').onclick = (e) => {
        e.stopPropagation();
        if (!chrome.runtime?.id) {
            alert("Extension context lost. Please refresh the page.");
            return;
        }
        chrome.storage.local.remove(['customMonetCSS', 'dismissedUpdate', 'lastKnownVersion'], () => {
            alert("Theme cache cleared. Reloading...");
            location.reload();
        });
    };

    window.addEventListener('click', (e) => {
        if (e.target === btn || btn.contains(e.target)) {
            e.stopPropagation();
            e.preventDefault();
            
            const rect = btn.getBoundingClientRect();
            popup.style.top = (rect.bottom + 10) + 'px';
            popup.style.right = (document.body.clientWidth - rect.right - 10) + 'px';
            
            if (popup.classList.contains('show')) {
                popup.classList.remove('show');
                if (popup.hideTimeout) clearTimeout(popup.hideTimeout);
                popup.hideTimeout = setTimeout(() => popup.style.display = 'none', 200); 
            } else {
                if (popup.hideTimeout) clearTimeout(popup.hideTimeout);
                popup.style.display = 'flex';
                popup.offsetHeight; 
                popup.classList.add('show');
            }
            return;
        }

        if (popup.classList.contains('show') && !popup.contains(e.target)) {
            popup.classList.remove('show');
            if (popup.hideTimeout) clearTimeout(popup.hideTimeout);
            popup.hideTimeout = setTimeout(() => popup.style.display = 'none', 200);
        }
    }, true);

    setupThemeSettingsLogic();
}

function setupThemeSettingsLogic() {
    if (!chrome.storage) return;

    chrome.storage.local.get(['theme', 'glassmorphism'], (data) => {
        const toggleGlass = document.getElementById('setting-glassmorphism');
        const dd = document.getElementById('theme-dropdown');
        const ddVal = document.getElementById('theme-dropdown-value');
        const ddItems = dd.querySelectorAll('.md-dropdown-item');
        
        let currentTheme = data.theme || 'moonmonet';
        toggleGlass.checked = data.glassmorphism !== false; 

        ddItems.forEach(item => {
            if (item.getAttribute('data-value') === currentTheme) {
                ddVal.textContent = item.textContent;
            }
        });

        applyThemeCSS(currentTheme);
        applyDynamicLogic(toggleGlass.checked);

        dd.addEventListener('click', (e) => {
            e.stopPropagation();
            dd.classList.toggle('open');
        });
        window.addEventListener('click', () => {
            dd.classList.remove('open');
        });

        ddItems.forEach(item => {
            item.addEventListener('click', (e) => {
                ddVal.textContent = item.textContent;
                const val = item.getAttribute('data-value');
                if (!chrome.runtime?.id) return;
                chrome.storage.local.set({ theme: val }, () => {
                    if (chrome.runtime.lastError) console.error("MoonMonet | Storage error:", chrome.runtime.lastError);
                    applyThemeCSS(val);
                });
            });
        });

        toggleGlass.addEventListener('change', (e) => {
            if (!chrome.runtime?.id) return;
            chrome.storage.local.set({ glassmorphism: e.target.checked }, () => {
                if (chrome.runtime.lastError) console.error("MoonMonet | Storage error:", chrome.runtime.lastError);
                applyDynamicLogic(e.target.checked);
            });
        });
    });
}

async function fetchRemoteCSS(url) {
    return new Promise((resolve, reject) => {
        try {
            chrome.runtime.sendMessage({ action: "fetchCSS", url: url }, response => {
                const err = chrome.runtime.lastError;
                if (err) {
                    reject(err.message);
                } else if (response && response.success) {
                    resolve(response.data);
                } else {
                    reject(response ? response.error : "Failed to fetch CSS");
                }
            });
        } catch (e) {
            reject(e.message);
        }
    });
}

function compareVersions(v1, v2) {
    const pa = v1.split('.').map(Number);
    const pb = v2.split('.').map(Number);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
        let na = pa[i] || 0;
        let nb = pb[i] || 0;
        if (na > nb) return 1;
        if (nb > na) return -1;
    }
    return 0;
}

async function checkForUpdates() {
    try {
        const data = await chrome.storage.local.get(['lastKnownVersion', 'dismissedUpdate']);
        let internalVersion = data.lastKnownVersion || '0.0.0';
        let stylusVersion = '0.0.0';
        let foundStylus = false;

        for (const sheet of document.styleSheets) {
            try {
                if (sheet.ownerNode && (sheet.ownerNode.id === 'moonmonet-core-theme' || sheet.ownerNode.id === 'moonmonet-dynamic-overrides')) continue;
                for (const rule of sheet.cssRules) {
                    if (rule.selectorText && (rule.selectorText.includes(':root') || rule.selectorText.includes('html'))) {
                        const ver = rule.style.getPropertyValue('--moonmonet-version').trim().replace(/['"]/g, '');
                        if (ver) {
                            stylusVersion = ver;
                            foundStylus = true;
                            break;
                        }
                    }
                }
                if (foundStylus) break;
            } catch (e) { continue; }
        }

        let currentVersion = internalVersion;
        if (compareVersions(stylusVersion, internalVersion) > 0) {
            currentVersion = stylusVersion;
        }

        const remoteCSS = await fetchRemoteCSS(GITHUB_CSS_URL);
        const rMatch = remoteCSS.match(/@version\s+([0-9.]+)/);
        if (!rMatch) return;

        const remoteVersion = rMatch[1];
        const versionSpan = document.getElementById('moonmonet-version-text');
        if (versionSpan) versionSpan.textContent = `Version: ${currentVersion === '0.0.0' ? 'Legacy' : currentVersion}`;

        if (compareVersions(remoteVersion, currentVersion) > 0 && data.dismissedUpdate !== remoteVersion) {
            showUpdateBanner(remoteVersion, remoteCSS);
        }
    } catch (e) {
        console.error("Update check failed", e);
    }
}

function showUpdateBanner(version, css) {
    if (document.getElementById('moonmonet-update-banner')) return;
    
    const banner = document.createElement('div');
    banner.id = 'moonmonet-update-banner';
    banner.innerHTML = `
        <div style="flex-grow: 1; font-weight: 500;">MoonMonet Theme v${version} is available</div>
        <div style="display: flex; gap: 8px;">
            <button id="btn-update-apply" style="background: var(--md-sys-color-primary, #d0bcff); color: var(--md-sys-color-on-primary, #381e72); border: none; padding: 8px 20px; border-radius: 99px; cursor: pointer; font-weight: 600; font-family: inherit; font-size: 13px;">Update</button>
            <button id="btn-update-dismiss" style="background: rgba(255,255,255,0.08); color: var(--md-sys-color-on-surface, #e6e1e5); border: none; padding: 8px 16px; border-radius: 99px; cursor: pointer; font-weight: 500; font-family: inherit; font-size: 13px;">Later</button>
        </div>
    `;
    Object.assign(banner.style, {
        position: 'fixed', bottom: '32px', left: '50%', transform: 'translateX(-50%)',
        background: 'var(--md-sys-color-surface-container-highest, #36343b)', color: 'var(--md-sys-color-on-surface, #e6e1e5)',
        padding: '16px 24px', borderRadius: '24px', boxShadow: '0 12px 48px rgba(0,0,0,0.6)',
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', 
        zIndex: '100000', fontFamily: 'inherit', fontSize: '15px', border: '1px solid rgba(255,255,255,0.1)',
        minWidth: '280px', textAlign: 'center', transition: 'opacity 0.3s ease, transform 0.3s ease'
    });
    document.body.appendChild(banner);
    
    document.getElementById('btn-update-apply').onclick = async () => {
        banner.innerHTML = '<div style="font-weight: 500; padding: 8px;">Saving Update...</div>';
        chrome.storage.local.set({ customMonetCSS: css, dismissedUpdate: version, lastKnownVersion: version }, () => {
            if (chrome.runtime.lastError) {
                banner.innerHTML = 'Error saving';
            } else {
                banner.innerHTML = '<div style="color: #b4ffad; font-weight: 600;">✓ Applied!</div>';
                setTimeout(() => location.reload(), 800);
            }
        });
    };
    
    document.getElementById('btn-update-dismiss').onclick = () => {
        chrome.storage.local.set({ dismissedUpdate: version });
        banner.style.opacity = '0';
        banner.style.transform = 'translateX(-50%) translateY(20px)';
        setTimeout(() => banner.remove(), 300);
    };
}

async function applyThemeCSS(themeName) {
    let styleTag = document.getElementById('moonmonet-core-theme');
    if (!styleTag) {
        styleTag = document.createElement('style');
        styleTag.id = 'moonmonet-core-theme';
        document.head.appendChild(styleTag);
    }
    document.head.appendChild(styleTag);
    
    let cssText = '';
    const data = await chrome.storage.local.get(['customMonetCSS']);
    
    if (data.customMonetCSS) {
        cssText += data.customMonetCSS + "\n";
    } else {
        try {
            const baseCSS = await fetchRemoteCSS(GITHUB_CSS_URL);
            cssText += baseCSS + "\n";
            const vMatch = baseCSS.match(/@version\s+([0-9.]+)/);
            if (vMatch) chrome.storage.local.set({ customMonetCSS: baseCSS, lastKnownVersion: vMatch[1] });
        } catch (e) {}
    }
    
    if (themeName !== 'moonmonet') {
        try {
            let filename = themeName.replace('_', '-'); 
            const overrideUrl = chrome.runtime.getURL('themes/' + filename + '.css');
            const overrideResp = await fetch(overrideUrl);
            cssText += await overrideResp.text();
        } catch (e) {}
    }
    
    const versionMatch = cssText.match(/@version\s+([0-9.]+)/);
    if (versionMatch) cssText += `\nhtml:root { --moonmonet-version: "${versionMatch[1]}" !important; }\n`;
    
    styleTag.textContent = cssText;
}

function applyDynamicLogic(isGlassEnabled) {
    let dynamicStyles = document.getElementById('moonmonet-dynamic-overrides');
    if (!dynamicStyles) {
        dynamicStyles = document.createElement('style');
        dynamicStyles.id = 'moonmonet-dynamic-overrides';
        document.head.appendChild(dynamicStyles);
    }
    let injectedCSS = "";
    if (!isGlassEnabled) {
        injectedCSS += "html:root ytmusic-player-bar { backdrop-filter: none !important; -webkit-backdrop-filter: none !important; background: var(--md-sys-color-surface-container-high) !important; }";
    } else {
        injectedCSS += "html:root ytmusic-player-bar { background: color-mix(in srgb, var(--md-sys-color-surface-container-high) 60%, transparent) !important; backdrop-filter: blur(40px) saturate(2) !important; -webkit-backdrop-filter: blur(40px) saturate(2) !important; }";
    }
    dynamicStyles.textContent = injectedCSS;
}
