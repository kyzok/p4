// Handles automatic jailbreak retry logic and countdown timers.

function setAutoJbRetry(checked) {
    storage.set('autoJbRetry', checked);
    storage.session.set('autoJbRetry', checked);

    if (!checked) return;
    if (confirm(window.lang.autoJbRetryConfirm)) jailbreak();
}

function setAutoJb(checked) {
    storage.set('autoJb', checked);
    storage.session.set('autoJb', checked);
}

// When jailbreak succeeds, this will be stopped
function autoJailbreak() {
    // kyzok patch: resume only when the chain itself scheduled a reload
    // (Slopkit retryBenign() writes sessionStorage.kyzokResume right before
    // location.reload()). Stale autoJbRetry/jailbreakNow flags must never
    // auto-start an exploit on a fresh page or race a click.
    var kyzokResumeGate = !!(window.KYZOK_MOD && typeof window.KYZOK_MOD.claimResume === 'function');

    // used for 6.7x jailbreak when userland is loaded
    var jbNow = storage.session.getBoolean('jailbreakNow', false);
    if (jbNow) {
        storage.session.remove('jailbreakNow');
        if (kyzokResumeGate && window.KYZOK_MOD.claimResume() !== true) return;
        jailbreak();
        return;
    }

    // kyzok patch (KYZOK-PATCHES.md): clear any stale one-shot flags written
    // by older kyzok builds. Persistent autoJb must never start a run by
    // itself; only an explicitly chain-scheduled resume may start a run.
    if (storage.getString('kyzokOneShot', '') === '1') {
        storage.set('autoJb', false);
        storage.remove('kyzokOneShot');
    }

    // auto jailbreak timer UI update (node may be absent in the merged page)
    var timerTextEl = document.getElementById('autoJbTimerText');
    if (timerTextEl) timerTextEl.innerText = getAutoJbTimer();

    // Auto jailbreak retry logic
    var autoJbRetryChecked = storage.getBoolean('autoJbRetry', true);
    if (ui.autoJbRetry) ui.autoJbRetry.checked = autoJbRetryChecked;

    // Auto jailbreak logic (checkbox state only)
    var autoJbChecked = storage.getBoolean('autoJb', false);
    if (ui.autoJb) ui.autoJb.checked = autoJbChecked;

    // check if supported ps4
    var isSupported = isFirmwareSupported(window.ps4Fw);
    if (!isSupported || !window.ps4Fw) return;

    // kyzok patch: require the explicit chain-scheduled resume marker.
    if (kyzokResumeGate) {
        if (window.KYZOK_MOD.claimResume() !== true) return;
        autoJailbreakTimer();
        return;
    }

    // kyzok patch: resume only when this tab session already started a run.
    if (storage.session.getBoolean('autoJbRetry', false) === true) {
        autoJailbreakTimer();
    }
}

// Storage retry value true but no sessionStorage value? use timer.
function autoJailbreakTimer(permanentJb) {
    var timer = getAutoJbTimer();

    // kyzok patch: same stale-flag cleanup as autoJailbreak(), in case the
    // timer is entered from somewhere else.
    if (storage.getString('kyzokOneShot', '') === '1') {
        storage.set('autoJb', false);
        storage.remove('kyzokOneShot');
    }

    // skip timer if timer is set to 0 and this session started a run
    if (timer <= 0 && storage.session.getBoolean('autoJbRetry', false)){
        // kyzok patch: never start a run unless claimResume() validated the
        // chain-scheduled marker on this load and no chain is running yet.
        if (window.KYZOK_MOD && typeof window.KYZOK_MOD.claimResume === 'function') {
            if (window.__kyzokJbActive === true) return;
            if (window.__kyzokResumed !== true && window.KYZOK_MOD.claimResume() !== true) return;
        }
        toggleVisibility('autoJbTempStop');
        jailbreak();
        return;
    }

    if (ui.stopAutoJbBtn) toggleVisibility(ui.stopAutoJbBtn.id);
    // check if language values are available, if not, use default values
    var langStrings = window.lang || {};
    var autoJbRetryText = langStrings.autoJbRetry || "Retrying in {seconds} seconds...";
    var autoJbText = langStrings.autoJb || "Auto-Jailbreak enabled. Executing in {seconds} seconds...";
    var message = permanentJb ? autoJbText : autoJbRetryText;

    // paste this again so it displays immediately on page load
    if (ui.clickToStartText) {
        ui.clickToStartText.textContent = message.replace('{seconds}', timer);
        ui.clickToStartText.style.fontSize = "15px";
    }
    autoJbInterval = setInterval(function () {
        timer--;
        if (ui.clickToStartText) {
            ui.clickToStartText.textContent = message.replace('{seconds}', timer);
            ui.clickToStartText.style.fontSize = "15px";
        }
        if (timer <= 0) {
            clearInterval(autoJbInterval);
            if (window.KYZOK_MOD && typeof window.KYZOK_MOD.claimResume === 'function') {
                if (window.__kyzokJbActive === true) return;
                if (window.__kyzokResumed !== true && window.KYZOK_MOD.claimResume() !== true) return;
            }
            jailbreak();
        }
    }, 1000);
}

function setReloadAfterJb(checked) {
    storage.set('reloadAfterJb', checked);
}

function getReloadAfterJb() {
    var checked = getReloadAfterJbValue();
    var input = document.getElementById('reloadAfterJbInput');
    if (input) input.checked = checked;
    return checked;
}

function getAutoJbTimer() {
    return storage.getNumber('autoJbTimer', defaultAutoJbTimer);
}

function changeAutoJbTimer(operator) {
    var autoJbTimer = getAutoJbTimer();
    if (operator == '+') autoJbTimer++;

    else if (operator == '-' && !(autoJbTimer < 0)) {
        if (autoJbTimer <= 0) return;
        autoJbTimer--;
    }
    else autoJbTimer = defaultAutoJbTimer;

    storage.set('autoJbTimer', autoJbTimer);

    var timerTextEl = document.getElementById('autoJbTimerText');
    if (timerTextEl) timerTextEl.textContent = autoJbTimer;
}