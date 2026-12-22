/* kyzok v1 — firmware and exploit route data (snapshot: December 17, 2026)
   Everything is plain ES5 so the finder also runs in the PS4 browser. */
(function () {
  'use strict';

  var LINKS = {
    webkittyHost: 'https://webkitty.arabpixel.net/',
    webkittyMirror: 'https://arabpixel.gitlab.io/WebKitty',
    webkittyRepo: 'https://github.com/ArabPixel/WebKitty',
    afterglowRepo: 'https://github.com/well0nez/afterglow-web',
    psfreeRepo: 'https://github.com/Al-Azif/psfree-lapse',
    pppwnRepo: 'https://github.com/TheOfficialFloW/PPPwn',
    pppwnStage2: 'https://github.com/SiSTR0/PPPwn',
    bdjGuide: 'https://consolemods.org/wiki/PS4:BD-JB',
    hen1404Repo: 'https://github.com/saudid0s/1404hen',
    karoHost: 'https://kar0218.github.io/1404/',
    zecoHost: 'https://zecoxao.github.io/op1',
    goldhenReleases: 'https://github.com/GoldHEN/GoldHEN/releases',
    goldhenKofi: 'https://ko-fi.com/sistro/shop',
    goldhenB19: 'https://onejailbreak.com/blog/goldhen-v2-4b19-adds-ps4-14-04-jailbreak-support/',
    hosts1404: 'https://onejailbreak.com/blog/ps4-14-04-public-webkit-jailbreak-and-goldhen-hosts/',
    consolemods: 'https://consolemods.org/wiki/PS4:Exploit_Chart'
  };

  /* ---------- Alternative entry paths ---------- */
  var ALT_DEFS = {
    'pppwn': {
      id: 'pppwn',
      kind: 'wired',
      kindLabel: 'Wired',
      label: 'PPPwn',
      short: 'PPPwn',
      text: 'Ethernet-only entry for 7.00–11.00. Needs a PC or compatible device on the same network and a GoldHEN-compatible stage2. No browser or Wi-Fi involved.',
      url: LINKS.pppwnRepo,
      urlLabel: 'PPPwn source'
    },
    'bdj': {
      id: 'bdj',
      kind: 'disc',
      kindLabel: 'Disc',
      label: 'BD-JB disc',
      short: 'BD-JB disc',
      text: 'Burn the matching BD-JB exploit ISO to a Blu-ray disc and launch it from the PS4 disc app. An offline entry into Lapse (9.00–12.02) or Bonk (14.00).',
      url: LINKS.bdjGuide,
      urlLabel: 'BD-JB guide'
    },
    'cssfontface': {
      id: 'cssfontface',
      kind: 'browser',
      kindLabel: 'Browser',
      label: 'CSSFontFace',
      short: 'CSSFontFace',
      text: 'Older WebKit userland paired with Lapse or Netctrl inside WebKitty for 9.00–11.02. Useful as a different heap layout when one chain keeps failing.',
      url: LINKS.webkittyRepo,
      urlLabel: 'WebKitty source'
    },
    'slopkit-lapse': {
      id: 'slopkit-lapse',
      kind: 'browser',
      kindLabel: 'Browser',
      label: 'Slopkit + Lapse',
      short: 'Slopkit Lapse',
      text: 'Slopkit WebKit userland with the Lapse kernel exploit, listed in WebKitty for 10.00–12.02.',
      url: LINKS.webkittyRepo,
      urlLabel: 'WebKitty source'
    },
    'wobkot-lapse': {
      id: 'wobkot-lapse',
      kind: 'browser',
      kindLabel: 'Browser',
      label: 'Wobkot + Lapse',
      short: 'Wobkot Lapse',
      text: 'Wobkot WebKit userland with Lapse, listed in WebKitty for 9.00–12.02.',
      url: LINKS.webkittyRepo,
      urlLabel: 'WebKitty source'
    },
    'afterglow-browser': {
      id: 'afterglow-browser',
      kind: 'browser',
      kindLabel: 'Browser',
      label: 'Wobkot + Afterglow',
      short: 'Afterglow',
      text: 'The newer browser chain: Wobkot userland with the Afterglow kernel exploit. WebKitty lists it for 9.00–14.02, and afterglow-web offers it standalone for 12.00–14.02.',
      links: [
        { label: 'WebKitty source', url: LINKS.webkittyRepo },
        { label: 'afterglow-web source', url: LINKS.afterglowRepo }
      ]
    },
    'slopkit-relapse': {
      id: 'slopkit-relapse',
      kind: 'browser',
      kindLabel: 'Browser',
      label: 'Slopkit + Relapse',
      short: 'Slopkit Relapse',
      text: 'The other documented browser chain for 12.50–13.52: Slopkit userland with the Relapse kernel exploit.',
      url: LINKS.webkittyRepo,
      urlLabel: 'WebKitty source'
    },
    'netctrl': {
      id: 'netctrl',
      kind: 'browser',
      kindLabel: 'Browser',
      label: 'Slopkit + Netctrl',
      short: 'Netctrl',
      text: 'Slopkit userland with the Netctrl (Poopsploit) kernel exploit, offered in WebKitty for 12.50–13.00 alongside Relapse.',
      url: LINKS.webkittyRepo,
      urlLabel: 'WebKitty source'
    },
    'webkitty1404': {
      id: 'webkitty1404',
      kind: 'host',
      kindLabel: 'Browser host',
      label: 'WebKitty 14.04 + GoldHEN',
      short: 'WebKitty 14.04',
      text: 'WebKitty wires the 1404hen chain (Slopkit + Blackpool) to GoldHEN v2.4b19 in a browser page. Newer packaging around the same 14.04 work.',
      url: LINKS.webkittyRepo,
      urlLabel: 'WebKitty 14.04 source'
    },
    'community1404': {
      id: 'community1404',
      kind: 'browser',
      kindLabel: 'Third-party host',
      label: 'Community 14.04 hosts',
      short: 'Community host',
      text: 'Ready-made 14.04 pages that package the chain with GoldHEN v2.4b19, such as Karo’s host and zecoxao’s mirror. Third-party and not reviewed by kyzok.',
      links: [
        { label: 'Karo’s 14.04 host', url: LINKS.karoHost },
        { label: 'zecoxao’s mirror', url: LINKS.zecoHost }
      ]
    }
  };

  /* ---------- Primary route templates ---------- */
  var STEPS = {
    psfree: [
      {
        title: 'Confirm and isolate',
        text: 'Check Settings › System › System Information for the exact version. Turn off automatic updates and stay signed out of PSN.'
      },
      {
        title: 'Open the host on the PS4',
        text: 'Use WebKitty from the PS4 browser on a trusted network, or serve a local copy from a PC on the same LAN. Leave GoldHEN selected.'
      },
      {
        title: 'Run PSFree + Lapse',
        text: 'Start the chain and leave the console alone until the page reports success. A failed WebKit pass is normally safe to retry from a fresh browser.'
      },
      {
        title: 'Verify, then repeat each boot',
        text: 'Confirm GoldHEN is active in its menu. Nothing persists after a full power-off, so run the host again after every cold boot.'
      }
    ],
    afterglow: [
      {
        title: 'Lock the exact version',
        text: 'Confirm the firmware and disable auto-updates. Don’t update to a newer version hoping the nearest exploit still applies.'
      },
      {
        title: 'Open WebKitty on the PS4',
        text: 'Load WebKitty in the PS4 browser, let it read the firmware, and choose GoldHEN as the payload. Close other tabs first.'
      },
      {
        title: 'Start Afterglow and wait',
        text: 'Press start once and don’t touch the console. A failed WebKit pass costs nothing; if the page stalls or the kernel panics, let the console reboot.'
      },
      {
        title: 'Verify, then repeat each boot',
        text: 'Check that GoldHEN is running. Patches are temporary: rerun the host after every full shutdown.'
      }
    ],
    hen1404: [
      {
        title: 'Prepare the PC and console',
        text: 'Install Python 3 (standard library only) on a PC on the same trusted LAN as the PS4. Download the 1404hen repository; never expose port 1992 to the internet.'
      },
      {
        title: 'Start the local host',
        text: 'Run “python serve_1404.py” on the PC. In the PS4 browser open “http://<PC-IP>:1992/index.html” and wait until the button reads JB.'
      },
      {
        title: 'Press once — then hands off',
        text: 'Press JB a single time. Do not refresh and do not go Back. HEN restarts SceShellUI, so the screen may blink and the page may close: that is success.'
      },
      {
        title: 'Retry only after a cold boot',
        text: 'A second press in the same boot cannot work. Power the console fully off and on before another attempt. For GoldHEN v2.4b19, use a host that bundles it.'
      }
    ],
    none1405: [
      {
        title: 'Stay where you are',
        text: 'If a console is on 14.04 or lower, do not update it to 14.05. Sony’s December 15 update closed the 14.04 entry point and there is no public replacement.'
      },
      {
        title: 'Don’t reuse 14.04 files',
        text: 'A 14.04 host, GoldHEN bundle or stage file is not a 14.05 exploit. Running them on 14.05 won’t work and may leave the console unstable.'
      },
      {
        title: 'Watch the sources',
        text: 'A future public path would need a new userland or kernel bug. kyzok v1 is frozen on December 17, 2026 and does not speculate about unreleased work.'
      }
    ]
  };

  var ROUTES = {
    psfree: {
      key: 'psfree',
      title: 'PSFree + Lapse in the PS4 browser',
      short: 'Browser · PSFree + Lapse',
      matrixPrimary: 'Browser · PSFree + Lapse',
      type: 'Browser',
      typeKey: 'browser',
      statusKey: 'mature',
      statusLabel: 'Mature',
      statusNote: 'Long-running public chain',
      chain: ['PSFree', 'Lapse', 'GoldHEN'],
      host: 'WebKitty',
      summary: 'PSFree handles the WebKit stage and Lapse finishes in the kernel. It is the long-standing browser route for 9.00–9.60 and the least surprising choice in this range.',
      hostNote: 'WebKitty pre-selects PSFree + Lapse for these versions and loads GoldHEN in the same flow. Al-Azif’s PSFree-Lapse is the upstream project.',
      links: [
        { label: 'Open WebKitty', url: LINKS.webkittyHost, primary: true },
        { label: 'WebKitty source', url: LINKS.webkittyRepo },
        { label: 'PSFree-Lapse source', url: LINKS.psfreeRepo }
      ],
      payload: 'GoldHEN v2.4b19',
      payloadNote: 'GoldHEN v2.4b19 lists 9.00–9.60 as supported. Hosts may bundle a specific build — check the version shown on the host before you run it.',
      runbookKey: 'psfree',
      caveat: 'Mature does not mean deterministic. Retry from a clean browser after a failed WebKit pass, and cold-boot if the console becomes unstable. A failed kernel attempt can reboot the console, so close unsaved games first.',
      unavailable: 'Nothing missing for a browser entry — PPPwn and BD-JB are optional extras.'
    },
    afterglow: {
      key: 'afterglow',
      title: 'Afterglow via WebKitty',
      short: 'Browser · Wobkot + Afterglow',
      matrixPrimary: 'Browser · Wobkot + Afterglow',
      type: 'Browser',
      typeKey: 'browser',
      statusKey: 'public',
      statusLabel: 'Public',
      statusNote: 'Confirmed on hardware',
      chain: ['Wobkot', 'Afterglow', 'GoldHEN'],
      host: 'WebKitty (default route)',
      summary: 'WebKitty’s current default for this firmware: Wobkot supplies the WebKit stage, Afterglow takes the kernel read/write primitive, and the host loads GoldHEN.',
      hostNote: 'WebKitty pre-selects Wobkot + Afterglow for every version from 10.00 through 14.02. Keep GoldHEN selected as the payload.',
      links: [
        { label: 'Open WebKitty', url: LINKS.webkittyHost, primary: true },
        { label: 'WebKitty source', url: LINKS.webkittyRepo }
      ],
      payload: 'GoldHEN v2.4b19',
      payloadNote: 'GoldHEN v2.4b19 lists this exact version as supported. GoldHEN is the payload — it needs the browser chain above to reach the kernel first.',
      runbookKey: 'afterglow',
      caveat: 'Afterglow is public, but it is not deterministic. A failed WebKit stage usually costs only a browser reopen; a failed kernel stage can reboot the console. Avoid running it with unsaved progress.',
      unavailable: ''
    },
    hen1404: {
      key: 'hen1404',
      title: '1404hen: one-button HEN over a local PC host',
      short: 'Local host · 1404hen',
      matrixPrimary: 'Local PC host · 1404hen',
      type: 'Browser + local PC host',
      typeKey: 'local',
      statusKey: 'experimental',
      statusLabel: 'New · experimental',
      statusNote: 'Released December 16, 2026',
      chain: ['WebKit', 'Blackpool (AF_UNIX)', 'HEN 2.2.0'],
      host: '1404hen server on a PC (port 1992)',
      summary: 'SaudiDos’s 14.04 release runs a Python 3 server on a PC and walks the PS4 browser through seven gated commands. One press of JB per cold boot. The repo’s bundled payload is labelled HEN 2.2.0; GoldHEN v2.4b19 support arrived separately the same day.',
      hostNote: 'The original button was verified against a simulated console, not a real PS4; its README says the seven commands it sends are the ones that ran on hardware on December 5, 2026. The server accepts commands from your LAN — run it only on a network you trust.',
      links: [
        { label: '1404hen source', url: LINKS.hen1404Repo, primary: true },
        { label: 'WebKitty 14.04 source', url: LINKS.webkittyRepo },
        { label: 'GoldHEN v2.4b19 notes', url: LINKS.goldhenB19 }
      ],
      payload: 'HEN 2.2.0 blob (original) · GoldHEN v2.4b19 via other 14.04 hosts',
      payloadNote: 'GoldHEN v2.4b19 is the first GoldHEN build to list 14.04. Use it through a 14.04 host that bundles it, such as WebKitty’s 14.04 route or a community page. A GoldHEN build from lower firmware is not a 14.04 payload.',
      runbookKey: 'hen1404',
      caveat: 'One day old in this snapshot. The README confirms the JB button was only tested on a simulated console; launch-day reports included stage errors, a missing GoldHEN entry and pages that would not open. Community hosts are third-party and unreviewed. 14.04 also has no PPPwn or BD-JB path.',
      unavailable: 'PPPwn ends at 11.00 · BD-JB has no 14.04 path'
    },
    none1405: {
      key: 'none1405',
      title: 'No public exploit path for 14.05',
      short: 'No public method',
      matrixPrimary: 'No public method',
      type: 'Not supported',
      typeKey: 'none',
      statusKey: 'unsupported',
      statusLabel: 'No public method',
      statusNote: 'Outside kyzok v1 scope',
      chain: [],
      host: 'Nothing to run',
      summary: 'Firmware 14.05 shipped on December 15, 2026 with security fixes, including the flaw behind the 14.04 path. It has no public entry point, and GoldHEN v2.4b19’s supported list stops at 14.04.',
      hostNote: 'Don’t update a 14.04 or lower console to 14.05, and don’t try a 14.04 host or stage file on it.',
      links: [],
      payload: 'Not applicable — no entry point',
      payloadNote: 'GoldHEN v2.4b19 lists 14.00, 14.02 and 14.04, not 14.05. GoldHEN is a payload, so it cannot create an entry point by itself.',
      runbookKey: 'none1405',
      caveat: 'There is no kyzok route to show. Wait for a publicly documented entry point; do not assume a nearby version’s files work.',
      unavailable: 'No browser, PPPwn, BD-JB or 1404hen path is documented for 14.05.'
    }
  };

  /* ---------- Per-version records ---------- */
  function pickAlt(ids) {
    var out = [];
    for (var i = 0; i < ids.length; i++) {
      if (ALT_DEFS[ids[i]]) { out.push(ALT_DEFS[ids[i]]); }
    }
    return out;
  }

  var SPECS = [
    { version: '9.00', route: 'psfree', alts: ['cssfontface', 'afterglow-browser', 'pppwn', 'bdj'] },
    { version: '9.03', route: 'psfree', alts: ['cssfontface', 'afterglow-browser', 'pppwn', 'bdj'] },
    { version: '9.04', route: 'psfree', alts: ['cssfontface', 'afterglow-browser', 'pppwn', 'bdj'] },
    { version: '9.50', route: 'psfree', alts: ['cssfontface', 'afterglow-browser', 'pppwn', 'bdj'] },
    { version: '9.51', route: 'psfree', alts: ['cssfontface', 'afterglow-browser', 'pppwn', 'bdj'] },
    { version: '9.60', route: 'psfree', alts: ['cssfontface', 'afterglow-browser', 'pppwn', 'bdj'] },

    { version: '10.00', route: 'afterglow', alts: ['cssfontface', 'slopkit-lapse', 'pppwn', 'bdj'] },
    { version: '10.01', route: 'afterglow', alts: ['cssfontface', 'slopkit-lapse', 'pppwn', 'bdj'] },
    { version: '10.50', route: 'afterglow', alts: ['cssfontface', 'slopkit-lapse', 'pppwn', 'bdj'] },
    { version: '10.70', route: 'afterglow', alts: ['cssfontface', 'slopkit-lapse', 'pppwn', 'bdj'] },
    { version: '10.71', route: 'afterglow', alts: ['cssfontface', 'slopkit-lapse', 'pppwn', 'bdj'] },

    { version: '11.00', route: 'afterglow', alts: ['cssfontface', 'slopkit-lapse', 'pppwn', 'bdj'] },
    { version: '11.02', route: 'afterglow', alts: ['cssfontface', 'wobkot-lapse', 'slopkit-lapse', 'bdj'] },
    { version: '11.50', route: 'afterglow', alts: ['wobkot-lapse', 'slopkit-lapse', 'bdj'] },
    { version: '11.52', route: 'afterglow', alts: ['wobkot-lapse', 'slopkit-lapse', 'bdj'] },

    { version: '12.00', route: 'afterglow', alts: ['slopkit-lapse', 'wobkot-lapse', 'bdj'], standalone: true },
    { version: '12.02', route: 'afterglow', alts: ['slopkit-lapse', 'wobkot-lapse', 'bdj'], standalone: true },
    { version: '12.50', route: 'afterglow', alts: ['slopkit-relapse', 'netctrl', 'bdj'], standalone: true },
    { version: '12.52', route: 'afterglow', alts: ['slopkit-relapse', 'netctrl', 'bdj'], standalone: true },

    { version: '13.00', route: 'afterglow', alts: ['slopkit-relapse', 'netctrl', 'bdj'], standalone: true },
    { version: '13.02', route: 'afterglow', alts: ['slopkit-relapse'], standalone: true },
    { version: '13.04', route: 'afterglow', alts: ['slopkit-relapse'], standalone: true },
    { version: '13.50', route: 'afterglow', alts: ['slopkit-relapse'], standalone: true },
    { version: '13.52', route: 'afterglow', alts: ['slopkit-relapse'], standalone: true },

    { version: '14.00', route: 'afterglow', alts: ['bdj'], standalone: true, fresh: true },
    { version: '14.02', route: 'afterglow', alts: [], standalone: true, fresh: true },

    { version: '14.04', route: 'hen1404', alts: ['webkitty1404', 'community1404'] }
  ];

  /* Small per-version caveats where the range template would overstate or blur the picture. */
  var CAVEAT_OVERRIDES = {
    '13.52': 'Afterglow is confirmed on hardware, but its author notes that 13.52 has fewer test runs than the other supported versions and quotes no success rate. Slopkit + Relapse is the other documented browser chain.',
    '14.00': 'Public since early November 2026, so it has less field history than 9.00–9.60. Afterglow’s author reports occasional failed runs; keep a cold-boot recovery path and close unsaved games first.',
    '14.02': 'Public since mid-November 2026. Afterglow is the only public entry point listed here — there is no BD-JB or PPPwn fallback on 14.02 — so close unsaved games and expect to retry occasionally.'
  };

  function seriesOf(version) {
    return version.split('.')[0];
  }

  function seriesLabel(series) {
    return series + '.xx';
  }

  var list = [];
  for (var i = 0; i < SPECS.length; i++) {
    var spec = SPECS[i];
    var route = ROUTES[spec.route];
    var alts = pickAlt(spec.alts);
    var altShorts = [];
    for (var j = 0; j < alts.length; j++) { altShorts.push(alts[j].short); }

    var record = {
      version: spec.version,
      known: true,
      series: seriesOf(spec.version),
      seriesLabel: seriesLabel(seriesOf(spec.version)),
      statusKey: spec.fresh ? 'fresh' : route.statusKey,
      statusLabel: spec.fresh ? 'Fresh' : route.statusLabel,
      statusNote: spec.fresh ? 'Public since November 2026' : route.statusNote,
      type: route.type,
      typeKey: route.typeKey,
      title: route.title,
      short: route.short,
      matrixPrimary: route.matrixPrimary,
      summary: route.summary,
      host: route.host,
      hostNote: route.hostNote,
      chain: route.chain.slice(0),
      links: route.links.slice(0),
      payload: route.payload,
      payloadNote: route.payloadNote,
      runbook: STEPS[route.runbookKey],
      caveat: CAVEAT_OVERRIDES[spec.version] || route.caveat,
      unavailable: route.unavailable,
      alternatives: alts,
      altShorts: altShorts,
      matrixAltText: altShorts.length ? altShorts.join(', ') : 'None mapped',
      goldhen: '2.4b19',
      goldhenSupported: true,
      standalone: !!spec.standalone,
      hasPppwn: spec.alts.indexOf('pppwn') !== -1,
      hasDisc: spec.alts.indexOf('bdj') !== -1
    };

    if (record.standalone) {
      record.links = record.links.concat([
        { label: 'afterglow-web (standalone host)', url: LINKS.afterglowRepo }
      ]);
    }

    if (spec.version === '13.50' || spec.version === '13.52') {
      record.hostNote = 'WebKitty pre-selects Wobkot + Afterglow for this firmware. Slopkit + Relapse remains the other documented browser chain; use one or the other, not both in the same browser session.';
    }
    if (spec.version === '14.00' || spec.version === '14.02') {
      record.hostNote = 'WebKitty pre-selects Wobkot + Afterglow and defaults to GoldHEN v2.4b19. The standalone afterglow-web host from the kernel exploit’s author also covers 12.00–14.02 if you prefer a smaller page.';
    }
    if (spec.version === '14.00') {
      record.unavailable = 'PPPwn ends at 11.00 · no 14.02+ disc path — BD-JB is available on 14.00 only';
    }
    if (spec.version === '14.02') {
      record.unavailable = 'PPPwn ends at 11.00 · BD-JB has no 14.02 path';
    }

    list.push(record);
  }

  var byVersion = {};
  for (var k = 0; k < list.length; k++) { byVersion[list[k].version] = list[k]; }

  var unsupported = {
    '14.05': ROUTES.none1405
  };

  window.KYZOK_DATA = {
    updated: 'December 17, 2026',
    updatedISO: '2026-12-17',
    scope: '9.00 – 14.04',
    goldhenVersion: 'v2.4b19',
    releases: list,
    rows: list,
    byVersion: byVersion,
    unsupported: unsupported,
    routes: ROUTES,
    steps: STEPS,
    links: LINKS,
    quickPicks: ['9.00', '11.00', '12.02', '13.52', '14.02', '14.04'],
    series: [
      { key: 'all', label: 'All', count: 27 },
      { key: '9', label: '9.xx', count: 6 },
      { key: '10', label: '10.xx', count: 5 },
      { key: '11', label: '11.xx', count: 4 },
      { key: '12', label: '12.xx', count: 4 },
      { key: '13', label: '13.xx', count: 5 },
      { key: '14', label: '14.xx', count: 3 }
    ]
  };
})();
