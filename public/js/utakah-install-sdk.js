/**
 * UTAKAH Install SDK (PWA) - global install button + SW registration
 */
(function (global) {
  'use strict';
  var listeners = [];
  function emit(evt, data) { listeners.forEach(function (fn) { try { fn(evt, data); } catch (_) {} }); }
  function getDeferred() { return global.__utakahDeferredPrompt || null; }
  function setDeferred(v) { global.__utakahDeferredPrompt = v || null; }
  function isStandalone() {
    return !!(window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  }
  function isInstallable() { return !!getDeferred() && !isStandalone(); }
  function platform() {
    var ua = navigator.userAgent || '';
    if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
    if (/Android/i.test(ua)) return 'android';
    return 'desktop';
  }
  function registerSW() {
    if (!('serviceWorker' in navigator)) return Promise.resolve(null);
    try { return navigator.serviceWorker.register('/sw.js', { scope: '/' }).then(function(r){ emit('sw',{ok:true,scope:r&&r.scope}); return r; }).catch(function(e){ emit('sw',{ok:false,error:String(e&&e.message||e)}); return null; }); } catch (e) { emit('sw',{ok:false,error:String(e&&e.message||e)}); return Promise.resolve(null); }
  }
  function promptInstall() {
    var d = getDeferred();
    if (!d) return Promise.resolve({ outcome: 'unavailable' });
    setDeferred(null);
    try { d.prompt(); } catch (e) { return Promise.resolve({ outcome: 'error', error: String(e&&e.message||e) }); }
    return d.userChoice ? d.userChoice.then(function (choice) { emit('choice', choice); return choice; }).catch(function (e) { return { outcome: 'error', error: String(e&&e.message||e) }; }) : Promise.resolve({ outcome: 'unknown' });
  }
  function showEl(el, show) { if (!el) return; el.style.display = show ? '' : 'none'; if (show) el.removeAttribute('hidden'); }
  function ensureGlobalButton(opts) {
    opts = opts || {};
    if (opts.globalButton === false) return null;
    var existing = document.getElementById('utakahGlobalInstallBtn');
    if (existing) return existing;
    if (!document.body) return null;
    var btn = document.createElement('button');
    btn.id = 'utakahGlobalInstallBtn';
    btn.type = 'button';
    btn.className = 'utakah-global-install-btn';
    btn.setAttribute('aria-label', 'Install or download Sorella Picnics app');
    btn.innerHTML = '<span class="utakah-gi" aria-hidden="true">⬇</span><span class="utakah-gl">Get App</span>';
    btn.style.display = 'none';
    document.body.appendChild(btn);
    return btn;
  }
  function updateGlobalButton(btn) {
    if (!btn) return;
    if (isStandalone()) { btn.style.display = 'none'; return; }
    btn.style.display = 'inline-flex';
    var span = btn.querySelector('.utakah-gl') || btn.querySelector('span');
    if (isInstallable()) { if (span) span.textContent = 'Install App'; btn.className = 'utakah-global-install-btn ready'; btn.title='Install Sorella Picnics on your device'; }
    else { if (span) span.textContent = 'Download App'; btn.className = 'utakah-global-install-btn'; btn.title='Download / install instructions'; }
  }
  function onPrompt(e) {
    try { e.preventDefault(); } catch(_){}
    setDeferred(e);
    emit('installable', { installable: true });
  }
  // capture early if SDK loads late
  window.addEventListener('beforeinstallprompt', onPrompt);
  window.addEventListener('appinstalled', function () { setDeferred(null); emit('installed', {}); });

  function init(opts) {
    opts = opts || {};
    registerSW();
    function run() {
      var banner = opts.bannerSelector ? document.querySelector(opts.bannerSelector) : null;
      var btn = opts.installSelector ? document.querySelector(opts.installSelector) : null;
      var dismiss = opts.dismissSelector ? document.querySelector(opts.dismissSelector) : null;
      var gbtn = ensureGlobalButton(opts);
      function refresh() {
        showEl(banner, isInstallable() && !sessionStorage.getItem('utakah_install_dismissed'));
        updateGlobalButton(gbtn);
        emit('state', { standalone:isStandalone(), installable:isInstallable(), platform:platform() });
      }
      window.addEventListener('beforeinstallprompt', function(){ refresh(); });
      window.addEventListener('appinstalled', function(){ refresh(); });
      if (btn && !btn._utakahInstallBound) { btn._utakahInstallBound=true; btn.addEventListener('click', function (e) { if (isInstallable()) { e.preventDefault(); promptInstall().then(refresh); } else if(opts.installFallback){ e.preventDefault(); window.location.href=opts.installFallback; } }); }
      if (dismiss && !dismiss._utakahInstallBound) { dismiss._utakahInstallBound=true; dismiss.addEventListener('click', function () { try { sessionStorage.setItem('utakah_install_dismissed', '1'); } catch (_) {} showEl(banner, false); }); }
      if (gbtn && !gbtn._bound) {
        gbtn._bound = true;
        gbtn.addEventListener('click', function () {
          if (isInstallable()) promptInstall().then(refresh);
          else window.location.href = opts.installPage || '/install.html';
        });
      }
      refresh();
      setTimeout(refresh, 1200);
      setTimeout(refresh, 3500);
      emit('ready', { standalone: isStandalone(), installable: isInstallable(), platform:platform() });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
    return api;
  }
  var api = {
    init: init,
    promptInstall: promptInstall,
    isInstallable: isInstallable,
    isStandalone: isStandalone,
    platform: platform,
    registerSW: registerSW,
    on: function (fn) { if (typeof fn === 'function') listeners.push(fn); return api; },
    downloadHelp: function () {
      if (isStandalone()) return 'Sorella Picnics is already installed and running as an app.';
      if (isInstallable()) return 'Install is available now. Tap Install App.';
      var p = platform();
      if (p === 'ios') return 'iPhone/iPad: Safari does not show an automatic install prompt. Tap Share (square with arrow), then “Add to Home Screen”.';
      if (p === 'android') return 'Android: if Install App does not appear, open the browser menu (⋮) and tap “Install app” or “Add to Home screen”. Make sure you are using Chrome/Edge over HTTPS.';
      return 'Desktop: use the browser install icon in the address bar, or menu → “Install Sorella Picnics / Install app”. If unavailable, reload the page and wait a few seconds.';
    }
  };
  global.UtakahInstall = api;
})(window);
