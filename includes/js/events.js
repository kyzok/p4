// DOM event listeners and popup toggle functions.
// kyzok patch: every listener and popup toggle is guarded so the same runtime
// runs behind the hidden merged wrapper on kyzok/index.html.

// Scroll snap (PS4 only)
if (ui.mainContainer) {
    ui.mainContainer.addEventListener('scroll', function () {
        if (!isPS4Console() || !ui.initialScreen) return;

        if (ui.mainContainer.scrollTop > lastScrollY) {
            if (lastSection !== 'exploit') {
                var exploitContainer = document.getElementById('exploitContainer');
                if (exploitContainer && exploitContainer.scrollIntoView) {
                    exploitContainer.scrollIntoView({ block: 'end' });
                }
                lastSection = 'exploit';
            }
        } else if (ui.mainContainer.scrollTop < lastScrollY) {
            if (lastSection !== 'initial') {
                if (ui.initialScreen.scrollIntoView) {
                    ui.initialScreen.scrollIntoView({ block: 'end' });
                }
                lastSection = 'initial';
            }
        }
        lastScrollY = ui.mainContainer.scrollTop;
    });
}

// Jailbreak launch (hidden runtime button; the visible kyzok button calls
// jailbreak() directly through assets/js/mod.js).
if (ui.exploitRunBtn) {
    ui.exploitRunBtn.addEventListener('click', function () {
        if (user.blockJailbreak) return;
        user.blockJailbreak = true;
        chooseHEN();
        jailbreak();
    });
}

if (ui.psLogoContainer) {
    ui.psLogoContainer.addEventListener('click', function () {
        if (user.blockJailbreak) return;
        user.blockJailbreak = true;
        chooseHEN();
        jailbreak();
    });
}

// Tab switching
var TAB_SECTIONS = {
    'tools': ui.toolsSection,
    'homebrew': ui.homebrewSection,
    'linux': ui.linuxSection,
    'advanced': ui.advancedPayloadsSection,
    'custom': ui.customPayloadsSection,
};
var TAB_BUTTONS = {
    'tools': ui.toolsTab,
    'homebrew': ui.homebrewTab,
    'linux': ui.linuxTab,
    'advanced': ui.advancedPayloadsTab,
    'custom': ui.customPayloadsTab,
};

function switchTab(tabName) {
    // Hide all sections and deselect all tab buttons
    for (var key in TAB_SECTIONS) {
        if (TAB_SECTIONS.hasOwnProperty(key)) {
            var section = TAB_SECTIONS[key];
            var button = TAB_BUTTONS[key];
            if (section) toggleVisibility(section.id, 0);
            if (button) button.setAttribute('aria-selected', 'false');
        }
    }

    // Show the target section and mark its button selected
    var targetSection = TAB_SECTIONS[tabName];
    var targetButton = TAB_BUTTONS[tabName];
    if (targetSection) toggleVisibility(targetSection.id, 1);
    if (targetButton) targetButton.setAttribute('aria-selected', 'true');

    // Render payload cards for the active tab (skip 'custom' — it has static HTML)
    if (tabName !== 'custom') {
        var filtered = [];
        if (typeof payloadsList !== 'undefined') {
            for (var i = 0; i < payloadsList.length; i++) {
                if (payloadsList[i].category === tabName) {
                    filtered.push(payloadsList[i]);
                }
            }
        }
        renderPayloads(filtered);
    }

    if (ui.payloadsList) ui.payloadsList.scrollTop = 0;
    saveLastTab(tabName);
}

if (ui.toolsTab) {
    ui.toolsTab.addEventListener('click', function () {
        if (!ui.toolsSection || !ui.toolsSection.classList.contains('hidden')) return;
        switchTab('tools');
    });
}

if (ui.homebrewTab) {
    ui.homebrewTab.addEventListener('click', function () {
        if (!ui.homebrewSection || !ui.homebrewSection.classList.contains('hidden')) return;
        switchTab('homebrew');
    });
}

if (ui.linuxTab) {
    ui.linuxTab.addEventListener('click', function () {
        if (!ui.linuxSection || !ui.linuxSection.classList.contains('hidden')) return;
        switchTab('linux');
    });
}

if (ui.advancedPayloadsTab) {
    ui.advancedPayloadsTab.addEventListener('click', function () {
        if (!ui.advancedPayloadsSection || !ui.advancedPayloadsSection.classList.contains('hidden')) return;
        switchTab('advanced');
    });
}

if (ui.customPayloadsTab) {
    ui.customPayloadsTab.addEventListener('click', function () {
        if (!ui.customPayloadsSection || !ui.customPayloadsSection.classList.contains('hidden')) return;
        switchTab('custom');
    });
}

// PS4 firmware manual selector (local-server / phone mode)
if (ui.ps4FwSelect) {
    ui.ps4FwSelect.addEventListener('change', function () {
        user.ps4Fw = ui.ps4FwSelect.value;
        storage.set('ps4Fw', ui.ps4FwSelect.value);
        ui.ps4FwSelect.style.border = '1px solid white';
        if (typeof CheckFW === 'function') CheckFW();
    });
}

// Auto-jailbreak/Auto-jailbreak retry stop button
if (ui.stopAutoJbBtn) {
    ui.stopAutoJbBtn.addEventListener('click', function () {
        clearInterval(autoJbInterval);

        storage.session.set('autoJbRetry', false);
        storage.session.set('autoJb', false);

        toggleVisibility(ui.stopAutoJbBtn.id);
        var currentTheme = storage.getString('theme', 'index');
        if (ui.clickToStartText) {
            if (currentTheme === 'compact') {
                ui.clickToStartText.textContent = getChainLabel(user.exploitChain);
            } else {
                ui.clickToStartText.textContent = (window.lang && window.lang.clickToStart) || 'Click to Start';
            }
        }
    });
}

if (ui.debugConsoleElement) {
    ui.debugConsoleElement.addEventListener('click', function () {
        if (ui.consoleElement) {
            ui.consoleElement.innerHTML = '<center>' +
                ((window.lang && window.lang.waitingUserInput) || 'Waiting for user action...') +
                '</center>';
        }
    });
}

// Update-cache button. kyzok patch: cache.html was removed; reloading the
// merged page re-checks kyzok.manifest / the service worker instead.
if (ui.updateCacheBtn) {
    ui.updateCacheBtn.addEventListener('click', function () {
        window.location.reload();
    });
}

// Popup toggles
function aboutPopup() {
    if (ui.aboutPopupOverlay) toggleVisibility(ui.aboutPopupOverlay.id);
}

function settingsPopup() {
    if (ui.settingsPopupOverlay) toggleVisibility(ui.settingsPopupOverlay.id);
}

function themePopup() {
    if (ui.themePopupOverlay) toggleVisibility(ui.themePopupOverlay.id);
}

function chooseFanThreshold() {
    if (ui.chooseFanThresholdOverlay) toggleVisibility(ui.chooseFanThresholdOverlay.id);
}

// Settings handlers
function setAdvancedPayloads(inputState) {
    user.advancedPayloads = inputState;
    storage.set('advancedPayloads', inputState);
    if (!ui.advancedPayloadsContainer) return;
    if (inputState) {
        toggleVisibility(ui.advancedPayloadsContainer.id, 1);
        var advancedList = [];
        if (typeof payloadsList !== 'undefined') {
            for (var i = 0; i < payloadsList.length; i++) {
                if (payloadsList[i].category === 'advanced') {
                    advancedList.push(payloadsList[i]);
                }
            }
        }
        renderPayloads(advancedList);
    } else {
        toggleVisibility(ui.advancedPayloadsContainer.id, 0);
        if (ui.toolsTab) ui.toolsTab.click();
    }
}

// select exploit option when loading the page
function loadExploitChain() {
    var radioElement = document.querySelector('input[name="exploitChain"][value="' + user.exploitChain + '"]');
    if (radioElement) {
        radioElement.checked = true;
    }
}

// Saves exploit chain choice to storage and updates user state
function exploitChain(value) {
    storage.set('exploitChain', value);
    user.exploitChain = parseFloat(value);
    if (ui.exploitChainLabel) {
        if (storage.getString('theme') == 'compact') {
            if (ui.clickToStartText) ui.clickToStartText.textContent = getChainLabel(user.exploitChain);
        } else {
            ui.exploitChainLabel.textContent = getChainLabel(value);
        }
    }
}

function updateBareboneJB() {
    if (ui.bareboneJBInput) {
        ui.bareboneJBInput.checked = user.bareboneJB;
    }
}

function setBareboneJB(checked) {
    storage.set('bareboneJB', checked);
    user.bareboneJB = checked;
}

function clearStats() {
    if (!confirm(window.lang.clearStatsConfirm)) return;
    storage.remove('jbTotal');
    storage.remove('jbSuccess');
    updateJbStats(0, 0);
}

// To be only used when this project is served on a PS4-Websrv payload on a PS4.
// Send shutdown request to the server
function shutdownServer() {
    if (!confirm(window.lang.shutdownServerConfirm)) return;

    fetch('/shutdown')
        .then(function () {
            alert('Server is shutting down. The page will now reload.');
            window.location.reload();
        })
        .catch(function () {
            alert('Server stopped? (connection lost).');
            window.location.reload();
        });
}

var autoJbTempStopBtn = document.getElementById('autoJbTempStop');
if (autoJbTempStopBtn) {
    autoJbTempStopBtn.addEventListener('click', function () {
        storage.session.set('autoJbRetry', false);
        autoJbTempStopBtn.classList.toggle('bg-yellow-600');
        autoJbTempStopBtn.style.backgroundColor = '#22C55E';
        setTimeout(function () {
            toggleVisibility('autoJbTempStop');
        }, 1000);
    });
}
