// Shared functions used by both index.html and exploit.html.

// kyzok patch: the modern chains fetch payloads with fetch(). Older PS4
// WebKit builds only provide XMLHttpRequest, so provide a minimal GET-only
// fetch shim that returns the subset the chains use (ok/status/arrayBuffer).
if (typeof window.fetch !== 'function') {
    window.fetch = function (url) {
        return new Promise(function (resolve, reject) {
            var xhr = new XMLHttpRequest();
            xhr.open('GET', url, true);
            try { xhr.responseType = 'arraybuffer'; } catch (e) {}
            xhr.onload = function () {
                if (xhr.status === 200 || xhr.status === 0) {
                    var buf = xhr.response;
                    resolve({
                        ok: true,
                        status: xhr.status || 200,
                        arrayBuffer: function () { return Promise.resolve(buf); }
                    });
                } else {
                    resolve({ ok: false, status: xhr.status });
                }
            };
            xhr.onerror = function () { reject(new Error('Network error: ' + url)); };
            xhr.ontimeout = function () { reject(new Error('Network timeout: ' + url)); };
            xhr.send();
        });
    };
}

// kyzok patch: older WebKit builds lack ParentNode.append() and ChildNode.remove().
// The vendored chains use both (PSFree's carrier setup and Wobkot's logger), so
// provide tiny DOM-standard equivalents instead of failing the chain on a host call.
if (window.Element && !window.Element.prototype.append) {
    window.Element.prototype.append = function () {
        for (var i = 0; i < arguments.length; i++) {
            var node = arguments[i];
            this.appendChild(
                typeof node === 'string' ? document.createTextNode(node) : node
            );
        }
    };
}
if (window.Element && !window.Element.prototype.remove) {
    window.Element.prototype.remove = function () {
        if (this.parentNode) this.parentNode.removeChild(this);
    };
}

// kyzok patch: route a fatal runtime failure to the activation UI when present.
function kyzokRuntimeFail(message) {
    if (window.KYZOK_MOD && typeof window.KYZOK_MOD.onRuntimeError === 'function') {
        try { window.KYZOK_MOD.onRuntimeError(message); } catch (e) {}
    }
}

function sleep(ms) {
    ms = ms || 0;
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
}

// Taken from Feyzee61's ps4jb
// Pass isModule=true only for ES module scripts (.mjs).
// kyzok patch: time out a script that never loads (offline AppCache miss or a
// stalled connection) and report the failure to the activation UI.
function getScript(source, isModule, devMode) {
    return new Promise(function (resolve, reject) {
        var settled = false;
        var timer = setTimeout(function () {
            if (settled) return;
            settled = true;
            var err = new Error('Script load timed out: ' + source);
            kyzokRuntimeFail(err.message);
            reject(err);
        }, 30000);
        var gs = document.createElement('script');
        gs.src = source;
        gs.type = isModule ? 'module' : 'text/javascript';
        gs.async = false;
        gs.onload = function () {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            resolve();
        };
        gs.onerror = function () {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            var err = new Error('Script load failed: ' + source);
            kyzokRuntimeFail(err.message);
            reject(err);
        };
        document.body.appendChild(gs);
        if (devMode) log('[Debug] Script loaded as ' + gs.type + '; ' + source, "grey");
    });
}

// Taken from Feyzee61's ps4jb
// Loads a script and waits for it to signal readiness via window.script_loaded.
// The BadHoist exploit sets window.script_loaded = 1 when it is ready.
// kyzok patch: never wait forever if the script loaded but threw before setting
// window.script_loaded (for example a syntax error in an unsupported engine).
function loadScript(script_js, isModule, devMode) {
    window.script_loaded = 0;
    return getScript(script_js, isModule, devMode).then(function () {
        return new Promise(function (resolve, reject) {
            var started = Date.now();
            function waitForLoad() {
                if (window.script_loaded >= 1) {
                    resolve();
                } else if (Date.now() - started > 45000) {
                    var err = new Error('Script did not signal readiness: ' + script_js);
                    kyzokRuntimeFail(err.message);
                    reject(err);
                } else {
                    setTimeout(waitForLoad, 50);
                }
            }
            waitForLoad();
        });
    });
}

function isHttps() {
    return window.location.protocol === 'https:';
}

// Works in both index.html and exploit.html
function log(message, color, consoleEl) {
    // kyzok patch: feed the same log line to the activation progress tracker.
    if (window.KYZOK_MOD && typeof window.KYZOK_MOD.onRuntimeLog === 'function') {
        try {
            window.KYZOK_MOD.onRuntimeLog(message === null || message === undefined ? '' : String(message));
        } catch (eLog) {}
    }
    var target = (typeof ui !== 'undefined' && ui.consoleElement)
        ? ui.consoleElement
        : document.getElementById('console');
    if (consoleEl) target = consoleEl;

    if (typeof user !== 'undefined' && user.clearLog && target) {
        target.textContent = '';
        user.clearLog = false;
    }
    if (!target) return;

    var span = document.createElement('span');
    // break text into a new line to keep it visible
    span.style.whiteSpace = "pre-wrap";
    span.textContent = message + '\n';
    if (color) span.style.color = color;
    target.appendChild(span);
}

function getReloadAfterJbValue() {
    return storage.getBoolean('reloadAfterJb', reloadAfterJb);
}

/**
 * Increment jailbreak attempt/success counters in storage and update the UI.
 * @param {boolean} attempt   - true when a new jailbreak attempt starts.
 * @param {boolean} isSuccess - true when the jailbreak succeeds.
 * Passing both false refreshes the UI display without changing stored counts.
 */
function updateJbStats(attempt, isSuccess, revert) {
    var total = storage.getNumber('jbTotal', 0);
    var success = storage.getNumber('jbSuccess', 0);

    if (revert) {
        total--;
        storage.set('jbTotal', total);
        return;
    }

    if (attempt) {
        total++;
        storage.set('jbTotal', total);
    }
    if (isSuccess) {
        success++;
        storage.set('jbSuccess', success);
    }

    if (typeof ui !== 'undefined' && ui.successRateText && window.lang) {
        var rate = total > 0 ? ((success / total) * 100).toFixed(0) : '0';
        var displayRate = total > 0 ? rate + '%' : '-';
        ui.successRateText.textContent =
            (window.lang.successRate || 'Success Rate: ') + displayRate + ' (' + success + '/' + total + ')';
    }
}

// Called by exploit implementations after a successful jailbreak.
function jailbreakSuccess(statusMessage) {
    // kyzok patch: release the single-run guard set by jailbreak().
    window.__kyzokJbActive = false;
    var isBinLoader = storage.session.getBoolean('binloader', false);
    if (storage.session.getBoolean('jailbreakNow', true)) {
        storage.session.remove('jailbreakNow');
    }
    storage.session.remove('autoJbRetry');
    storage.session.remove('payload_path');
    storage.session.remove('binloader');

    updateJbStats(0, 1);

    // kyzok patch (KYZOK-PATCHES.md): a run started from the kyzok activation
    // button reports its result straight back to the same page. No redirect,
    // no reload: the activation card updates to "Activated" in place. A tab
    // that was not started from kyzok keeps WebKitty's original
    // reload-after-jailbreak behavior.
    if (storage.session.getString('kyzokLaunch', '') === '1') {
        storage.session.remove('kyzokLaunch');
        if (window.KYZOK_MOD && typeof window.KYZOK_MOD.onRuntimeSuccess === 'function') {
            try {
                window.KYZOK_MOD.onRuntimeSuccess(statusMessage || '');
            } catch (e) {
                if (window.console && window.console.error) {
                    window.console.error('kyzok success hook failed', e);
                }
            }
        }
    } else if (getReloadAfterJbValue() && !isBinLoader) {
        setTimeout(function () { window.location.href = mainPage; }, 5000);
    }

    if (typeof ui !== 'undefined' && ui.exploitState) {
        ui.exploitState.textContent = statusMessage
            || (window.lang && window.lang.jailbreakSuccess)
            || 'Jailbreak successful!';
    } else {
        var stateEl = document.getElementById('state');
        if (stateEl && statusMessage) {
            stateEl.textContent = statusMessage;
        }
    }
}

function isLocalIP(ip) {
    if (ip === 'localhost' || ip === '::1' || ip === '::ffff:127.0.0.1') {
        return true;
    }
    return /^(127\.|192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[0-1])\.)/.test(ip);
}

/**
 * Sets the .hidden class to an element.
 * @param {string} id   - the element ID to hide/show
 * @param {boolean} show - true to show, false to hide. otherwise toggle.
 */
function toggleVisibility(id, show) {
    var el = document.getElementById(id);
    if (devMode) console.info('[Debug] toggleVisibility: ' + id + ' -> ' + show, "grey");

    if (!el) {
        if (devMode) console.warn('[Debug] toggleVisibility: Element not found: ' + id, "grey");
        return;
    }

    if (show === undefined) {
        el.classList.toggle('hidden');
    } else if (show) {
        el.classList.remove('hidden');
    } else {
        el.classList.add('hidden');
    }
}