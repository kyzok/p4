# kyzok patches to the vendored WebKitty snapshot

kyzok v1 vendors a local snapshot of [ArabPixel/WebKitty](https://github.com/ArabPixel/WebKitty)
taken at commit `2d6d92a` ("Fix linux for 14.04 & cache optimization"), December 17, 2026.
WebKitty is licensed **AGPL-3.0**; its original license text is kept unchanged in
`LICENSE-WebKitty`.

The snapshot was flattened and pruned so the activation page can run the real
exploit chain on the same page:

* `webkitty/includes/` and `webkitty/src/` were moved to `includes/` and `src/`.
  `webkitty/index.html` was superseded by the merged `index.html`.
* Only the three shipped default chains remain: `src/psfree-lapse/bundle.js`
  (9.00–9.60), `src/wobkot/` (10.00–14.02) and `src/slopkit-blackpool/`
  (14.04). Unused chains, alternate languages, the payload catalog files,
  WebKitty's UI popups, and the per-firmware `cache.html` / AppCache iframe flow
  were removed. `guide.html` and the kyzok assets are original to kyzok.
* Only the payloads those chains use are kept: `includes/payloads/HEN/goldhen_v2.4b19.bin`,
  `includes/payloads/Bins/elfldr.bin`, `includes/payloads/Bins/elfldr.elf` and
  `src/kpatches/1404.bin`.

The runtime patches below make the WebKitty scripts safe behind kyzok's hidden
runtime wrapper (`#webkitty-runtime` inside `index.html`) and replace WebKitty's
redirect/cache flow with kyzok's single-page activation.

## 1. `index.html` and `assets/js/mod.js` — merged same-page activation

`index.html` now contains the kyzok activation card plus a hidden
`#webkitty-runtime` wrapper that carries the runtime DOM nodes the scripts look
up. Upstream WebKitty's remote meta tags, analytics/XHR snippet, remote styles
and per-firmware cache wrapper are gone; the page uses only local kyzok assets
and `kyzok.manifest`.

`assets/js/mod.js` is plain ES5. Pressing **Activate** on a supported PS4:

1. writes `language=en`, `jailbreakFlavor=GoldHEN`, `GHVer=GHv2.4b19`,
   `exploitChain=<1|11|13>`, `autoJb=false`, `autoJbRetry=true`, `autoJbTimer=0`,
   `reloadAfterJb=false`, `bareboneJB=false`, `advancedPayloads=false`;
2. removes stale `kyzokOneShot` and session keys (`kyzokResume`,
   `kyzokProgress`, `kyzokResumed`, `kyzokAttempt`, `autoJbRetry`, `autoJb`,
   `payload_path`, `testMode`, `jailbreakNow`, `binloader`, `kyzokActivated`,
   `kyzokLaunch`, `jb1352-read-retry`), then sets `sessionStorage.kyzokLaunch=1`;
3. syncs the runtime globals (`user.currentJbFlavor='GoldHEN'`,
   `user.exploitChain=<id>`, `user.ps4Fw=<version>`, `window.ps4Fw=<version>`,
   `user.bareboneJB=false`, `user.blockJailbreak=false`, `user.ip=127.0.0.1`,
   `user.currentLanguage='en'`, `user.clearLog=true`);
4. calls the real `jailbreak()` directly — no redirect, no reload;
5. shows the separate activation progress panel while the chain runs (see
   section 9). `location.reload()` in `mod.js` is used only by the **Try again**
   button after a failure.

Desktop browsers, unsupported firmware and unreadable firmware stay blocked even
with `?test=1` (`devMode` only affects the badge and diagnostics). The runtime
dispatch then chooses `./includes/payloads/HEN/goldhen_v2.4b19.bin` and the
default chain for the detected firmware.

## 2. `includes/js/utilities.js` — PS4 shims, log hook and same-page success hook

PS4 WebKit compatibility shims for the raw upstream chains:

* a minimal `fetch` shim over `XMLHttpRequest` (used by Slopkit's loader);
* `Element.prototype.append` and `Element.prototype.remove` polyfills (PSFree's
  carrier setup and Wobkot's logger);
* `getScript()` / `loadScript()` timeouts and error propagation for the Slopkit
  loader, with failures reported to `KYZOK_MOD.onRuntimeError()` through
  `kyzokRuntimeFail()`.

`log()` no longer redeclares `consoleEl` and falls back to `#console`. Each log
line is also forwarded to `KYZOK_MOD.onRuntimeLog()` for the activation progress
tracker. `jailbreakSuccess()` reports success to the kyzok activation card
instead of redirecting:

```js
if (storage.session.getString('kyzokLaunch', '') === '1') {
    storage.session.remove('kyzokLaunch');
    window.KYZOK_MOD.onRuntimeSuccess(statusMessage || '');
} else if (getReloadAfterJbValue() && !isBinLoader) {
    setTimeout(function () { window.location.href = mainPage; }, 5000);
}
```

The card changes to **Activated** / `GoldHEN v2.4b19 is loaded.` at `100%` in
place. `kyzokLaunch`, `autoJbRetry`, `payload_path`, `binloader` and
`jailbreakNow` are cleared as before. A tab that was not launched from kyzok's
button keeps WebKitty's original reload-after-jailbreak branch.

## 3. `includes/js/autoJbRetry.js` — no auto-run on a fresh visit

Persistent `autoJb=true` must never start a run by itself. `autoJailbreak()` now
clears any stale `kyzokOneShot=1` flag (`autoJb` back to `false`) and starts the
retry timer only when the current tab session already has
`sessionStorage.autoJbRetry === true` (set by `jailbreak()` before a reload, such
as the 14.04 read-phase retry) or when a short-lived `jailbreakNow` flag is set.
On kyzok, `claimResume()` adds a stricter gate: a reload only resumes when
`kyzokLaunch === '1'`, `autoJbRetry === 'true'`, `kyzokResume === '1'` (written by
Slopkit's `retryBenign()` right before `location.reload()`), and no chain is
already active (`window.__kyzokJbActive !== true`). Both the `timer <= 0` branch
and the interval-completion branch check `__kyzokResumed` / `claimResume()` and
refuse to start while a chain is active, so a retry reload cannot race the user
or double-start. `#autoJbTimerText` accesses are guarded because the merged page
hides the WebKitty timer label. The 14.04 `location.reload()` retry path is
preserved.

## 4. `includes/js/cache.js` — removed the cache.html redirect

Upstream redirected PS4 visitors without AppCache to `./cache.html` /
`iframe_cache.js` to build a per-firmware cache. That flow is gone; kyzok keeps
only `terminateCache()` for unsupported firmware over HTTPS. `index.html` uses
`kyzok.manifest`, which caches the merged shell, and shows cache progress on the
same page instead of redirecting to a cache page (see section 8).

## 5. `includes/js/checkFw.js`, `HENs.js`, `language.js`, `design.js`, `events.js`, `payloadsHandler.js` — guarded merged UI

All runtime UI lookups that are not part of the hidden runtime wrapper are
null-guarded so the scripts run without WebKitty's settings/about/theme panels:

* `checkFw.js`: guards `#PS4FW`, local-server controls, timer and payloads panel.
* `HENs.js`: only `GHv2.4b19` is listed in `GOLDHEN_VERSIONS`; HEN label toggles
  are guarded.
* `language.js`: guards the hidden `#PS4FW` status update.
* `design.js`: rewritten for the missing theme CSS/radios; only updates the
  `theme`/`color` storage keys, radios and the hidden runtime nodes when present.
* `events.js`: rewritten with guarded listeners; the hidden Update Cache button
  reloads the page instead of redirecting to `cache.html`; popup toggles are
  no-ops if their nodes are absent.
* `payloadsHandler.js`: fan-threshold overlay lookup and empty payload catalog
  (`renderPayloads` returns early for an empty list) are safe.
* `payloadsList.js`: the third-party payload catalog was removed
  (`payloadsList = []`); only the chain archives listed above ship.

## 6. `includes/js/initial.js` and `firmware.js` — kyzok title and shipped chains

* `initial.js`: `projectName` is `"kyzok v1 — PS4 Activation"`.
* `firmware.js`: `FIRMWARE_RANGES` lists only the three shipped chains with
  their firmware ranges (PSFree Lapse Bundle 7.00–9.60 with preference 8.00–9.60,
  Wobkot Afterglow 9.00–14.02 with preference 10.00–14.02, Slopkit Blackpool
  14.04). `getChainLabel()` uses an ES5 loop instead of `Array.find((...) => ...)`.
  The unused `getCachePage()` helper was removed.

## 7. `includes/js/jailbreak-legacy.js` — 14.04 handler for older browsers

Upstream's Babel/regenerator build for older PS4 browsers lacked the
`slopkitBackpool()` function that `jailbreak.js` already had. The same handler
and `EXPLOIT_HANDLERS[EXPLOIT_CHAINS.SLOPKIT_BLACKPOOL] = slopkitBackpool` entry
were added. It loads `src/slopkit-blackpool/main.js` and
`src/slopkit-blackpool/js/jb.js`, matching the modern loader.

## 8. `kyzok.manifest` and `sw.js` — merged offline shell

The AppCache manifest and Service Worker cache the merged page, the runtime
scripts, the three chain source folders and the kept payload binaries, with a
bumped version (`# kyzok-shell-6`, `CACHE_NAME='kyzok-v1-shell-6'`). Fragments
and query strings are ignored when matching cached URLs so an offline reload of
`/?test=1` or `/#activated` still resolves to the cached page. Requests outside
the shell list (for example `guide.html`) are left untouched.

### 8.1 In-page offline cache counter (`index.html`, `mod.css`, `mod.js`)

Upstream's per-firmware `cache.html` / iframe redirect is replaced by an inline
ES5 watcher in `<head>` that runs before the body is parsed:

* It exposes `window.__kyzokCache` (`state`: `loading` / `ready` / `error`,
  `percent`, `message`, `onChange`) and listens to `applicationCache` events
  `checking`, `downloading`, `progress`, `cached`, `noupdate`, `updateready`,
  `error` and `obsolete`.
* On a PS4 first visit (`applicationCache.status` is not IDLE/UPDATEREADY and
  `navigator.onLine` is not false) it adds `.kyzok-caching` to `<html>`. CSS
  hides `#activation-screen` and shows `#cache-screen`: a progress bar, a large
  percent counter, and `Caching files X / Y` status from the `progress` event
  (`loaded` / `total`, file counts). `cached` or `noupdate` finishes at `100%` /
  `Offline cache ready.`; `updateready` calls `swapCache()` first.
* `downloading` and `progress` switch to the loader from any previous state, so
  an already cached page that finds a newer manifest shows the same counter
  during the update and returns to **Activate** on `updateready`.
* When finished (or after a timeout/error) `.kyzok-caching` is removed and the
  normal activation screen appears. On an error the note explains that the
  offline cache is unavailable and activation can continue online. An already
  cached PS4 visit (`IDLE`) and a load with `navigator.onLine === false` skip the
  loader. A 500 ms status poll catches the case where the cache is already IDLE
  even though the head saw `UNCACHED`.
* `mod.js` mirrors the state into `KYZOK_MOD.getState()` (`cacheState`,
  `cachePercent`, `cacheMessage`), refuses to start while the cache is still
  loading, and renders the same state into the DOM. The loader never blocks
  activation once the cache is ready or has failed.

## 9. Activation progress counter, failure handling and single-run guard

`#activation-progress.act-progress` is a second, independent UI panel below the
Activate button (`index.html`, `mod.css`, `mod.js`). It is not part of the cache
loader (`#cache-screen`): it is hidden while idle and appears only while a chain
is activating, after activation, or after a failure. `KYZOK_MOD.getState()`
exposes `status` (`idle` / `activating` / `activated` / `failed`), `percent`,
`stage`, `detail`, `attempt`, `resume`, `error` alongside the separate
`cacheState` / `cachePercent` fields.

* **Milestones (`PROGRESS_RULES`):** the engine consumes log text from three
  authentic sinks: `KYZOK_MOD.onRuntimeLog()` (called by utility `log()`),
  polling of `#console` (PSFree span lines, Wobkot `[+]`/`[-]`/`[*]` text,
  Slopkit `JB*` tags) and polling of the hidden `#state` element (`step N/7`,
  `bad` class). Each chain has its own milestones: PSFree + Lapse 10–96%,
  Wobkot + Afterglow 10–95%, Slopkit 14.04 `INIT-1404` 10% / `FW 14.04` /
  `FW-KTABLE` 12% / `ATTEMPT-START` 13% / `ADDROF-CARRIER-DONE` 14% /
  `step N/7` or `JBN-RUN` 15–92% / `JB-DONE` 96%. The highest matching rule
  wins, updates are monotonic and `advance()` persists
  `kyzokProgress = percent\nstage\ndetail` in `sessionStorage`. The percent is
  capped at `97%` until the real `jailbreakSuccess()` calls
  `KYZOK_MOD.onRuntimeSuccess()` (which sets `100%` / `Activated`). The utility's
  initial `Loading:` line gives 3%, the payload-path line 90%.
* **Failures:** fatal PSFree/Wobkot messages and `[-] ...` lines (except
  `[-] Unable to cleanup`), `HTTP 4xx/5xx`, `JB\d+-FETCH-FAILED`, `JB-FAILED`,
  `AUTO-RETRY-GIVEUP`, `STAGE-THREW`, Slopkit `#state.bad`, Slopkit's
  `finishUI(false)` / `loaderError()` hooks, and the page's global `error` and
  `unhandledrejection` listeners call `KYZOK_MOD.onRuntimeError()` /
  `failActivation()`. The panel turns red at the stopped percent (`Stopped`),
  the note shows the reason and the button becomes **Try again**. A failure
  clears `window.__kyzokJbActive` and every per-tab run key.
* **Watchdogs:** a start timeout (90 s without a stage beyond the initial
  `Loading:` line) and a stall timeout (180 s without new log activity) fail a
  silently hung chain. Both are configurable for tests through
  `KYZOK_MOD.configure({ pollMs, startTimeoutMs, stallTimeoutMs })`.
* **Resume:** Slopkit's `retryBenign()` (`src/slopkit-blackpool/js/jb.js`) writes
  `sessionStorage.kyzokResume='1'` immediately before its `location.reload()` when
  `window.KYZOK_MOD` is present. On the next load `claimResume()` consumes the
  marker, restores and clamps the persisted `kyzokProgress` (0–97), bumps
  `kyzokAttempt` and resumes `activating` without a click. Orphan
  `kyzokLaunch` / `kyzokProgress` / `kyzokResume` markers without the matching
  pair are cleared and never auto-run.
* **Try again / retry:** `retryActivation()` clears `kyzokLaunch`,
  `kyzokResume`, `kyzokProgress`, `kyzokResumed`, `kyzokAttempt`,
  `kyzokActivated`, `autoJbRetry`, `autoJb`, `payload_path`, `testMode`,
  `jailbreakNow`, `binloader`, `jb1352-read-retry`, releases the single-run
  guard and reloads the page; `location.reload()` in `mod.js` is used only here.
* **Single-run guard:** `includes/js/jailbreak.js` and
  `includes/js/jailbreak-legacy.js` set `window.__kyzokJbActive=true` and return
  immediately if a chain is already active. `jailbreakSuccess()` and
  `failActivation()` release it.
* **Chain hooks:** `src/slopkit-blackpool/js/jb.js` reports `finishUI(false)` to
  `KYZOK_MOD.onRuntimeError()`; `src/slopkit-blackpool/main.js` null-guards the
  missing `#msg` in `loaderError()` and reports loader errors; `src/wobkot/main.js`
  falls back to `appendChild(document.createTextNode(line))` when
  `Element.append` is missing.

## Not changed

* No exploit, kernel patch or payload binary was edited. `goldhen_v2.4b19.bin`
  and the chain sources are byte-for-byte upstream apart from the kyzok hooks
  listed above (same-page success/error/log reporting, resume marker, single-run
  guard, loader/logger null-safety).
* 14.04 `H1_SAFE` handling was intentionally left untouched; the kyzok progress
  and failure logic only observes the chain's own logs and does not change its
  kernel stage.
* kyzok does not include the native `1404hen` Python server or its `/jb`, `/cmd`
  or `/send` endpoints. `kyzok/server.py` is read-only static hosting plus a
  `GET /__kyzok/ping` marker; every `POST` is answered with `405`.
