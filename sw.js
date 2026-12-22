/* kyzok v1 — offline shell cache for modern browsers.
   The PS4 browser does not support Service Workers; there the AppCache
   manifest (kyzok.manifest) keeps the merged activation page and its runtime
   files available offline. Everything not listed in SHELL is left untouched. */
var CACHE_NAME = 'kyzok-v1-shell-6';
var SHELL = [
  './',
  'index.html',
  'assets/css/mod.css',
  'assets/js/mod.js',
  'assets/img/favicon.svg',
  'includes/js/storage.js',
  'includes/js/testMode.js',
  'includes/js/firmware.js',
  'includes/js/utilities.js',
  'includes/js/HENs.js',
  'includes/js/checkFw.js',
  'includes/js/jailbreak.js',
  'includes/js/jailbreak-legacy.js',
  'includes/js/initial.js',
  'includes/js/cache.js',
  'includes/js/deliverPayload.js',
  'includes/js/payloadsList.js',
  'includes/js/design.js',
  'includes/js/language.js',
  'includes/js/languages/en.js',
  'includes/js/autoJbRetry.js',
  'includes/js/events.js',
  'includes/js/payloadsHandler.js',
  'includes/payloads/HEN/goldhen_v2.4b19.bin',
  'includes/payloads/Bins/elfldr.bin',
  'includes/payloads/Bins/elfldr.elf',
  'src/psfree-lapse/bundle.js',
  'src/wobkot/main.js',
  'src/wobkot/misc.js',
  'src/wobkot/thread.js',
  'src/wobkot/worker.js',
  'src/wobkot/userland.js',
  'src/wobkot/kernel.js',
  'src/wobkot/lapse.js',
  'src/wobkot/ps4/impl.js',
  'src/wobkot/ps4/afterglow.js',
  'src/slopkit-blackpool/main.js',
  'src/slopkit-blackpool/js/core.js',
  'src/slopkit-blackpool/js/int64.js',
  'src/slopkit-blackpool/js/jb.js',
  'src/slopkit-blackpool/js/mem.js',
  'src/slopkit-blackpool/js/ps4_offsets.js',
  'src/slopkit-blackpool/js/rpc_worker.js',
  'src/slopkit-blackpool/js/chain_afunix.js',
  'src/slopkit-blackpool/js/stages/01_fire_bh.js',
  'src/slopkit-blackpool/js/stages/02_hen_def.js',
  'src/kpatches/1404.bin'
];

function shellUrls() {
  var base = new URL('./', self.location.href).href;
  var list = [];
  for (var i = 0; i < SHELL.length; i++) {
    list.push(new URL(SHELL[i], base).href);
  }
  return list;
}

/* Fragments and query strings are not part of the cached resource. Match on
   the URL without them so an offline reload of /?test=1 or /#activated still
   gets the cached merged page. */
function withoutHash(url) {
  var i = url.indexOf('#');
  if (i !== -1) { url = url.slice(0, i); }
  i = url.indexOf('?');
  if (i !== -1) { url = url.slice(0, i); }
  return url;
}

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(shellUrls());
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      var pending = [];
      for (var i = 0; i < keys.length; i++) {
        if (keys[i] !== CACHE_NAME) {
          pending.push(caches.delete(keys[i]));
        }
      }
      return Promise.all(pending);
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  var request = event.request;
  if (!request || request.method !== 'GET') { return; }

  var requestUrl = withoutHash(request.url);
  var list = shellUrls();
  var hit = false;
  for (var i = 0; i < list.length; i++) {
    if (requestUrl === list[i]) { hit = true; break; }
  }
  if (!hit) { return; }

  event.respondWith(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.match(requestUrl).then(function (cached) {
        if (cached) { return cached; }
        return fetch(request);
      });
    })
  );
});
