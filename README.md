# kyzok v1 — one-button PS4 activation (firmware 9.00–14.04, GoldHEN v2.4b19)

kyzok v1 is a lightweight, static, English-only PS4 activation page and mod host.
Open the page in the PS4 browser and press **Activate**. The page detects the
firmware from the browser, writes the launch settings the vendored WebKitty
runtime expects, and runs the matching exploit chain **on the same page** with
no redirect and no reload. Every supported version loads **GoldHEN v2.4b19** by
default.

The supported firmware versions (27 total) are: **9.00, 9.03, 9.04, 9.50, 9.51,
9.60, 10.00, 10.01, 10.50, 10.70, 10.71, 11.00, 11.02, 11.50, 11.52, 12.00, 12.02,
12.50, 12.52, 13.00, 13.02, 13.04, 13.50, 13.52, 14.00, 14.02, 14.04**. Anything
else (for example 14.05, 10.02 or 7.55) is shown as unsupported and cannot launch.

> **Educational / owned-console project.** This repository hosts no piracy content.
> It is not affiliated with or endorsed by Sony Interactive Entertainment, GoldHEN,
> WebKitty, 1404hen or any host maintainer. Stay off PSN while a console is
> jailbroken.

## What the activation page does

The visible page is deliberately minimal: a kyzok logo with a `v1` badge, one
button, one status line, and a **Special thanks to the developers** footer. It
uses system fonts only and loads one local stylesheet (plus the vendored runtime
scripts behind a hidden wrapper).

| State | Button | Note |
| --- | --- | --- |
| First PS4 visit (offline cache not stored yet) | — (loader) | Shows a progress bar and percent counter (`0%` → `100%`) while AppCache downloads the files. The activation screen appears when the cache is ready. |
| Opened on a PC / non-PS4 browser | Disabled, muted — `Activate` | Tells you to open the page in the PS4 browser. |
| Unsupported or unreadable PS4 firmware | Disabled, muted — `Activate` | Explains that the firmware is not supported. Never writes storage or launches. |
| Supported PS4 firmware | Enabled — `Activate` | Shows `PS4 firmware <version> · GoldHEN v2.4b19`. |
| Pressed | Disabled, blue — `Activating...` | Writes launch keys, syncs runtime globals and calls the real `jailbreak()` on this page. A separate **activation progress** panel appears below the button with the current stage, a percent counter and a progress bar. |
| Chain is running | Blue — `Activating...` | The activation counter climbs stage by stage from the chain's own log lines (it never goes backwards and is capped at `97%` until the real `jailbreakSuccess()` runs). The note stays `Running the exploit chain. Keep this page open.` |
| Chain reports success | Disabled, green — `Activated` | The activation counter reaches `100%` (`Activated`) and the note shows `GoldHEN v2.4b19 is loaded.` Reloading returns to `Activate`. |
| Chain error / timeout / stall | Enabled, red — `Try again` | The progress panel turns red at the stopped percent (`Stopped`) and shows the error or timeout reason. **Try again** clears every per-tab run key and reloads to a clean `Activate`. |

Pressing **Activate** writes WebKitty's `localStorage` keys on this origin:
`language=en`, `jailbreakFlavor=GoldHEN`, `GHVer=GHv2.4b19`, `exploitChain=<id>`,
`autoJb=false`, `autoJbRetry=true`, `autoJbTimer=0`, `reloadAfterJb=false`,
`bareboneJB=false`, `advancedPayloads=false`. It removes the stale
`kyzokOneShot` key and clears leftover session keys (`kyzokResume`,
`kyzokProgress`, `kyzokResumed`, `kyzokAttempt`, `autoJbRetry`, `autoJb`,
`payload_path`, `testMode`, `jailbreakNow`, `binloader`, `kyzokActivated`,
`kyzokLaunch`, `jb1352-read-retry`), then sets `sessionStorage.kyzokLaunch=1`.

When the real chain finishes, `jailbreakSuccess()` calls
`KYZOK_MOD.onRuntimeSuccess()` and the activation card flips to **Activated** at
`100%` in place. Persistent `autoJb=true` never auto-runs on a later visit; only
the in-session `autoJbRetry` flag plus the chain's explicit `kyzokResume` marker
resumes a run after a reload (used by the 14.04 read-phase retry).

### Activation progress counter (separate from the cache loader)

The offline cache loader (`#cache-screen`, `html.kyzok-caching`) and the
activation counter (`#activation-progress`, `.act-progress`) are completely
separate screens and states. The cache loader only runs while AppCache fills;
the activation counter is hidden while idle and appears only after **Activate**
is pressed.

* It reads the vendored chain's own log output: the utility `log()` hook,
  `#console` polling (PSFree's spans, Wobkot's `[+]`/`[-]`/`[*]` lines, Slopkit's
  `JB*` tags) and the hidden `#state` text (`step N/7`). Each chain has its own
  milestone table (PSFree + Lapse stages, Wobkot + Afterglow stages, Slopkit
  `INIT-1404` / `FW 14.04` / `ADDROF-CARRIER-DONE` / `step 1/7` → `step 7/7` /
  `JB-DONE`). The highest matching milestone wins and the percent is monotonic.
* `97%` is the maximum until the real `jailbreakSuccess()` runs. A `JB-DONE` or
  `state ok` line alone never shows `100%` or `Activated`.
* Failures from the chain (fatal PSFree/Wobkot lines, Slopkit `#state.bad`,
  `JB-FAILED`, `AUTO-RETRY-GIVEUP`, `STAGE-THREW`, loader/fetch errors), thrown
  errors and unhandled rejections flip the card to red **Try again** with the
  stopped percent and the reason. A start watchdog (90 s with no stage beyond the
  initial loading line) and a stall watchdog (180 s with no new log activity)
  catch a chain that hangs silently. Benign Wobkot `[-] Unable to cleanup` lines
  are ignored.
* A Slopkit 14.04 reload retry writes `sessionStorage.kyzokResume=1` right before
  `location.reload()`; `mod.js` claims that marker on the next load, restores the
  persisted percent/stage from `sessionStorage.kyzokProgress`, increments the
  attempt count and resumes the same run once. Any orphan launch/progress markers
  without the resume marker are cleared to idle and never auto-run.
* A single-run guard (`window.__kyzokJbActive`) stops double clicks or extra
  `jailbreak()` calls while a chain is already running.

## Pages and files

| Path | Purpose |
| --- | --- |
| `index.html` | Merged activation page + hidden `#webkitty-runtime` wrapper. No external resources. |
| `assets/css/mod.css` | PS4-browser-safe styles: prefixed flexbox, no custom properties, no grid/gap/calc/sticky, `.hidden` helper. |
| `assets/js/mod.js` | ES5-only activation logic (no arrows, `let`/`const`, template literals, `fetch`, etc.). Calls `jailbreak()` directly and runs the activation progress/failure/resume engine. |
| `includes/js/` | Vendored WebKitty runtime scripts (flattened, pruned, patched) and `languages/en.js`. |
| `includes/payloads/` | `HEN/goldhen_v2.4b19.bin`, `Bins/elfldr.bin`, `Bins/elfldr.elf`. |
| `src/` | Shipped chain sources: `psfree-lapse/bundle.js`, `wobkot/**`, `slopkit-blackpool/**`, `kpatches/1404.bin`. |
| `kyzok.manifest` | AppCache manifest for the merged shell and runtime files (offline PS4). |
| `sw.js` | Optional Service Worker for modern browsers; caches the same shell list. |
| `assets/img/favicon.svg` | Inline-style kyzok “K” favicon. |
| `guide.html` | Reference field guide / catalog of public PS4 routes (browser chains, PPPwn, BD-JB disc, 14.04 HEN) with sources. It does not launch chains. |
| `server.py` | Optional local LAN host (Python 3 standard library only). |
| `KYZOK-PATCHES.md` | Exact list of the kyzok changes to the WebKitty snapshot. |
| `LICENSE-WebKitty` | Upstream WebKitty AGPL-3.0 license text, kept unchanged. |
| `assets/` | Activation assets plus the guide's CSS/JS/data and local fonts. |
| `.nojekyll` | Tells GitHub Pages to publish the files as-is. |

## Hosted chains

| Firmware | Default chain | Source |
| --- | --- | --- |
| 9.00–9.60 | PSFree Lapse Bundle (1) | `src/psfree-lapse/bundle.js` |
| 10.00–14.02 | Wobkot Afterglow (11) | `src/wobkot/` |
| 14.04 | Slopkit Blackpool (13) | `src/slopkit-blackpool/` + `src/kpatches/1404.bin` |

Only these three chains are bundled; unsupported alternates were removed. 14.04
is WebKitty's packaging of the 1404hen chain. The original 1404hen server project
is covered in `guide.html`; it is not vendored here.

## Offline caching

The merged shell and runtime files are cached so the page can be reopened or a
reload retry can finish without the network:

* **PS4 browser — AppCache:** `index.html` uses `<html lang="en" manifest="kyzok.manifest">`.
  The manifest lists `./`, `index.html`, `assets/css/mod.css`, `assets/js/mod.js`,
  the favicon, `includes/js/*`, `includes/payloads/*`, the three `src/` chain
  folders and `src/kpatches/1404.bin`, with `NETWORK: *` for everything else.
  An inline watcher in `<head>` listens to `applicationCache` `checking`,
  `downloading`, `progress`, `cached`, `noupdate`, `updateready`, `error` and
  `obsolete`. On the first online PS4 visit the page shows a **Loading offline
  cache** screen with a progress bar, percent counter and `Caching files X / Y`
  status; **Activate** only appears when the cache is ready (`100%`). Later
  offline visits open straight on **Activate**. If a cached visit finds a newer
  manifest, the same counter appears while the update downloads, then
  `swapCache()` activates it and **Activate** returns. If caching fails, the page
  says the offline cache is unavailable and still lets you activate online. If
  the console is already offline when the page opens (`navigator.onLine === false`),
  **Activate** is shown immediately with no loader.
* **Modern browsers — Service Worker:** `assets/js/mod.js` registers `sw.js` when
  available. The worker caches the same shell URLs and answers only exact shell
  requests from the cache. Fragments and query strings are ignored for matching,
  so an offline reload of `/#activated` or `/?test=1` still gets the cached page.
  All other requests (for example `guide.html`) are left untouched. Registration
  failures are ignored, and the AppCache manifest remains the offline path where
  Service Workers are unavailable.

The **first visit must be online** so the browser can fill the cache. Wait for
the counter on the PS4 to reach `100%` / `Offline cache ready.` and the
**Activate** button to appear before disconnecting the console or stopping the
server. If you change any file in the shell, bump both the `# kyzok-shell-N`
comment in `kyzok.manifest` and `CACHE_NAME` in `sw.js`.

## Option A — GitHub Pages (static hosting)

1. Create a repository on GitHub (for example `king222`) and upload the **contents
   of this folder** to the repository root. `index.html` must sit at the root.
2. In the repository: **Settings → Pages → Build and deployment → Deploy from a
   branch → `main` / `(root)` → Save**.
3. Open `https://<your-user>.github.io/<repo>/` in the PS4 browser. The reference
   guide is at `https://<your-user>.github.io/<repo>/guide.html`.

Notes for GitHub Pages:

* Every path in the site is relative, so project pages under
  `https://<user>.github.io/<repo>/` work without changes; the manifest and Service
  Worker scope follow the project subpath.
* GitHub Pages serves `.manifest` files as `text/cache-manifest`. Hosting is over
  HTTPS, so the Service Worker path is also available in desktop/modern browsers.
* Visit the page online once before relying on offline reuse.
* This folder has 62 files, well under GitHub's 100-file web uploader limit
  per drag-and-drop; for later updates, GitHub Desktop or git is easier.

## Option B — Local LAN host (recommended for real console runs)

On a PC on the same trusted local network:

```powershell
python server.py              # binds 0.0.0.0:8088 and prints the LAN URL
python server.py --port 9000  # another port
python server.py --local-only # 127.0.0.1 only (a PS4 cannot reach this)
```

Open the printed `http://<PC-LAN-IP>:8088/` in the PS4 browser and press
**Activate**.

`server.py` is read-only static hosting. It sets PS4-sensitive MIME types
(`.manifest` → `text/cache-manifest`, `.js`/`.mjs` → `text/javascript`, `.bin` →
`application/octet-stream`), sends `Cache-Control: no-cache`, answers
`GET /__kyzok/ping` with a small JSON marker, and returns `405` to every `POST`.
The activation page itself does not call the ping endpoint; the marker remains for
troubleshooting.

Do not open `index.html` directly via `file://`; use the local server or GitHub
Pages. A desktop browser can load the activation page, but it stays blocked (by
design) because it is not the PS4 browser, even in `?test=1` mode.

## Safety

* Use only on a console you own, for educational and preservation purposes. Do not
  use it to pirate or distribute copyrighted material.
* **Keep the PS4 off PSN while it is jailbroken.** Do not sign in to PSN.
* The jailbreak is **not permanent** — a reboot removes it. A failed attempt can
  kernel panic or freeze the console; close games and save progress first.
* **14.04:** one run per cold boot. Do not refresh or press Back while the chain is
  running. Cold boot between failed attempts. A screen blink or the page closing at
  the final stage is HEN restarting the shell.
* Run the local host only on a **trusted LAN**: any device that can reach it can
  load the host pages and payloads.
* Antivirals, browser updates or changed network conditions on the console can
  change reliability; there is no guaranteed success rate.

## Uploading with git

```bash
cd king222
git init
git add -A
git commit -m "kyzok v1: same-page PS4 activation (9.00-14.04, GoldHEN v2.4b19)"
git branch -M main
git remote add origin https://github.com/<your-user>/<repo>.git
git push -u origin main
```

With **GitHub Desktop**: *File → Add local repository* and pick this folder, commit
if asked, then *Publish repository*.

## Credits and licenses

* **kyzok** activation page and patch notes: this project. UI and activation script
  are dependency-free static HTML/CSS/ES5.
* **WebKitty** by ArabPixel — <https://github.com/ArabPixel/WebKitty>, licensed
  **AGPL-3.0**. This repository vendors a snapshot taken at commit `2d6d92a`
  (December 17, 2026), flattened under `includes/` and `src/`. The upstream license
  is kept in `LICENSE-WebKitty`. kyzok's changes are documented in
  `KYZOK-PATCHES.md`; no exploit, kernel patch or payload binary was edited. If you
  publish a modified WebKitty copy, keep the license and corresponding source
  available as AGPL-3.0 requires.
* **GoldHEN** by SiSTRo and contributors. The bundled binary is the one from the
  WebKitty snapshot (`includes/payloads/HEN/goldhen_v2.4b19.bin`).
* Chain authors and projects credited on the page and in the guide: PSFree-Lapse
  (Al-Azif), Afterglow and Wobkot (well0nez, ufm42), Slopkit and Relapse (Raw Game),
  and the 14.04 chain from SaudiDos's 1404hen.
* The guide page references external community projects (PPPwn, BD-JB, 1404hen hosts,
  status trackers). Those links open in a new tab; their projects keep their own
  licenses and credits.

## Verification status

Verified against the live local server on December 22, 2026 in desktop Chrome
with simulated PS4 User-Agents and a fake `applicationCache` object:

* 42/42 browser-flow checks (all 27 firmware UAs, blocked desktop/unsupported
  UAs, same-page activation and success hook on 9.00/10.00/14.04, launch keys,
  no auto-run after reload, 14.04 read-phase retry, legacy loader path).
* 32/32 activation progress checks (PSFree, Wobkot and Slopkit milestone ladders,
  monotonic `97%` cap, `100%`/`Activated` only on real `jailbreakSuccess()`,
  direct `#console` and `#state` sinks, benign vs fatal `[-]` lines, thrown
  errors and unhandled rejections, start/stall watchdogs, double-click and
  direct `jailbreak()` single-run guard, safe-reload resume with persisted
  stage, orphan/stale marker cleanup, desktop blocking, and **Try again**
  clearing session keys back to idle).
* 13/13 AppCache loading-screen checks (first-visit loader 0-100%, progress with
  and without total, `cached`/`noupdate`/`updateready`/`error`, background
  update loader, status poll, offline load, desktop and no-AppCache fallbacks).
* 37/37 static/HTTP checks (ES5/PS4-safe asset scans, activation progress engine
  markers, manifest and Service Worker parity, all cached entries 200 and
  intact, pruned paths 404).
* 5/5 Service Worker offline checks; 3/3 layout/guide checks (320-1440 px).
* `node --check` passes on `assets/js/mod.js`, `sw.js` and all edited runtime
  files (`utilities.js`, `jailbreak.js`, `jailbreak-legacy.js`, `autoJbRetry.js`,
  `src/slopkit-blackpool/main.js`, `src/slopkit-blackpool/js/jb.js`,
  `src/wobkot/main.js`).
* A headless non-PS4 probe of the unstubbed 9.00, 11.00 and 14.04 chains
  confirms the activation UI shows the running stages and, where the chain
  cannot run on a PC, surfaces the chain's own failure as red **Try again**
  instead of hanging or faking success.

Real exploit execution, GoldHEN loading and the PS4 browser's native AppCache
still require a PS4 on a supported firmware and cannot be verified on a PC.
