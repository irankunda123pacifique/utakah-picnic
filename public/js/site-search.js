/**
 * Compact top-right search used across UTAKAH pages.
 *
 * Default behaviour sends the visitor to the homepage experiences section with
 * ?q=. Pages that can filter locally (downloads) mark the form with
 * data-search-mode="filter" and expose window.utkSiteSearchFilter(query).
 */
(function () {
  'use strict';

  function openResults(query) {
    var q = String(query || '').trim();
    location.href = '/?q=' + encodeURIComponent(q) + '#experiences';
  }

  var forms = document.querySelectorAll('form[data-site-search]');
  Array.prototype.forEach.call(forms, function (form) {
    if (form._siteSearchBound) return;
    form._siteSearchBound = true;

    var input = form.querySelector('input[type="search"], input[type="text"]');
    if (!input) return;
    var mode = form.getAttribute('data-search-mode') || 'redirect';

    function apply() {
      var q = input.value.trim();
      if (mode === 'filter' && typeof window.utkSiteSearchFilter === 'function') {
        window.utkSiteSearchFilter(q);
        return;
      }
      openResults(q);
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      apply();
    });

    if (mode === 'filter') {
      input.addEventListener('input', function () {
        if (typeof window.utkSiteSearchFilter === 'function') window.utkSiteSearchFilter(input.value.trim());
      });
    }
  });
})();
