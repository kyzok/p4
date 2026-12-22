/* kyzok patch: the per-firmware cache.html / iframe AppCache download flow was
   removed. The merged page uses kyzok.manifest, so cache.js only keeps the
   helper that aborts an in-flight AppCache update when CheckFW sees an
   unsupported firmware over HTTPS. */

// Used if terminating cache process early
function terminateCache() {
    if (window.applicationCache) {
        // Status 3 is 'downloading', Status 1 is 'checking'
        if (window.applicationCache.status === 3 || window.applicationCache.status === 1) {
            console.log("Terminating cache process to save memory...");
            window.applicationCache.abort();
            var appTitle = (typeof projectName !== 'undefined') ? projectName : "kyzok v1";
            document.title = appTitle;
            window.applicationCache.removeEventListener("progress", null);
            window.applicationCache.oncached = null;
            window.applicationCache.onupdateready = null;
        }
    }
}