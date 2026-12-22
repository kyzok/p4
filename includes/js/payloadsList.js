// kyzok patch: the payload catalog and third-party payload files were pruned.
// Only the two shell archives used by the shipped chains remain on disk under
// includes/payloads/, so the runtime payload list stays empty.
var payloadsPath = "./includes/payloads/Bins/";
var legacyPayloadsPath = "./includes/payloads/Legacy/";
var homebrewPath = "./includes/payloads/Homebrew/";
var linuxPath = "./includes/payloads/Linux/";

var payloadsList = [];
