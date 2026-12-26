/* SORELLA homepage — public landing page interactions */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function onReady(fn) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fn, { once: true });
    } else {
      fn();
    }
  }

  /* Scroll reveal */
  function initReveal() {
    var items = document.querySelectorAll('.hp-reveal');
    if (!items.length) return;

    if (reduceMotion || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('in'); });
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });

    items.forEach(function (el) { observer.observe(el); });
  }

  /* Count-up stats */
  function initCounters() {
    var counters = document.querySelectorAll('[data-count]');
    if (!counters.length) return;

    function run(el) {
      var target = parseInt(el.getAttribute('data-count'), 10);
      if (!target || target < 0) return;
      if (reduceMotion) {
        el.textContent = String(target);
        return;
      }

      var start = null;
      var duration = 1500;

      function step(now) {
        if (start === null) start = now;
        var progress = Math.min((now - start) / duration, 1);
        var eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = String(Math.round(target * eased));
        if (progress < 1) window.requestAnimationFrame(step);
      }

      window.requestAnimationFrame(step);
    }

    if (!('IntersectionObserver' in window)) {
      counters.forEach(run);
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          run(entry.target);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });

    counters.forEach(function (el) { observer.observe(el); });
  }

  /* Sticky mobile CTA */
  function initStickyCta() {
    var bar = document.getElementById('stickyCta');
    if (!bar) return;

    var ticking = false;

    function update() {
      var y = window.scrollY || window.pageYOffset || 0;
      var doc = document.documentElement;
      var viewport = window.innerHeight || doc.clientHeight;
      var nearBottom = y + viewport >= doc.scrollHeight - 260;
      bar.classList.toggle('show', y > 520 && !nearBottom);
      ticking = false;
    }

    window.addEventListener('scroll', function () {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }, { passive: true });

    window.addEventListener('resize', update, { passive: true });
    update();
  }

  /* FAQ behaves like an accordion */
  function initFaq() {
    var items = document.querySelectorAll('.hp-faq details');
    if (!items.length) return;

    items.forEach(function (detail) {
      detail.addEventListener('toggle', function () {
        if (!detail.open) return;
        items.forEach(function (other) {
          if (other !== detail) other.open = false;
        });
      });
    });
  }

  function initFooterYear() {
    var year = document.getElementById('hpYear');
    if (year) year.textContent = String(new Date().getFullYear());
  }

  onReady(function () {
    initReveal();
    initCounters();
    initStickyCta();
    initFaq();
    initFooterYear();
  });
})();
