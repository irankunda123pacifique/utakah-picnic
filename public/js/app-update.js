/**
 * Sorella Picnics app update notice.
 * Detects a new service worker version and offers a prominent Update button.
 * Works on every page and inside the installed PWA.
 */
(function () {
  'use strict';
  if (window.__utkAppUpdateLoaded) return;
  window.__utkAppUpdateLoaded = true;

  var VERSION_KEY = 'utakah_sw_version';
  var DISMISS_KEY = 'utakah_update_dismissed';
  var previous = '';
  try { previous = localStorage.getItem(VERSION_KEY) || ''; } catch (_) {}
  var shownVersion = '';
  var bar = null;

  function injectStyle() {
    if (document.getElementById('utkUpdateStyle')) return;
    var style = document.createElement('style');
    style.id = 'utkUpdateStyle';
    style.textContent =
      '#utkUpdateBar{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 12px);transform:translateX(-50%);display:none;align-items:center;gap:12px;z-index:2147483000;max-width:min(560px,calc(100vw - 24px));padding:10px 10px 10px 16px;border-radius:999px;background:#173126;color:#fff;border:1px solid rgba(163,124,76,.7);box-shadow:0 18px 44px rgba(0,0,0,.3);font:600 14px/1.3 Outfit,system-ui,-apple-system,"Segoe UI",sans-serif}' +
      '#utkUpdateBar.show{display:flex}' +
      '#utkUpdateBar .utk-update-text{display:flex;flex-direction:column;gap:2px;min-width:0}' +
      '#utkUpdateBar .utk-update-text span:last-child{font-weight:400;font-size:12px;color:rgba(255,255,255,.75)}' +
      '#utkUpdateBar .utk-update-apply{border:0;border-radius:999px;background:#d9b57a;color:#173126;font:inherit;font-weight:700;padding:9px 16px;cursor:pointer;white-space:nowrap}' +
      '#utkUpdateBar .utk-update-apply:disabled{opacity:.7;cursor:default}' +
      '#utkUpdateBar .utk-update-later{border:0;background:transparent;color:rgba(255,255,255,.65);font-size:15px;cursor:pointer;padding:6px 8px;line-height:1}' +
      '@media (max-width:560px){#utkUpdateBar{left:10px;right:10px;transform:none;max-width:none;border-radius:16px;top:calc(env(safe-area-inset-top,0px) + 10px)}}';
    (document.head || document.documentElement).appendChild(style);
  }

  function ensureBar() {
    if (bar) return bar;
    injectStyle();
    bar = document.createElement('div');
    bar.id = 'utkUpdateBar';
    bar.setAttribute('role', 'status');
    bar.setAttribute('aria-live', 'polite');
    bar.innerHTML = '<span class="utk-update-text"><strong>Update ready</strong><span>A new Sorella Picnics version is available.</span></span>' +
      '<button type="button" class="utk-update-apply">Update now</button>' +
      '<button type="button" class="utk-update-later" aria-label="Remind me later">&#10005;</button>';
    bar.querySelector('.utk-update-apply').addEventListener('click', applyUpdate);
    bar.querySelector('.utk-update-later').addEventListener('click', function () {
      try { sessionStorage.setItem(DISMISS_KEY, shownVersion || '1'); } catch (_) {}
      bar.classList.remove('show');
    });
    document.body.appendChild(bar);
    return bar;
  }

  function show(version) {
    if (!version) return;
    try { if (sessionStorage.getItem(DISMISS_KEY) === version) return; } catch (_) {}
    shownVersion = version;
    ensureBar().classList.add('show');
  }

  function remember(version) {
    try { if (version) localStorage.setItem(VERSION_KEY, version); } catch (_) {}
  }

  function applyUpdate() {
    var btn = bar && bar.querySelector('.utk-update-apply');
    if (btn) { btn.disabled = true; btn.textContent = 'Updating…'; }
    try { localStorage.removeItem(VERSION_KEY); } catch (_) {}

    function reload() { location.reload(); }

    if (!navigator.serviceWorker || !navigator.serviceWorker.getRegistration) { reload(); return; }

    navigator.serviceWorker.getRegistration('/').then(function (reg) {
      if (reg && reg.waiting) {
        var handled = false;
        navigator.serviceWorker.addEventListener('controllerchange', function () {
          if (handled) return;
          handled = true;
          reload();
        });
        reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        setTimeout(function () { if (!handled) { handled = true; reload(); } }, 1600);
      } else {
        reload();
      }
    }).catch(reload);
  }

  function handleVersion(version) {
    if (!version) return;
    if (!previous) { remember(version); previous = version; return; }
    if (version !== previous) show(version);
  }

  function init() {
    if (!('serviceWorker' in navigator)) return;
    var regPromise = navigator.serviceWorker.getRegistration('/').then(function (reg) {
      return reg || navigator.serviceWorker.register('/sw.js', { scope: '/' });
    }).catch(function () { return null; });

    regPromise.then(function (reg) {
      if (!reg) return;
      if (reg.waiting && previous) show('waiting-' + Date.now());

      reg.addEventListener('updatefound', function () {
        var next = reg.installing;
        if (!next) return;
        next.addEventListener('statechange', function () {
          if (next.state === 'installed' && navigator.serviceWorker.controller) {
            navigator.serviceWorker.controller.postMessage({ type: 'GET_VERSION' });
            show('installed-' + Date.now());
          }
        });
      });

      setTimeout(function () { try { reg.update(); } catch (_) {} }, 2500);
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'visible') { try { reg.update(); } catch (_) {} }
      });
    });

    navigator.serviceWorker.addEventListener('message', function (e) {
      var data = e.data || {};
      if (data.type === 'SW_UPDATED' || data.type === 'SW_VERSION') handleVersion(data.version);
    });

    navigator.serviceWorker.ready.then(function () {
      if (navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage({ type: 'GET_VERSION' });
    });

    if (navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage({ type: 'GET_VERSION' });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
