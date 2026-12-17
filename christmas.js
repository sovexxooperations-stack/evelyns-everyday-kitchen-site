(function () {
  'use strict';
  var cfg = {};
  try { cfg = JSON.parse(document.getElementById('offer-config').textContent); } catch (e) {}
  var price = cfg.book ? cfg.book.price : 0;

  /* ---------- Christmas price countdown: ends with the Payhip sale (cfg.sale.end) ---------- */
  var end = cfg.sale ? Date.parse(cfg.sale.end) : 0;
  var regular = cfg.book ? cfg.book.regular_price : 0;
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var timers = document.querySelectorAll('[data-timer]');
  var longText = document.querySelectorAll('[data-countdown-text]');
  var shortText = document.querySelectorAll('[data-countdown-short]');
  function endSale() {
    document.documentElement.classList.add('sale-over');
    price = regular;
    document.querySelectorAll('[data-price]').forEach(function (el) { el.textContent = '$' + regular.toFixed(2); });
  }
  function tick() {
    var left = end - Date.now();
    if (!end || left <= 0) { endSale(); return false; }
    var s = Math.floor(left / 1000), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
    var v = { d: pad(d), h: pad(h), m: pad(m), s: pad(s % 60) };
    timers.forEach(function (t) { t.querySelectorAll('[data-t]').forEach(function (b) { b.textContent = v[b.getAttribute('data-t')]; }); });
    var txt = d >= 1 ? 'ends in ' + d + (d === 1 ? ' day ' : ' days ') + h + ' h' : 'ends in ' + h + ' h ' + m + ' min';
    longText.forEach(function (el) { el.textContent = txt; });
    shortText.forEach(function (el) { el.textContent = txt; });
    return true;
  }
  if (tick()) { var iv = setInterval(function () { if (!tick()) clearInterval(iv); }, 1000); }

  /* ---------- Measurement: loads only after the visitor accepts cookies ---------- */
  var CONSENT_KEY = 'ek_consent_v1';
  var measuring = false;
  function getConsent() { try { return localStorage.getItem(CONSENT_KEY); } catch (e) { return null; } }
  function setConsent(v) { try { localStorage.setItem(CONSENT_KEY, v); } catch (e) {} }
  function startMeasurement() {
    if (measuring) return; measuring = true;
    if (cfg.clarity_id) {
      (function (c, l, a, r, i, t, y) {
        c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
        t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
        y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
      })(window, document, 'clarity', 'script', cfg.clarity_id);
      window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
      window.clarity('set', 'pagina', 'natal_2026');
    }
    if (cfg.meta_pixel_id) {
      !function (f, b, e, v, n, t, s) {
        if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
        if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
        t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
      }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
      window.fbq('init', cfg.meta_pixel_id);
      window.fbq('track', 'PageView');
      window.fbq('track', 'ViewContent', { content_name: 'A Lighter Christmas', value: price, currency: 'USD' });
    }
  }
  var banner = document.getElementById('cookie');
  function showBanner(show) {
    if (!banner) return;
    banner.hidden = !show;
    document.body.classList.toggle('cookie-open', show);
  }
  if (cfg.clarity_id || cfg.meta_pixel_id) {
    var choice = getConsent();
    if (choice === 'granted') startMeasurement();
    else if (choice !== 'denied') showBanner(true);
  }
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-consent]');
    if (b) {
      var v = b.getAttribute('data-consent');
      setConsent(v); showBanner(false);
      if (v === 'granted') startMeasurement();
      else if (measuring) location.reload();
      return;
    }
    if (ev.target.closest('[data-cookie-settings]')) showBanner(true);
  });

  /* ---------- Click tracking ---------- */
  document.addEventListener('click', function (ev) {
    var a = ev.target.closest('a[data-buy], a[data-track]');
    if (!a) return;
    if (a.hasAttribute('data-buy') && /^PENDING/.test(a.getAttribute('href'))) {
      ev.preventDefault();
      console.warn('Checkout link not configured yet');
      return;
    }
    var name = a.getAttribute('data-track') || 'click';
    try { if (window.clarity) window.clarity('event', name); } catch (e) {}
    try { if (window.fbq && a.hasAttribute('data-buy')) window.fbq('track', 'InitiateCheckout', { content_name: 'A Lighter Christmas', value: price, currency: 'USD' }); } catch (e) {}
  });
  document.addEventListener('toggle', function (ev) {
    var d = ev.target;
    if (d.tagName === 'DETAILS' && d.open) { try { if (window.clarity) window.clarity('event', 'abriu_' + (d.dataset.id || 'faq')); } catch (e) {} }
  }, true);

  /* ---------- Sticky buy bar: after the hero, hidden while the offer is on screen ---------- */
  var sticky = document.getElementById('sticky');
  var hero = document.querySelector('.buy-row');
  var offer = document.getElementById('offer');
  if (sticky && hero && offer && 'IntersectionObserver' in window) {
    var pastHero = false, offerVisible = false;
    var update = function () {
      var show = pastHero && !offerVisible;
      sticky.classList.toggle('show', show);
      sticky.setAttribute('aria-hidden', show ? 'false' : 'true');
      sticky.querySelector('a').tabIndex = show ? 0 : -1;
    };
    new IntersectionObserver(function (e) { pastHero = !e[0].isIntersecting && e[0].boundingClientRect.top < 0; update(); }).observe(hero);
    new IntersectionObserver(function (e) { offerVisible = e[0].isIntersecting; update(); }, { threshold: 0 }).observe(offer);
  }
})();
