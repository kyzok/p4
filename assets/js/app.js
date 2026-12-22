/* kyzok v1 — finder, route renderer and version matrix
   Plain ES5 on purpose: it should also run in the PS4 browser. */
(function () {
  'use strict';

  var data = window.KYZOK_DATA;
  if (!data) { return; }

  var doc = document;
  var DEFAULT_VERSION = '14.04';
  var hasOwn = Object.prototype.hasOwnProperty;
  var state = {
    version: DEFAULT_VERSION,
    series: 'all',
    query: ''
  };
  var unsupportedCache = {};

  var EXT_ICON = '<svg class="ext-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true" focusable="false"><path d="M6 14L14 6M8 6h6v6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  /* ---------- Small helpers ---------- */

  function $(id) {
    return doc.getElementById(id);
  }

  function esc(value) {
    return String(value === null || value === undefined ? '' : value).replace(/[&<>"']/g, function (ch) {
      if (ch === '&') { return '&amp;'; }
      if (ch === '<') { return '&lt;'; }
      if (ch === '>') { return '&gt;'; }
      if (ch === '"') { return '&quot;'; }
      return '&#39;';
    });
  }

  function pad2(number) {
    return number < 10 ? '0' + number : String(number);
  }

  function addClass(node, name) {
    if (!node) { return; }
    if (node.classList) {
      node.classList.add(name);
    } else if ((' ' + node.className + ' ').indexOf(' ' + name + ' ') === -1) {
      node.className += ' ' + name;
    }
  }

  function removeClass(node, name) {
    if (!node) { return; }
    if (node.classList) {
      node.classList.remove(name);
    } else {
      node.className = (' ' + node.className + ' ').replace(' ' + name + ' ', ' ').replace(/^\s+|\s+$/g, '');
    }
  }

  function hasClass(node, name) {
    if (!node) { return false; }
    if (node.classList) { return node.classList.contains(name); }
    return (' ' + node.className + ' ').indexOf(' ' + name + ' ') !== -1;
  }

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function scrollToElement(el) {
    if (!el || !el.scrollIntoView) { return; }
    try {
      el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
    } catch (err) {
      el.scrollIntoView(true);
    }
  }

  function normalizeDetected(raw) {
    var match = /^(\d+)\.(\d+)$/.exec(String(raw || ''));
    if (!match) { return null; }
    var whole = parseInt(match[1], 10);
    var frac = (match[2] + '00').substring(0, 2);
    return whole + '.' + frac;
  }

  function parseManualVersion(raw) {
    var value = String(raw || '').replace(/^\s+|\s+$/g, '');
    if (!/^(?:[1-9]\d?)\.\d{2}$/.test(value)) { return null; }
    return value;
  }

  function detectFromUA() {
    var ua = (window.navigator && window.navigator.userAgent) ? window.navigator.userAgent : '';
    var match = /PlayStation\s*4[\/\s]+(\d+\.\d+)/i.exec(ua);
    if (!match) { return null; }
    return normalizeDetected(match[1]);
  }

  /* ---------- Version records ---------- */

  function genericUnsupported(version) {
    var number = parseFloat(version);
    var summary;
    if (number < 9) {
      summary = 'Firmware ' + version + ' is older than kyzok v1’s 9.00–14.04 window. This snapshot does not map it and makes no claim about which exploits, if any, apply.';
    } else if (number > 14.04) {
      summary = 'Firmware ' + version + ' is newer than kyzok v1’s December 17, 2026 snapshot window (9.00–14.04). It is not mapped here and no public method is claimed for it.';
    } else {
      summary = 'Firmware ' + version + ' is not one of the 27 retail versions mapped by kyzok v1. This snapshot does not guess from a nearby version; it makes no claim about this one.';
    }

    return {
      version: version,
      known: false,
      supported: false,
      typeKey: 'none',
      statusKey: 'unsupported',
      statusLabel: 'Outside v1 scope',
      statusNote: 'Not mapped in this snapshot',
      type: 'Not mapped',
      title: 'Outside kyzok v1 scope',
      short: 'Outside scope',
      matrixPrimary: 'Outside kyzok v1 scope',
      summary: summary,
      host: 'Nothing mapped',
      hostNote: 'kyzok v1 only maps the 27 versions in the version matrix. A page, ISO or payload that works on a nearby firmware is not evidence that it works on this one.',
      chain: [],
      links: [],
      payload: 'Not assessed in kyzok v1',
      payloadNote: 'GoldHEN is a payload and cannot create an entry point. Without a documented way into the kernel on this exact firmware, kyzok v1 has nothing to pair it with.',
      runbook: [
        {
          title: 'Check the exact version',
          text: 'Use Settings › System › System Information for the firmware number. Do not rely on a nearby version, a store listing or a browser guess.'
        },
        {
          title: 'Don’t borrow from a neighbour',
          text: 'Files built for 14.04, 14.02, 14.05 or any other firmware are matched to that version’s bugs and offsets. Running them elsewhere will not turn them into an exploit for this version.'
        },
        {
          title: 'Stay inside the map',
          text: 'kyzok v1 is frozen on December 17, 2026 and covers 9.00–14.04. Check upstream projects and release notes for anything outside that window.'
        }
      ],
      caveat: 'Nothing here should be read as a recipe for ' + version + '. Use a host or guide only when its upstream documentation explicitly lists this exact firmware version.',
      unavailable: 'No entry point is mapped for firmware ' + version + ' in kyzok v1.',
      alternatives: [],
      altShorts: [],
      matrixAltText: 'None mapped',
      goldhenSupported: false
    };
  }

  function makeUnsupported(version) {
    if (hasOwn.call(unsupportedCache, version)) {
      return unsupportedCache[version];
    }

    var rec;
    if (hasOwn.call(data.unsupported, version)) {
      var route = data.unsupported[version];
      rec = {
        version: version,
        known: false,
        supported: false,
        typeKey: route.typeKey,
        statusKey: 'unsupported',
        statusLabel: route.statusLabel,
        statusNote: route.statusNote,
        type: route.type,
        title: route.title,
        short: route.short,
        matrixPrimary: route.matrixPrimary,
        summary: route.summary,
        host: route.host,
        hostNote: route.hostNote,
        chain: [],
        links: [],
        payload: route.payload,
        payloadNote: route.payloadNote,
        runbook: data.steps[route.runbookKey] || [],
        caveat: route.caveat,
        unavailable: route.unavailable,
        alternatives: [],
        altShorts: [],
        matrixAltText: 'None mapped',
        goldhenSupported: false
      };
    } else {
      rec = genericUnsupported(version);
    }

    unsupportedCache[version] = rec;
    return rec;
  }

  function getRecord(version) {
    if (hasOwn.call(data.byVersion, version)) {
      return data.byVersion[version];
    }
    return makeUnsupported(version);
  }

  /* ---------- Route rendering ---------- */

  function routeLinksMarkup(links) {
    if (!links || !links.length) { return ''; }
    var out = '<div class="route-links">';
    for (var i = 0; i < links.length; i++) {
      var link = links[i];
      var cls = 'route-link' + (link.primary ? ' is-primary' : '');
      out += '<a class="' + cls + '" href="' + esc(link.url) + '" target="_blank" rel="noopener noreferrer">' +
        esc(link.label) + EXT_ICON + '</a>';
    }
    out += '</div>';
    return out;
  }

  function altLinksMarkup(alt) {
    var links = alt.links && alt.links.length ? alt.links : [{ label: alt.urlLabel, url: alt.url }];
    var out = '<div class="alt-links">';
    for (var i = 0; i < links.length; i++) {
      if (!links[i] || !links[i].url) { continue; }
      out += '<a href="' + esc(links[i].url) + '" target="_blank" rel="noopener noreferrer">' +
        esc(links[i].label) + EXT_ICON + '</a>';
    }
    out += '</div>';
    return out;
  }

  function renderRoute(rec) {
    var isNone = rec.typeKey === 'none';
    var parts = [];
    var i;

    parts.push('<div class="route-grid">');

    /* Primary card */
    parts.push('<article class="route-primary' + (isNone ? ' is-unsupported' : '') + '" data-type="' + esc(rec.typeKey) + '">');
    parts.push('<div class="route-card-top">');
    parts.push('<span class="type-badge" data-type="' + esc(rec.typeKey) + '">' + esc(rec.type) + '</span>');
    parts.push('<span class="signal-pill" data-status="' + esc(rec.statusKey) + '">' + esc(rec.statusLabel) + '</span>');
    parts.push('</div>');
    parts.push('<p class="route-overline">' + (isNone ? 'No mapped route' : 'Recommended route') + ' · firmware ' + esc(rec.version) + '</p>');
    parts.push('<h3 class="route-title">' + esc(rec.title) + '</h3>');
    parts.push('<p class="route-summary">' + esc(rec.summary) + '</p>');

    if (rec.chain && rec.chain.length) {
      parts.push('<div class="chain-block"><span class="mini-label">The chain</span><div class="chain">');
      for (i = 0; i < rec.chain.length; i++) {
        if (i > 0) {
          parts.push('<span class="chain-arrow" aria-hidden="true">&rarr;</span>');
        }
        parts.push('<span class="chain-node"><span class="chain-num">' + pad2(i + 1) + '</span>' + esc(rec.chain[i]) + '</span>');
      }
      parts.push('</div></div>');
    }

    parts.push('<div class="route-facts">');
    parts.push('<div class="route-fact"><span class="route-fact-k">Entry type</span><span class="route-fact-v">' + esc(rec.type) + '</span></div>');
    parts.push('<div class="route-fact"><span class="route-fact-k">Host or tool</span><span class="route-fact-v">' + esc(rec.host) + '</span></div>');
    parts.push('<div class="route-fact"><span class="route-fact-k">Payload</span><span class="route-fact-v">' + esc(rec.payload) + '</span></div>');
    parts.push('</div>');

    parts.push('<p class="route-note"><strong>Host note</strong> ' + esc(rec.hostNote) + '</p>');
    parts.push('<p class="route-note"><strong>Payload note</strong> ' + esc(rec.payloadNote) + '</p>');
    parts.push(routeLinksMarkup(rec.links));
    parts.push('</article>');

    /* Side panels */
    var tone = 'info';
    if (isNone) {
      tone = 'dim';
    } else if (rec.statusKey === 'experimental' || rec.statusKey === 'fresh') {
      tone = 'warn';
    }

    parts.push('<aside class="route-side">');
    parts.push('<article class="route-panel caveat-panel" data-tone="' + tone + '">');
    parts.push('<span class="mini-label">' + (isNone ? 'The bottom line' : 'Before you run it') + '</span>');
    parts.push('<h3>' + (isNone ? 'Treat this firmware as unmapped.' : 'Caveats &amp; reality check') + '</h3>');
    parts.push('<p>' + esc(rec.caveat) + '</p>');
    parts.push('</article>');

    if (rec.unavailable) {
      parts.push('<article class="route-panel gap-panel">');
      parts.push('<span class="mini-label">Not available here</span>');
      parts.push('<h3>' + (isNone ? 'No entry path shown' : 'Gaps in this range') + '</h3>');
      parts.push('<p>' + esc(rec.unavailable) + '</p>');
      parts.push('</article>');
    }
    parts.push('</aside>');
    parts.push('</div>');

    /* Runbook + alternatives */
    parts.push('<div class="route-lower">');

    parts.push('<article class="route-panel runbook-panel">');
    parts.push('<div class="panel-head"><div><span class="mini-label">Step by step</span><h3>' +
      (isNone ? 'What to do instead' : 'Runbook') + '</h3></div>' +
      '<span class="panel-count">' + rec.runbook.length + ' steps</span></div>');
    parts.push('<ol class="runbook">');
    for (i = 0; i < rec.runbook.length; i++) {
      parts.push('<li class="runbook-step"><span class="runbook-num">' + pad2(i + 1) + '</span>' +
        '<div class="runbook-copy"><h4>' + esc(rec.runbook[i].title) + '</h4>' +
        '<p>' + esc(rec.runbook[i].text) + '</p></div></li>');
    }
    parts.push('</ol></article>');

    var altCount = rec.alternatives ? rec.alternatives.length : 0;
    parts.push('<article class="route-panel alt-panel">');
    parts.push('<div class="panel-head"><div><span class="mini-label">Fallbacks &amp; other entries</span>' +
      '<h3>Other documented paths</h3></div><span class="panel-count">' + altCount +
      (altCount === 1 ? ' option' : ' options') + '</span></div>');
    if (altCount) {
      parts.push('<div class="alt-list">');
      for (i = 0; i < altCount; i++) {
        var alt = rec.alternatives[i];
        parts.push('<div class="alt-card">');
        parts.push('<div class="alt-head"><span class="kind-tag" data-kind="' + esc(alt.kind) + '">' +
          esc(alt.kindLabel) + '</span><h4>' + esc(alt.label) + '</h4></div>');
        parts.push('<p>' + esc(alt.text) + '</p>');
        parts.push(altLinksMarkup(alt));
        parts.push('</div>');
      }
      parts.push('</div>');
    } else if (isNone) {
      parts.push('<p class="alt-empty">No alternative entry path is listed in kyzok v1 for this version. If a new public method appears, verify it against upstream before trusting a mirror.</p>');
    } else {
      parts.push('<p class="alt-empty">No other public entry path is mapped here. Firmware ' + esc(rec.version) +
        ' is listed with this one route only in kyzok v1.</p>');
    }
    parts.push('</article>');

    parts.push('</div>');
    return parts.join('');
  }

  /* ---------- Finder + route syncing ---------- */

  function ensureSelectOption(version) {
    var select = $('fw-select');
    if (!select) { return; }

    var i;
    var dynamicOptions = select.querySelectorAll('option[data-dynamic]');
    for (i = dynamicOptions.length - 1; i >= 0; i--) {
      if (dynamicOptions[i].parentNode) {
        dynamicOptions[i].parentNode.removeChild(dynamicOptions[i]);
      }
    }

    var exists = false;
    for (i = 0; i < select.options.length; i++) {
      if (select.options[i].value === version) {
        exists = true;
        break;
      }
    }

    if (!exists) {
      var groups = select.getElementsByTagName('optgroup');
      var target = null;
      for (i = 0; i < groups.length; i++) {
        if (groups[i].label && groups[i].label.indexOf('Outside') !== -1) {
          target = groups[i];
          break;
        }
      }
      if (!target) {
        target = doc.createElement('optgroup');
        target.label = 'Outside kyzok v1 scope';
        select.appendChild(target);
      }
      var option = doc.createElement('option');
      option.value = version;
      option.textContent = version + ' — outside kyzok v1';
      option.setAttribute('data-dynamic', 'true');
      target.appendChild(option);
    }

    select.value = version;
  }

  function updateChips(version) {
    var chips = doc.querySelectorAll('.chip[data-fw]');
    for (var i = 0; i < chips.length; i++) {
      var active = chips[i].getAttribute('data-fw') === version;
      chips[i].setAttribute('aria-pressed', active ? 'true' : 'false');
      if (active) {
        addClass(chips[i], 'is-active');
      } else {
        removeClass(chips[i], 'is-active');
      }
    }
  }

  function updateFinder(rec) {
    var versionEl = $('finder-version');
    var display = $('finder-display');
    var statusEl = $('finder-status');
    var noteEl = $('finder-status-note');

    if (versionEl) { versionEl.textContent = rec.version; }
    if (display) {
      display.setAttribute('data-status', rec.statusKey);
      display.setAttribute('data-type', rec.typeKey);
    }
    if (statusEl) {
      statusEl.setAttribute('data-status', rec.statusKey);
      statusEl.textContent = rec.statusLabel;
    }
    if (noteEl) { noteEl.textContent = rec.statusNote; }
  }

  function updateHeading(rec) {
    var isNone = rec.typeKey === 'none';
    var prefix = 'Your route for';
    var lede;

    if (isNone) {
      prefix = rec.version === '14.05' ? 'No public route for' : 'Outside kyzok v1 scope:';
    }

    $('route-heading-prefix').textContent = prefix;
    $('route-heading-fw').textContent = rec.version;

    if (!isNone) {
      lede = 'Recommended for ' + rec.version + ': ' + rec.short +
        '. GoldHEN v2.4b19 is the current payload. Switch versions above at any time.';
    } else if (rec.version === '14.05') {
      lede = 'Firmware 14.05 is outside kyzok v1’s supported map: no browser, wired, disc or local-host path is documented for it here.';
    } else {
      lede = 'This firmware sits outside kyzok v1’s 9.00–14.04 snapshot. It is not mapped here, and nothing below should be read as a method for it.';
    }
    $('route-lede').textContent = lede;
  }

  function syncSelectedRow() {
    var body = $('matrix-body');
    if (!body) { return; }
    var rows = body.querySelectorAll('tr[data-version]');
    for (var i = 0; i < rows.length; i++) {
      var active = rows[i].getAttribute('data-version') === state.version;
      if (active) {
        addClass(rows[i], 'is-selected');
      } else {
        removeClass(rows[i], 'is-selected');
      }
      var button = rows[i].querySelector('.fw-button');
      if (button) {
        button.setAttribute('aria-pressed', active ? 'true' : 'false');
      }
    }
  }

  function setFormError(message) {
    var errorEl = $('other-error');
    var input = $('fw-other');
    if (!errorEl || !input) { return; }
    if (message) {
      errorEl.textContent = message;
      errorEl.hidden = false;
      input.setAttribute('aria-invalid', 'true');
    } else {
      errorEl.textContent = '';
      errorEl.hidden = true;
      input.removeAttribute('aria-invalid');
    }
  }

  function selectVersion(version, options) {
    options = options || {};
    var rec = getRecord(version);
    state.version = version;

    ensureSelectOption(version);
    updateChips(version);
    updateFinder(rec);
    updateHeading(rec);

    var routeContent = $('route-content');
    if (routeContent) {
      routeContent.innerHTML = renderRoute(rec);
    }
    setFormError('');
    syncSelectedRow();

    if (options.scrollToRoute) {
      scrollToElement($('route'));
    }
    if (options.focusHeading) {
      var heading = $('route-heading');
      if (heading) {
        heading.setAttribute('tabindex', '-1');
        try {
          heading.focus({ preventScroll: true });
        } catch (err) {
          try { heading.focus(); } catch (err2) {}
        }
      }
    }
    return rec;
  }

  /* ---------- Version matrix ---------- */

  function filteredRows() {
    var query = String(state.query || '').replace(/^\s+|\s+$/g, '').toLowerCase();
    var out = [];
    for (var i = 0; i < data.rows.length; i++) {
      var rec = data.rows[i];
      if (state.series !== 'all' && rec.series !== state.series) { continue; }
      if (query) {
        var haystack = [
          rec.version,
          rec.matrixPrimary,
          rec.matrixAltText,
          rec.statusLabel,
          rec.statusNote,
          rec.host,
          'goldhen b2.4b19 v2.4b19 2.4b19'
        ].join(' ').toLowerCase();
        if (haystack.indexOf(query) === -1) { continue; }
      }
      out.push(rec);
    }
    return out;
  }

  function matrixRowMarkup(rec) {
    var selected = rec.version === state.version;
    var alts = '';
    var i;
    if (rec.alternatives && rec.alternatives.length) {
      for (i = 0; i < rec.alternatives.length; i++) {
        alts += '<span class="alt-chip" data-kind="' + esc(rec.alternatives[i].kind) + '">' +
          esc(rec.alternatives[i].short) + '</span>';
      }
    } else {
      alts = '<span class="no-alt">None mapped</span>';
    }

    var out = '<tr data-version="' + esc(rec.version) + '"' + (selected ? ' class="is-selected"' : '') + '>';
    out += '<td class="cell-version"><button class="fw-button" type="button" data-fw="' + esc(rec.version) +
      '" aria-pressed="' + (selected ? 'true' : 'false') + '" aria-label="Show the route for firmware ' + esc(rec.version) +
      '"><span>' + esc(rec.version) + '</span><span class="row-go" aria-hidden="true">&rarr;</span></button></td>';
    out += '<td><span class="row-primary" data-type="' + esc(rec.typeKey) + '"><i class="route-dot" aria-hidden="true"></i>' +
      esc(rec.matrixPrimary) + '</span></td>';
    out += '<td><div class="row-alts">' + alts + '</div></td>';
    out += '<td><span class="gh-cell" title="GoldHEN v2.4b19 lists firmware ' + esc(rec.version) +
      ' as supported"><span class="gh-check" aria-hidden="true">&#10003;</span> b2.4b19</span></td>';
    out += '<td><span class="signal-pill" data-status="' + esc(rec.statusKey) + '" title="' + esc(rec.statusNote) + '">' +
      esc(rec.statusLabel) + '</span></td>';
    out += '</tr>';
    return out;
  }

  function renderMatrix() {
    var body = $('matrix-body');
    if (!body) { return; }

    var rows = filteredRows();
    var html = '';
    var i;
    for (i = 0; i < rows.length; i++) {
      html += matrixRowMarkup(rows[i]);
    }
    if (!rows.length) {
      html = '<tr class="empty-row"><td colspan="5"><div class="empty-state">' +
        '<strong>No versions match.</strong>' +
        '<p>Try another version number or switch the series filter.</p>' +
        '<button class="btn btn-small btn-secondary" type="button" data-clear-matrix>Clear filters</button>' +
        '</div></td></tr>';
    }
    body.innerHTML = html;

    var countEl = $('matrix-count');
    if (countEl) {
      countEl.textContent = 'Showing ' + rows.length + ' of ' + data.rows.length + ' versions';
    }
  }

  /* ---------- Detection ---------- */

  function detectAndReport() {
    var version = detectFromUA();
    var banner = $('detect-banner');
    var text = $('detect-text');
    if (!banner || !text) { return null; }

    if (version) {
      var rec = getRecord(version);
      if (rec.typeKey === 'none') {
        banner.setAttribute('data-source', 'unsupported');
        if (version === '14.05') {
          text.textContent = 'PS4 firmware 14.05 detected — no public method is mapped in kyzok v1.';
        } else {
          text.textContent = 'PS4 firmware ' + version + ' detected — outside kyzok v1’s mapped range.';
        }
      } else {
        banner.setAttribute('data-source', 'detected');
        text.textContent = 'PS4 firmware ' + version + ' detected from this browser.';
      }
      selectVersion(version, {});
      return version;
    }

    banner.setAttribute('data-source', 'none');
    text.textContent = 'No PS4 detected in this browser — choose your exact firmware below.';
    return null;
  }

  /* ---------- Matrix filters ---------- */

  function applySeries(series) {
    state.series = series;
    var tabs = doc.querySelectorAll('#series-filters .filter-tab');
    for (var i = 0; i < tabs.length; i++) {
      var active = tabs[i].getAttribute('data-series') === series;
      tabs[i].setAttribute('aria-pressed', active ? 'true' : 'false');
      if (active) {
        addClass(tabs[i], 'is-active');
      } else {
        removeClass(tabs[i], 'is-active');
      }
    }
    renderMatrix();
  }

  function clearFilters() {
    state.query = '';
    state.series = 'all';
    var search = $('matrix-search');
    if (search) { search.value = ''; }
    applySeries('all');
  }

  function bindMatrix() {
    var tabs = doc.querySelectorAll('#series-filters .filter-tab');
    var i;
    for (i = 0; i < tabs.length; i++) {
      tabs[i].addEventListener('click', function () {
        applySeries(this.getAttribute('data-series') || 'all');
      });
    }

    var search = $('matrix-search');
    if (search) {
      search.addEventListener('input', function () {
        state.query = this.value || '';
        renderMatrix();
      });
      search.addEventListener('keydown', function (e) {
        var key = e.key || e.keyCode;
        if (key === 'Escape' || key === 27) {
          if (this.value) {
            this.value = '';
            state.query = '';
            renderMatrix();
          }
        }
      });
    }

    var body = $('matrix-body');
    if (!body) { return; }
    body.addEventListener('click', function (e) {
      var event = e || window.event;
      var target = event.target || event.srcElement;
      var node = target;
      while (node && node !== body) {
        if (node.getAttribute && node.getAttribute('data-clear-matrix') !== null) {
          clearFilters();
          return;
        }
        node = node.parentNode;
      }

      node = target;
      while (node && node !== body && node.nodeName !== 'TR') {
        node = node.parentNode;
      }
      if (node && node !== body && node.getAttribute && node.getAttribute('data-version')) {
        var keyboard = !event.detail;
        selectVersion(node.getAttribute('data-version'), {
          scrollToRoute: true,
          focusHeading: keyboard
        });
      }
    });
  }

  /* ---------- Finder events ---------- */

  function bindFinder() {
    var i;
    var select = $('fw-select');
    if (select) {
      select.addEventListener('change', function () {
        selectVersion(this.value, {});
      });
    }

    var chips = doc.querySelectorAll('.chip[data-fw]');
    for (i = 0; i < chips.length; i++) {
      chips[i].addEventListener('click', function () {
        var fw = this.getAttribute('data-fw');
        if (fw) { selectVersion(fw, {}); }
      });
    }

    var otherInput = $('fw-other');
    var otherForm = $('other-form');
    if (otherForm) {
      otherForm.addEventListener('submit', function (e) {
        if (e && e.preventDefault) { e.preventDefault(); }
        var raw = otherInput ? otherInput.value : '';
        if (!String(raw).replace(/^\s+|\s+$/g, '')) {
          setFormError('Type a firmware version first — for example 12.02 or 14.05.');
          if (otherInput) { try { otherInput.focus(); } catch (err1) {} }
          return;
        }
        var parsed = parseManualVersion(raw);
        if (!parsed) {
          setFormError('Use one or two digits, a dot, then two decimals — for example 9.00 or 14.05.');
          if (otherInput) { try { otherInput.focus(); } catch (err2) {} }
          return;
        }
        if (otherInput) { otherInput.value = ''; }
        selectVersion(parsed, { scrollToRoute: true, focusHeading: true });
      });
    }
    if (otherInput) {
      otherInput.addEventListener('input', function () {
        setFormError('');
      });
    }

    var rescan = $('rescan-btn');
    if (rescan) {
      rescan.addEventListener('click', function () {
        detectAndReport();
      });
    }

    var heroDetect = $('hero-detect');
    if (heroDetect) {
      heroDetect.addEventListener('click', function () {
        detectAndReport();
        scrollToElement($('finder'));
        var delay = prefersReducedMotion() ? 0 : 420;
        window.setTimeout(function () {
          var selectEl = $('fw-select');
          if (selectEl) {
            try { selectEl.focus(); } catch (err3) {}
          }
        }, delay);
      });
    }
  }

  /* ---------- Header + mobile nav ---------- */

  function closeNav() {
    var nav = $('site-nav');
    var toggle = $('nav-toggle');
    if (nav) { removeClass(nav, 'is-open'); }
    if (toggle) { toggle.setAttribute('aria-expanded', 'false'); }
  }

  function bindNav() {
    var nav = $('site-nav');
    var toggle = $('nav-toggle');
    if (toggle && nav) {
      toggle.addEventListener('click', function (e) {
        if (e && e.preventDefault) { e.preventDefault(); }
        if (hasClass(nav, 'is-open')) {
          closeNav();
        } else {
          addClass(nav, 'is-open');
          toggle.setAttribute('aria-expanded', 'true');
        }
      });
    }
    if (nav) {
      var links = nav.getElementsByTagName('a');
      for (var i = 0; i < links.length; i++) {
        links[i].addEventListener('click', function () {
          closeNav();
        });
      }
    }
    doc.addEventListener('keydown', function (e) {
      var key = e.key || e.keyCode;
      if (key === 'Escape' || key === 27) { closeNav(); }
    });
    window.addEventListener('resize', function () {
      var width = window.innerWidth || doc.documentElement.clientWidth || 0;
      if (width > 920) { closeNav(); }
    });
  }

  function updateHeader() {
    var header = $('site-header');
    if (!header) { return; }
    var top = window.pageYOffset || doc.documentElement.scrollTop || doc.body.scrollTop || 0;
    if (top > 10) {
      addClass(header, 'is-scrolled');
    } else {
      removeClass(header, 'is-scrolled');
    }
  }

  function bindHeader() {
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) { return; }
      ticking = true;
      var run = function () {
        updateHeader();
        ticking = false;
      };
      if (window.requestAnimationFrame) {
        window.requestAnimationFrame(run);
      } else {
        window.setTimeout(run, 80);
      }
    });
    updateHeader();
  }

  /* ---------- Init ---------- */

  function init() {
    if (!$('route-content')) { return; }
    bindNav();
    bindHeader();
    bindFinder();
    bindMatrix();
    renderMatrix();
    selectVersion(DEFAULT_VERSION, {});
    detectAndReport();
  }

  window.KYZOK = {
    selectVersion: selectVersion,
    getRecord: getRecord,
    detectFromUA: detectFromUA,
    renderMatrix: renderMatrix,
    getState: function () {
      return { version: state.version, series: state.series, query: state.query };
    }
  };

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
