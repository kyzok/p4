/* kyzok v1 — one-button PS4 activation page.
   Plain ES5 on purpose: the PS4 browser (WebKit 536.x on many firmwares) has
   no arrow functions, block-scoped declarations, template literals, classes,
   NodeList.forEach, closest(), Array.prototype.includes or native fetch.
   Keep it that way.

   The vendored WebKitty runtime lives on this same page behind a hidden
   wrapper. Pressing Activate writes the launch settings, syncs the runtime
   globals and calls the real jailbreak() directly: no redirect, no reload.
   While the chain runs, a separate activation progress indicator shows the
   current stage and percent (capped at 97% until the real jailbreakSuccess()
   reports success, which flips the card to "Activated" at 100% in place).
   A fatal error, timeout or stall flips the card to "Try again" in red. */
(function (window, document) {
  'use strict';

  var FW_LIST = [
    '9.00', '9.03', '9.04', '9.50', '9.51', '9.60',
    '10.00', '10.01', '10.50', '10.70', '10.71',
    '11.00', '11.02', '11.50', '11.52',
    '12.00', '12.02', '12.50', '12.52',
    '13.00', '13.02', '13.04', '13.50', '13.52',
    '14.00', '14.02', '14.04'
  ];

  /* WebKitty's default chain for each firmware range (includes/js/firmware.js):
     9.xx -> 1 (PSFree Lapse Bundle); 10.00-14.02 -> 11 (Wobkot Afterglow);
     14.04 -> 13 (Slopkit Blackpool). */
  var DEFAULT_CHAIN = [
    { min: 8.00, max: 9.60, id: 1 },
    { min: 10.00, max: 14.02, id: 11 },
    { min: 14.04, max: 14.04, id: 13 }
  ];

  var GH_ID = 'GHv2.4b19';
  var GH_LABEL = 'GoldHEN v2.4b19';

  var LABEL_IDLE = 'Activate';
  var LABEL_ACTIVATING = 'Activating...';
  var LABEL_ACTIVATED = 'Activated';
  var LABEL_FAILED = 'Try again';

  var STAGE_IDLE = 'Waiting';
  var STAGE_START = 'Starting';
  var STAGE_RESUME = 'Resuming';
  var STAGE_STOPPED = 'Stopped';
  var STAGE_ACTIVATED = 'Activated';

  /* Per-tab run keys. Every fresh run and every failure clears all of them
     so a later page load can never auto-start a stale exploit. */
  var SESSION_KEYS = [
    'kyzokLaunch', 'kyzokResume', 'kyzokProgress', 'kyzokResumed',
    'kyzokAttempt', 'kyzokActivated', 'autoJbRetry', 'autoJb',
    'payload_path', 'testMode', 'jailbreakNow', 'binloader',
    'jb1352-read-retry'
  ];

  /* Milestones per chain. A log line or the hidden #state text is matched
     against every rule and the highest matching milestone wins; the bar is
     monotonic (never goes backwards) and never exceeds 97% until the real
     jailbreakSuccess() reports success. */
  var PROGRESS_RULES = [
    { pct: 3, stage: 'Preparing', needles: ['Loading:'] },
    { pct: 5, stage: 'Loading exploit', regex: /Loading\s+.*(implementation|exploit chain)/i },

    /* PSFree + Lapse (9.00-9.60, chain 1) */
    { pct: 10, stage: 'Starting PSFree', needles: ['Starting PSFree Exploit...'] },
    { pct: 15, stage: 'PSFree stage 1/3: UAF', needles: ['PSFree STAGE 1/3'] },
    { pct: 24, stage: 'PSFree stage 2/3: Addrof', needles: ['PSFree STAGE 2/3'] },
    { pct: 34, stage: 'PSFree stage 3/3: R/W', needles: ['PSFree STAGE 3/3'] },
    { pct: 42, stage: 'Userland R/W achieved', needles: ['Achieved Arbitrary R/W'] },
    { pct: 46, stage: 'Starting Lapse', needles: ['Starting Lapse Kernel Exploit...'] },
    { pct: 50, stage: 'Lapse setup', needles: ['Lapse Setup'] },
    { pct: 54, stage: 'Lapse stage 1/5: Double free', needles: ['Lapse STAGE 1/5'] },
    { pct: 60, stage: 'Lapse stage 2/5: Kernel leak', needles: ['Lapse STAGE 2/5'] },
    { pct: 66, stage: 'Lapse stage 3/5: AIO request', needles: ['Lapse STAGE 3/5'] },
    { pct: 72, stage: 'Lapse stage 4/5: Kernel R/W', needles: ['Lapse STAGE 4/5'] },
    { pct: 78, stage: 'Lapse stage 5/5: Kernel patch', needles: ['Lapse STAGE 5/5'] },
    { pct: 86, stage: 'Kernel patched', needles: ['Kernel exploit succeeded and AIO fixes applied'] },
    { pct: 90, stage: 'Loading GoldHEN', needles: ['Payload path:'] },
    { pct: 96, stage: 'Starting GoldHEN', needles: ['PSFree & Lapse exploit with AIO fixes'] },

    /* Wobkot + Afterglow (10.00-14.02, chain 11) */
    { pct: 10, stage: 'Userland exploit', needles: ['===USERLAND==='] },
    { pct: 14, stage: 'Building userland R/W', needles: ['Initiate ARW...'] },
    { pct: 24, stage: 'Userland R/W achieved', needles: ['Achieved ARW !!'] },
    { pct: 30, stage: 'Building ROP chain', needles: ['Initiate ROP...'] },
    { pct: 40, stage: 'Userland ROP achieved', needles: ['Achieved ROP !!'] },
    { pct: 45, stage: 'Kernel exploit', needles: ['===KERNEL==='] },
    { pct: 48, stage: 'Afterglow kernel setup', needles: ['===AFTERGLOW==='] },
    { pct: 52, stage: 'Kernel environment setup', needles: ['Environment init started...'] },
    { pct: 58, stage: 'Kernel environment ready', needles: ['Environment init completed !!'] },
    { pct: 66, stage: 'Kernel R/W achieved', needles: ['Achieved kernel ARW !!'] },
    { pct: 72, stage: 'Finding kernel process', needles: ['Finding allproc...'] },
    { pct: 78, stage: 'Patching kernel', needles: ['Initiate jailbreak...'] },
    { pct: 88, stage: 'Kernel patched', needles: ['Achieved jailbreak !!'] },
    { pct: 92, stage: 'Starting GoldHEN', needles: ['Created bin thread with id'] },
    { pct: 95, stage: 'GoldHEN payload returned', needles: ['bin returned'] },

    /* Slopkit + Blackpool (14.04, chain 13) */
    { pct: 10, stage: 'Starting 14.04 exploit', needles: ['INIT-1404'] },
    { pct: 12, stage: 'Kernel table ready', needles: ['FW 14.04', 'FW-KTABLE'] },
    { pct: 13, stage: 'Building 14.04 primitive', needles: ['ATTEMPT-START'] },
    { pct: 14, stage: '14.04 primitive ready', needles: ['ADDROF-CARRIER-DONE'] },
    { pct: 15, stage: 'Step 1/7: Kernel chain', regex: /(step\s+1\/7|JB1-RUN)/ },
    { pct: 28, stage: 'Step 2/7: Safe-exit gate', regex: /(step\s+2\/7|JB2-RUN)/ },
    { pct: 40, stage: 'Step 3/7: HEN API', regex: /(step\s+3\/7|JB3-RUN)/ },
    { pct: 52, stage: 'Step 4/7: Load GoldHEN payload', regex: /(step\s+4\/7|JB4-RUN)/ },
    { pct: 64, stage: 'Step 5/7: Map payload', regex: /(step\s+5\/7|JB5-RUN)/ },
    { pct: 78, stage: 'Step 6/7: Verify payload', regex: /(step\s+6\/7|JB6-RUN)/ },
    { pct: 92, stage: 'Step 7/7: Launch GoldHEN', regex: /(step\s+7\/7|JB7-RUN)/ },
    { pct: 96, stage: 'GoldHEN started', needles: ['JB-DONE'] }
  ];

  var FATAL_NEEDLES = [
    'An error occured during',
    'Failed to load HEN!',
    'Failed to load elfldr!',
    'Unsupported platform detected!',
    'Kernel Exploit not implemented!',
    'Global variables not properly initialized',
    'ERROR: mem is not initialized',
    'kernel exploit failed!',
    "can't find sd that overwrote AIO queue entry",
    'Unsupported console',
    'Unsupported user agent',
    'Unable to create bin thread',
    'Unable to join thread',
    'Unable to map memory',
    'Failed to load script:',
    'Script load failed:',
    'Script load timed out:',
    'Script did not signal readiness:',
    'Loader files unavailable',
    'Network response was not OK',
    'Network error:',
    'Network timeout:',
    'Error: Invalid exploit chain selected'
  ];

  var state = {
    status: 'idle', /* idle | activating | activated | failed */
    version: null,
    chainId: null,
    reason: '', /* '' | desktop | nofw | unsupported */
    detectedFw: null,
    error: '',
    percent: 0,
    stage: STAGE_IDLE,
    detail: '',
    attempt: 1,
    resume: false,
    resumePrepared: false
  };

  var cfg = {
    pollMs: 250,
    startTimeoutMs: 90000,
    stallTimeoutMs: 180000
  };

  var btn = null;
  var note = null;
  var cacheFill = null;
  var cachePercent = null;
  var cacheStatus = null;
  var cacheBar = null;
  var progressRoot = null;
  var actStage = null;
  var actPercent = null;
  var actFill = null;
  var actBar = null;
  var actDetail = null;

  var pollTimer = null;
  var runStartedAt = 0;
  var lastActivityAt = 0;
  var consoleTail = '';
  var lastStateText = '';
  var lastStateClass = '';

  /* ------------------------------------------------------------------------
     Helpers (ES5 only)
     ------------------------------------------------------------------------ */

  function indexOf(arr, value) {
    for (var i = 0; i < arr.length; i++) {
      if (arr[i] === value) { return i; }
    }
    return -1;
  }

  function trim(value) {
    return String(value === null || value === undefined ? '' : value).replace(/^\s+|\s+$/g, '');
  }

  function compact(value) {
    var s = String(value === null || value === undefined ? '' : value).replace(/\s+/g, ' ');
    s = trim(s);
    if (s.length > 180) { s = s.slice(0, 177) + '...'; }
    return s;
  }

  function hasClass(className, name) {
    return (' ' + String(className || '') + ' ').indexOf(' ' + name + ' ') !== -1;
  }

  function nowMs() {
    return (new Date()).getTime();
  }

  function normalizeFw(raw) {
    var s = trim(raw).replace(/,/g, '.');
    var m = /^(\d{1,2})\.(\d{1,2})$/.exec(s);
    if (!m) { return null; }
    var minor = m[2];
    if (minor.length === 1) { minor = minor + '0'; }
    return m[1] + '.' + minor;
  }

  function isSupported(version) {
    return indexOf(FW_LIST, version) !== -1;
  }

  function defaultChainFor(version) {
    var num = parseFloat(version);
    if (isNaN(num)) { return null; }
    for (var i = 0; i < DEFAULT_CHAIN.length; i++) {
      var rule = DEFAULT_CHAIN[i];
      if (num >= rule.min && num <= rule.max) { return rule.id; }
    }
    return null;
  }

  /* Same signature WebKitty reads: "PlayStation 4 14.04" or "PlayStation 4/14.04". */
  function detect() {
    var ua = (window.navigator && window.navigator.userAgent) ? String(window.navigator.userAgent) : '';
    var isPs4 = ua.indexOf('PlayStation 4') !== -1;
    var fw = null;
    if (isPs4) {
      var m = /PlayStation 4[\/ ]([0-9]+\.[0-9]+)/.exec(ua);
      if (m) { fw = normalizeFw(m[1]); }
    }
    return { isPs4: isPs4, fw: fw };
  }

  /* ------------------------------------------------------------------------
     Render
     ------------------------------------------------------------------------ */

  function noteText() {
    if (state.error) { return state.error; }
    if (state.status === 'activated') { return GH_LABEL + ' is loaded.'; }
    if (state.status === 'activating') {
      return 'Running the exploit chain. Keep this page open.';
    }
    if (state.version) {
      return 'PS4 firmware ' + state.version + ' \u00b7 ' + GH_LABEL;
    }
    if (state.reason === 'unsupported') {
      return 'Firmware ' + state.detectedFw + ' is not supported. kyzok v1 covers PS4 firmware 9.00 to 14.04.';
    }
    if (state.reason === 'nofw') {
      return 'Could not read the PS4 firmware from this browser. kyzok v1 covers PS4 firmware 9.00 to 14.04.';
    }
    return 'Open this page in the PS4 browser to activate. kyzok v1 supports firmware 9.00 to 14.04.';
  }

  function renderProgress() {
    if (!progressRoot) { return; }
    var visible = (state.status === 'activating' || state.status === 'activated' || state.status === 'failed');
    progressRoot.className = visible ? 'act-progress' : 'act-progress hidden';
    progressRoot.setAttribute('data-state', state.status);
    var pct = state.percent;
    if (typeof pct !== 'number' || isNaN(pct)) { pct = 0; }
    if (pct < 0) { pct = 0; }
    if (pct > 100) { pct = 100; }
    if (state.status === 'activated') { pct = 100; }
    if (actStage) { actStage.textContent = state.stage || STAGE_IDLE; }
    if (actPercent) { actPercent.textContent = pct + '%'; }
    if (actFill) { actFill.style.width = pct + '%'; }
    if (actBar) { actBar.setAttribute('aria-valuenow', String(pct)); }
    if (actDetail) { actDetail.textContent = state.detail || ''; }
  }

  function render() {
    var label = LABEL_IDLE;
    var dataState = 'blocked';
    var disabled = true;

    if (state.status === 'activated') {
      label = LABEL_ACTIVATED;
      dataState = 'activated';
    } else if (state.status === 'activating') {
      label = LABEL_ACTIVATING;
      dataState = 'activating';
    } else if (state.status === 'failed') {
      label = LABEL_FAILED;
      dataState = 'failed';
      disabled = !(state.version && state.chainId !== null);
    } else if (state.version && state.chainId !== null) {
      dataState = 'idle';
      disabled = false;
    }

    if (btn) {
      btn.textContent = label;
      btn.setAttribute('data-state', dataState);
      btn.disabled = disabled;
    }
    if (note) {
      note.textContent = noteText();
      if (state.error) {
        note.setAttribute('data-tone', 'error');
      } else {
        note.removeAttribute('data-tone');
      }
    }
    renderProgress();
  }

  /* Offline cache loading screen (see the head watcher in index.html). */
  function renderCache(c) {
    if (!c) { return; }
    var pct = (typeof c.percent === 'number') ? c.percent : 0;
    if (pct < 0) { pct = 0; }
    if (pct > 100) { pct = 100; }
    if (cacheFill) { cacheFill.style.width = pct + '%'; }
    if (cachePercent) { cachePercent.textContent = pct + '%'; }
    if (cacheStatus) { cacheStatus.textContent = c.message || ''; }
    if (cacheBar) { cacheBar.setAttribute('aria-valuenow', String(pct)); }
  }

  /* ------------------------------------------------------------------------
     Activation progress tracking (separate from the cache loader)
     ------------------------------------------------------------------------ */

  function stopTimerLoop() {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  function ensureTimerLoop(reset) {
    if (reset) {
      stopTimerLoop();
      runStartedAt = nowMs();
      lastActivityAt = runStartedAt;
      consoleTail = '';
      lastStateText = '';
      lastStateClass = '';
    }
    if (!runStartedAt) {
      runStartedAt = nowMs();
      lastActivityAt = runStartedAt;
    }
    if (!pollTimer && state.status === 'activating') {
      pollTimer = setInterval(pollTick, cfg.pollMs);
    }
  }

  function persistProgress() {
    try {
      window.sessionStorage.setItem(
        'kyzokProgress',
        String(state.percent) + '\n' + String(state.stage || '') + '\n' +
          String(state.detail || '').replace(/[\r\n]+/g, ' ')
      );
    } catch (e) {}
  }

  function restoreProgressFromSession() {
    try {
      var raw = window.sessionStorage.getItem('kyzokProgress');
      if (raw) {
        var parts = String(raw).split('\n');
        var p = parseInt(parts[0], 10);
        if (!isNaN(p)) {
          if (p < 0) { p = 0; }
          if (p > 97) { p = 97; }
          state.percent = p;
        }
        if (parts.length > 1 && parts[1]) { state.stage = parts[1]; }
        if (parts.length > 2) { state.detail = parts.slice(2).join(' '); }
      }
    } catch (e) {}
    if (!state.stage) { state.stage = STAGE_RESUME; }
    if (!state.detail) { state.detail = 'Resuming the exploit chain after a safe reload...'; }
  }

  function bumpAttempt() {
    var n = 1;
    try {
      var ss = window.sessionStorage;
      n = parseInt(ss.getItem('kyzokAttempt') || '1', 10);
      if (isNaN(n) || n < 1) { n = 1; }
      n = n + 1;
      ss.setItem('kyzokAttempt', String(n));
      return n;
    } catch (e) {
      return (state.attempt || 1) + 1;
    }
  }

  function advance(pct, stage, detail) {
    if (state.status !== 'activating') { return; }
    if (pct > 97) { pct = 97; }
    if (pct < 1) { return; }
    var changed = false;
    if (pct > state.percent) {
      state.percent = pct;
      changed = true;
    }
    if (pct >= state.percent) {
      if (stage && stage !== state.stage) {
        state.stage = stage;
        changed = true;
      }
      if (detail && detail !== state.detail) {
        state.detail = detail;
        changed = true;
      }
    }
    if (!changed) { return; }
    lastActivityAt = nowMs();
    persistProgress();
    renderProgress();
  }

  function setDetail(text) {
    if (state.status !== 'activating') { return; }
    if (!text || text === state.detail) { return; }
    state.detail = text;
    lastActivityAt = nowMs();
    persistProgress();
    renderProgress();
  }

  function ruleMatches(rule, s) {
    var i;
    if (rule.needles) {
      for (i = 0; i < rule.needles.length; i++) {
        if (s.indexOf(rule.needles[i]) !== -1) { return true; }
      }
    }
    if (rule.regex) { return rule.regex.test(s); }
    return false;
  }

  function fatalMessage(s) {
    var i;
    var t = trim(s);
    /* Wobkot logger.error() prints every failure as "[-] ..." lines. The only
       benign one is the cleanup warning, which must not stop activation. */
    if (/^\[-\]\s+/.test(t)) {
      if (t.toLowerCase().indexOf('unable to cleanup') === -1) {
        return 'The exploit chain reported an error: ' + compact(t.replace(/^\[-\]\s+/, ''));
      }
    } else {
      for (i = 0; i < FATAL_NEEDLES.length; i++) {
        var pos = s.indexOf(FATAL_NEEDLES[i]);
        if (pos !== -1) {
          /* PSFree writes log lines without separators, so a poll chunk can
             hold earlier milestones in front of the error. Start at the error. */
          return compact(s.slice(pos));
        }
      }
    }
    if (/\bHTTP (4\d\d|5\d\d):/.test(s)) { return compact(s); }
    if (/^JB\d+-FETCH-FAILED\b/.test(t)) { return 'The 14.04 exploit chain failed: ' + compact(t); }
    if (/^JB-FAILED\b/.test(t)) {
      return 'The 14.04 exploit chain failed: ' + compact(t.replace(/^JB-FAILED\s*/, ''));
    }
    if (/^AUTO-RETRY-GIVEUP\b/.test(t)) {
      return 'The 14.04 exploit stopped after repeated safe retries. Cold boot the PS4 (full restart) and try again.';
    }
    if (/^STAGE-THREW\b/.test(t)) {
      return 'The 14.04 exploit stage failed: ' + compact(t.replace(/^STAGE-THREW\s*/, ''));
    }
    return '';
  }

  function infoDetail(s) {
    var t = trim(s);
    if (t.indexOf('AUTO-RETRY-RESUME') !== -1) {
      return 'Resuming after a safe reload (read-phase retry).';
    }
    if (t.indexOf('AUTO-RETRY-SCHEDULED') !== -1) {
      return 'Read-phase miss detected; scheduling a safe retry...';
    }
    if (/^AUTO-RETRY\s+why=/.test(t)) {
      return 'Safe reload scheduled; retrying automatically...';
    }
    if (t.indexOf('SETUP-THREW') !== -1) {
      return 'Retrying the 14.04 primitive setup...';
    }
    return '';
  }

  function bestRule(s) {
    var best = null;
    for (var i = 0; i < PROGRESS_RULES.length; i++) {
      var rule = PROGRESS_RULES[i];
      if (ruleMatches(rule, s)) {
        if (!best || rule.pct > best.pct) { best = rule; }
      }
    }
    return best;
  }

  function processLine(raw) {
    if (state.status !== 'activating') { return; }
    var s = String(raw === null || raw === undefined ? '' : raw);
    if (!trim(s)) { return; }
    lastActivityAt = nowMs();
    /* Apply the milestone first so a poll chunk that contains both the final
       stage log and an error (PSFree logs without line breaks) keeps the
       stopped percent accurate before the failure is shown. */
    var best = bestRule(s);
    if (best) {
      advance(best.pct, best.stage, compact(s));
    }
    var fatal = fatalMessage(s);
    if (fatal) {
      failActivation(fatal);
      return;
    }
    var info = infoDetail(s);
    if (info) { setDetail(info); }
  }

  /* The chains write to the hidden #console in different ways (append, direct
     innerHTML, log()), so watch its text tail and process only new lines. */
  function overlapLength(prev, text) {
    if (!prev) { return 0; }
    if (text.indexOf(prev) === 0) { return prev.length; }
    var probeLen = Math.min(160, prev.length);
    var probe = prev.slice(prev.length - probeLen);
    var pos = text.indexOf(probe);
    if (pos !== -1) {
      var k = prev.length - probeLen + pos;
      if (k >= 0 && k <= text.length) { return k; }
    }
    return 0;
  }

  function scanRuntimeConsole() {
    var el = (window.ui && window.ui.consoleElement)
      ? window.ui.consoleElement
      : document.getElementById('console');
    if (!el) { return; }
    var raw = el.textContent || '';
    var text = raw.length > 8000 ? raw.slice(-8000) : raw;
    if (text === consoleTail) { return; }
    var fresh = text;
    if (consoleTail) {
      var k = overlapLength(consoleTail, text);
      fresh = text.slice(k);
    }
    consoleTail = text;
    if (!fresh) { return; }
    var lines = fresh.split(/\r?\n/);
    for (var i = 0; i < lines.length; i++) {
      if (state.status !== 'activating') { return; }
      if (lines[i]) { processLine(lines[i]); }
    }
  }

  function scanRuntimeState() {
    var el = document.getElementById('state');
    if (!el) { return; }
    var txt = el.textContent || '';
    var cls = el.className || '';
    if (txt === lastStateText && cls === lastStateClass) { return; }
    lastStateText = txt;
    lastStateClass = cls;
    lastActivityAt = nowMs();
    if (state.status !== 'activating') { return; }
    if (hasClass(cls, 'bad')) {
      var why = compact(txt);
      failActivation(why
        ? 'The 14.04 exploit chain failed: ' + why
        : 'The 14.04 exploit chain failed. Try again, or cold boot the PS4.');
      return;
    }
    if (txt) { processLine(txt); }
  }

  function secondsLabel(ms) {
    var secs = Math.round(ms / 1000);
    if (secs < 1) { secs = 1; }
    return secs + ' seconds';
  }

  function pollTick() {
    if (state.status !== 'activating') {
      stopTimerLoop();
      return;
    }
    scanRuntimeConsole();
    if (state.status !== 'activating') { return; }
    scanRuntimeState();
    if (state.status !== 'activating') { return; }
    var now = nowMs();
    /* jailbreak() always logs "Loading: <payload>" immediately (3%), so the
       start watchdog triggers when nothing beyond that initial line arrives. */
    if (state.percent <= 3 && now - runStartedAt > cfg.startTimeoutMs) {
      failActivation('The exploit did not start within ' + secondsLabel(cfg.startTimeoutMs) +
        '. Try again, or cold boot the PS4 and retry.');
      return;
    }
    if (now - lastActivityAt > cfg.stallTimeoutMs) {
      failActivation('The exploit stopped responding (no output for ' + secondsLabel(cfg.stallTimeoutMs) +
        '). Try again, or cold boot the PS4 and retry.');
    }
  }

  function onRuntimeLog(message) {
    if (state.status !== 'activating') { return; }
    var lines = String(message === null || message === undefined ? '' : message).split(/\r?\n/);
    for (var i = 0; i < lines.length; i++) {
      if (state.status !== 'activating') { return; }
      if (lines[i]) { processLine(lines[i]); }
    }
  }

  function failActivation(message, force) {
    if (!force && state.status !== 'activating') { return; }
    stopTimerLoop();
    var text = compact(message);
    if (!text) {
      text = 'The exploit chain stopped before completing. Try again, or cold boot the PS4 and retry.';
    }
    state.status = 'failed';
    state.error = text;
    state.stage = STAGE_STOPPED;
    state.detail = text;
    window.__kyzokJbActive = false;
    clearSessionRun();
    render();
  }

  function onRuntimeError(message) {
    if (state.status !== 'activating') { return; }
    failActivation(message);
  }

  function onRuntimeSuccess(message) {
    if (state.status === 'activated') { return; }
    stopTimerLoop();
    state.status = 'activated';
    state.percent = 100;
    state.stage = STAGE_ACTIVATED;
    state.detail = message ? compact(message) : (GH_LABEL + ' is loaded.');
    state.error = '';
    window.__kyzokJbActive = false;
    clearSessionRun();
    render();
  }

  /* ------------------------------------------------------------------------
     Activation
     ------------------------------------------------------------------------ */

  function clearSessionRun() {
    try {
      var ss = window.sessionStorage;
      for (var i = 0; i < SESSION_KEYS.length; i++) {
        ss.removeItem(SESSION_KEYS[i]);
      }
    } catch (e) {}
  }

  function writeLaunch(version, chainId) {
    try {
      var ls = window.localStorage;
      var ss = window.sessionStorage;
      ls.setItem('language', 'en');
      ls.setItem('jailbreakFlavor', 'GoldHEN');
      ls.setItem('GHVer', GH_ID);
      ls.setItem('exploitChain', String(chainId));
      ls.setItem('autoJb', 'false');
      ls.setItem('autoJbRetry', 'true');
      ls.setItem('autoJbTimer', '0');
      ls.setItem('reloadAfterJb', 'false');
      ls.setItem('bareboneJB', 'false');
      ls.setItem('advancedPayloads', 'false');
      ls.removeItem('kyzokOneShot');

      /* Clear per-tab leftovers so a fresh launch never resumes an old run. */
      clearSessionRun();
      ss.setItem('kyzokLaunch', '1');
      ss.setItem('kyzokAttempt', '1');
      return true;
    } catch (e) {
      return false;
    }
  }

  function syncRuntime(version, chainId) {
    try {
      var user = window.user;
      if (user) {
        user.currentLanguage = 'en';
        user.currentJbFlavor = 'GoldHEN';
        user.bareboneJB = false;
        user.advancedPayloads = false;
        user.exploitChain = chainId;
        user.ps4Fw = version;
        user.ip = '127.0.0.1';
        user.blockJailbreak = false;
        user.clearLog = true;
      }
      window.ps4Fw = version;
      return true;
    } catch (e) {
      return false;
    }
  }

  /* Called by autoJailbreak() on page load. Only a reload scheduled by the
     chain itself (Slopkit read-phase retry sets sessionStorage.kyzokResume)
     may auto-resume; every other stale flag is ignored. */
  function claimResume() {
    if (state.status === 'activated') { return false; }
    if (window.__kyzokJbActive === true) { return false; }
    var ss;
    try { ss = window.sessionStorage; } catch (e) { return false; }
    if (!ss) { return false; }
    try {
      if (ss.getItem('kyzokLaunch') !== '1') { return false; }
      if (ss.getItem('autoJbRetry') !== 'true') { return false; }
      if (ss.getItem('kyzokResume') !== '1') { return false; }
      ss.removeItem('kyzokResume');
    } catch (e2) {
      return false;
    }
    window.__kyzokResumed = true;
    state.resume = true;
    if (state.status !== 'activating') {
      prepareResume();
    } else {
      state.resumePrepared = true;
    }
    return true;
  }

  function prepareResume() {
    if (state.status === 'activated' || state.resumePrepared) { return; }
    state.resumePrepared = true;
    state.resume = true;
    state.status = 'activating';
    state.error = '';
    state.percent = 0;
    state.stage = STAGE_RESUME;
    state.detail = 'Resuming the exploit chain after a safe reload...';
    restoreProgressFromSession();
    state.attempt = bumpAttempt();
    persistProgress();
    ensureTimerLoop(true);
    render();
  }

  function wantsSuccess() {
    return state.status === 'activating' || state.status === 'failed';
  }

  function retryActivation() {
    clearSessionRun();
    try {
      window.location.reload();
      return true;
    } catch (e) {
      state.error = 'Could not reload the page. Close and reopen the browser, then try again.';
      render();
      return false;
    }
  }

  function onActivate() {
    if (window.__kyzokCache && window.__kyzokCache.state === 'loading') {
      return false;
    }
    if (state.status === 'failed') {
      return retryActivation();
    }
    if (state.status !== 'idle' || !state.version || state.chainId === null) {
      return false;
    }

    state.error = '';
    if (!writeLaunch(state.version, state.chainId)) {
      state.error = 'Could not save the launch settings in this browser. Reload the page and try again.';
      render();
      return false;
    }

    syncRuntime(state.version, state.chainId);

    if (typeof window.jailbreak !== 'function') {
      failActivation('The exploit runtime did not load. Press Try again or reload the page.', true);
      return false;
    }

    window.__kyzokResumed = false;
    state.status = 'activating';
    state.resume = false;
    state.resumePrepared = false;
    state.percent = 0;
    state.stage = STAGE_START;
    state.detail = 'Starting the exploit chain...';
    state.attempt = 1;
    persistProgress();
    ensureTimerLoop(true);
    render();

    var result;
    try {
      result = window.jailbreak();
    } catch (err) {
      failActivation('Could not start the exploit chain: ' +
        (err && err.message ? err.message : String(err)) +
        ' Try again, or reload the page.');
      return false;
    }
    if (result && typeof result.then === 'function') {
      result.then(function () {}, function (err) {
        failActivation('Could not start the exploit chain: ' +
          (err && err.message ? err.message : String(err)) +
          ' Try again, or reload the page.');
      });
    }
    return true;
  }

  function registerCache() {
    try {
      var sw = window.navigator && window.navigator.serviceWorker;
      if (!sw || !sw.register) { return; }
      var pending = sw.register('sw.js');
      if (pending && typeof pending.then === 'function') {
        pending.then(function () {}, function () {});
      }
    } catch (e) {
      /* The AppCache manifest (kyzok.manifest) remains the offline path where
         Service Workers are not available, including the PS4 browser. */
    }
  }

  /* ------------------------------------------------------------------------
     Init
     ------------------------------------------------------------------------ */

  function init() {
    btn = document.getElementById('activate-btn');
    note = document.getElementById('activate-note');
    cacheFill = document.getElementById('cache-fill');
    cachePercent = document.getElementById('cache-percent');
    cacheStatus = document.getElementById('cache-status');
    cacheBar = document.getElementById('cache-bar');
    progressRoot = document.getElementById('activation-progress');
    actStage = document.getElementById('act-stage');
    actPercent = document.getElementById('act-percent');
    actFill = document.getElementById('act-fill');
    actBar = document.getElementById('act-bar');
    actDetail = document.getElementById('act-detail');
    if (btn) { btn.onclick = onActivate; }
    if (window.__kyzokCache && typeof window.__kyzokCache.onChange === 'function') {
      window.__kyzokCache.onChange(renderCache);
    }

    var det = detect();
    if (!det.isPs4) {
      state.reason = 'desktop';
    } else if (!det.fw) {
      state.reason = 'nofw';
    } else if (!isSupported(det.fw)) {
      state.reason = 'unsupported';
      state.detectedFw = det.fw;
    } else {
      state.version = det.fw;
      state.chainId = defaultChainFor(det.fw);
    }

    /* claimResume() may already have run from loadSettings() before init. */
    var alreadyActive = (state.status === 'activating' && state.resumePrepared === true);
    if (!alreadyActive) { state.status = 'idle'; }

    var shouldResume = alreadyActive;
    var stale = false;
    try {
      var ss = window.sessionStorage;
      if (!shouldResume && state.version && state.chainId !== null) {
        var launch = ss.getItem('kyzokLaunch') === '1';
        var marker = ss.getItem('kyzokResume') === '1';
        if (launch && (marker || window.__kyzokResumed === true || window.__kyzokJbActive === true)) {
          shouldResume = true;
        }
      }
      if (!shouldResume && !alreadyActive) {
        stale = (ss.getItem('kyzokLaunch') === '1' ||
          ss.getItem('kyzokResume') === '1' ||
          ss.getItem('kyzokProgress') !== null ||
          window.__kyzokResumed === true ||
          state.resume === true);
      }
    } catch (e0) {
      shouldResume = alreadyActive;
    }

    if (shouldResume) {
      prepareResume();
      ensureTimerLoop(false);
    } else if (stale && window.__kyzokJbActive !== true) {
      clearSessionRun();
      window.__kyzokResumed = false;
      state.resume = false;
      state.resumePrepared = false;
      state.status = 'idle';
      state.error = '';
      state.percent = 0;
      state.stage = STAGE_IDLE;
      state.detail = '';
      state.attempt = 1;
    }

    render();
    registerCache();
  }

  window.KYZOK_MOD = {
    FW_LIST: FW_LIST.slice(0),
    GH_ID: GH_ID,
    GH_LABEL: GH_LABEL,
    onRuntimeSuccess: onRuntimeSuccess,
    onRuntimeError: onRuntimeError,
    onRuntimeLog: onRuntimeLog,
    claimResume: claimResume,
    wantsSuccess: wantsSuccess,
    configure: function (opts) {
      if (!opts) { return; }
      if (typeof opts.pollMs === 'number' && opts.pollMs >= 25) {
        cfg.pollMs = Math.floor(opts.pollMs);
        if (pollTimer) {
          clearInterval(pollTimer);
          pollTimer = setInterval(pollTick, cfg.pollMs);
        }
      }
      if (typeof opts.startTimeoutMs === 'number' && opts.startTimeoutMs > 0) {
        cfg.startTimeoutMs = opts.startTimeoutMs;
      }
      if (typeof opts.stallTimeoutMs === 'number' && opts.stallTimeoutMs > 0) {
        cfg.stallTimeoutMs = opts.stallTimeoutMs;
      }
    },
    getState: function () {
      return {
        status: state.status,
        version: state.version,
        chainId: state.chainId,
        reason: state.reason,
        detectedFw: state.detectedFw,
        error: state.error,
        percent: state.percent,
        stage: state.stage,
        detail: state.detail,
        attempt: state.attempt,
        resume: !!state.resume,
        label: btn ? btn.textContent : '',
        dataState: btn ? btn.getAttribute('data-state') : '',
        disabled: btn ? !!btn.disabled : true,
        note: note ? note.textContent : '',
        cacheState: window.__kyzokCache ? window.__kyzokCache.state : '',
        cachePercent: window.__kyzokCache ? window.__kyzokCache.percent : 0,
        cacheMessage: window.__kyzokCache ? window.__kyzokCache.message : ''
      };
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, false);
  } else {
    init();
  }
})(window, document);
