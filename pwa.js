/* ================= SUPER BAJI 9 — PWA + PERFORMANCE ================= */
(function () {
  'use strict';

  /* ---------- Service Worker ---------- */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js', { scope: './' })
        .then(function (reg) {
          if (reg.waiting) reg.waiting.postMessage('SKIP_WAITING');
          reg.addEventListener('updatefound', function () {
            var nw = reg.installing;
            if (!nw) return;
            nw.addEventListener('statechange', function () {
              if (nw.state === 'installed' && navigator.serviceWorker.controller) {
                nw.postMessage('SKIP_WAITING');
              }
            });
          });
        })
        .catch(function (e) { console.warn('SW error:', e); });
    });
  }

  /* ---------- Install state helpers ---------- */
  var INSTALL_KEY = 'sb9_pwa_installed';
  var SNOOZE_KEY = 'sb9_pwa_snooze';
  var deferredPrompt = null;

  function isStandalone() {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
           window.navigator.standalone === true;
  }
  function isIOS() {
    return /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
  }
  function snoozed() {
    try {
      var t = parseInt(localStorage.getItem(SNOOZE_KEY) || '0', 10);
      return Date.now() - t < 24 * 60 * 60 * 1000;
    } catch (e) { return false; }
  }
  function installed() {
    try { return localStorage.getItem(INSTALL_KEY) === '1'; } catch (e) { return false; }
  }

  var overlay = document.getElementById('pwaInstallOverlay');
  var installBtn = document.getElementById('pwaInstallBtn');
  var laterBtn = document.getElementById('pwaInstallLater');

  function showOverlay(iosMode) {
    if (!overlay || isStandalone()) return;
    if (iosMode) {
      var p = overlay.querySelector('p');
      if (p) p.innerHTML = 'ইনস্টল করতে নিচের <b>Share</b> <span style="font-size:16px">&#x2934;</span> বাটনে চাপ দিন, তারপর <b>“Add to Home Screen”</b> সিলেক্ট করুন।';
      if (installBtn) installBtn.textContent = 'বুঝেছি';
    }
    overlay.style.display = 'flex';
  }
  function hideOverlay() { if (overlay) overlay.style.display = 'none'; }

  /* ---------- Floating install button (always available) ---------- */
  var fab = null;
  function showFab() {
    if (fab || isStandalone() || installed()) return;
    fab = document.createElement('button');
    fab.id = 'sb9InstallFab';
    fab.type = 'button';
    fab.innerHTML = '&#128241; ইনস্টল';
    fab.style.cssText = 'position:fixed;right:12px;bottom:78px;z-index:99998;padding:10px 16px;' +
      'border:none;border-radius:30px;background:linear-gradient(135deg,#f0b429,#e07b00);' +
      'color:#1c153a;font-weight:800;font-size:13px;font-family:inherit;cursor:pointer;' +
      'box-shadow:0 4px 16px rgba(240,180,41,.45);';
    fab.addEventListener('click', doInstall);
    document.body.appendChild(fab);
  }
  function hideFab() { if (fab && fab.parentNode) { fab.parentNode.removeChild(fab); fab = null; } }

  /* ---------- Install action ---------- */
  function doInstall() {
    hideOverlay();
    if (deferredPrompt) {
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(function (c) {
        if (c && c.outcome === 'accepted') {
          try { localStorage.setItem(INSTALL_KEY, '1'); } catch (e) {}
          hideFab();
        }
        deferredPrompt = null;
      });
    } else if (isIOS()) {
      showOverlay(true);
    } else {
      showOverlay(false);
    }
  }
  window.sb9Install = doInstall;

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    showFab();
    if (!installed() && !snoozed() && !isStandalone()) {
      setTimeout(function () { showOverlay(false); }, 1500);
    }
  });

  if (installBtn) installBtn.addEventListener('click', doInstall);
  if (laterBtn) laterBtn.addEventListener('click', function () {
    hideOverlay();
    try { localStorage.setItem(SNOOZE_KEY, String(Date.now())); } catch (e) {}
    showFab();
  });

  window.addEventListener('appinstalled', function () {
    try { localStorage.setItem(INSTALL_KEY, '1'); } catch (e) {}
    hideOverlay(); hideFab();
    deferredPrompt = null;
  });

  /* iOS: no beforeinstallprompt event, so offer it manually */
  window.addEventListener('load', function () {
    if (isStandalone()) { hideFab(); return; }
    if (isIOS() && !installed()) {
      showFab();
      if (!snoozed()) setTimeout(function () { showOverlay(true); }, 2500);
    }
  });

  /* ================= PERFORMANCE ================= */

  /* 1) Decode images off the main thread as soon as they are in the DOM */
  window.addEventListener('load', function () {
    var idle = window.requestIdleCallback || function (f) { return setTimeout(f, 200); };
    idle(function () {
      document.querySelectorAll('img[loading="lazy"]').forEach(function (im) {
        if (im.decode) { im.decode().catch(function () {}); }
      });
    });
  });

  /* 2) Passive scroll/touch listeners — removes scroll jank */
  (function () {
    var orig = EventTarget.prototype.addEventListener;
    var passiveEvents = { touchstart: 1, touchmove: 1, wheel: 1, mousewheel: 1, scroll: 1 };
    EventTarget.prototype.addEventListener = function (type, fn, opts) {
      if (passiveEvents[type]) {
        if (opts === undefined || opts === false) opts = { passive: true };
        else if (typeof opts === 'object' && opts.passive === undefined && !opts.__force) {
          opts = Object.assign({}, opts, { passive: true });
        }
      }
      return orig.call(this, type, fn, opts);
    };
  })();

  /* 3) Pause animations & timers when the tab/app is hidden (saves battery + CPU) */
  document.addEventListener('visibilitychange', function () {
    document.documentElement.style.setProperty(
      '--sb9-anim-state', document.hidden ? 'paused' : 'running'
    );
    if (document.hidden) document.body.classList.add('sb9-hidden');
    else document.body.classList.remove('sb9-hidden');
  });

  /* 4) Warm the cache for offscreen images once everything is idle */
  window.addEventListener('load', function () {
    setTimeout(function () {
      var idle = window.requestIdleCallback || function (f) { return setTimeout(f, 500); };
      idle(function () {
        var seen = {};
        document.querySelectorAll('img[src^="assets/"]').forEach(function (im) {
          var u = im.getAttribute('src');
          if (u && !seen[u]) { seen[u] = 1; var i = new Image(); i.src = u; }
        });
      });
    }, 3000);
  });

  /* 5) Any image that fails to load (dead CDN) is hidden instead of showing a broken icon */
  document.addEventListener('error', function (e) {
    var t = e.target;
    if (t && t.tagName === 'IMG' && !t.dataset.sb9Failed) {
      t.dataset.sb9Failed = '1';
      t.style.visibility = 'hidden';
    }
  }, true);
})();
