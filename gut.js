(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var cfg = JSON.parse($('offer-config').textContent);
  var product = function (k) { return k === 'set' ? cfg.set : cfg.books[k]; };

  /* ---------- Pick a number (nine samples; the rest is only in the book) ---------- */
  var picks = JSON.parse($('pick-data').textContent), told = false;
  $('pick').addEventListener('click', function (e) {
    var b = e.target.closest('.chip'); if (!b) return;
    var n = b.dataset.n, p = picks[n];
    document.querySelectorAll('.chip').forEach(function (c) { c.setAttribute('aria-pressed', String(c === b)); });
    $('pick-card').dataset.kind = p[0];
    $('pick-num').textContent = n; $('pick-kind').textContent = p[1]; $('pick-name').textContent = p[2]; $('pick-note').textContent = p[3];
    if (p[0] === 'recipe') { var i = $('pick-img'); i.src = '/assets/gut/r-' + (n < 10 ? '0' : '') + n + '.webp'; i.alt = 'Photo from recipe ' + n; $('pick-fiber').textContent = p[4] + ' g'; }
    if (!told) { told = true; mark('pick_number'); }
  });

  /* ---------- Measurement: only on the real site and only after Accept ---------- */
  var KEY = 'ek_consent_v1', measuring = false, live = /(^|\.)evelynseverydaykitchen\.com$/.test(location.hostname);
  function getConsent() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function setConsent(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  function mark(name) { try { if (window.clarity) window.clarity('event', name); } catch (e) {} }
  function load(src) { var s = document.createElement('script'); s.async = true; s.src = src; document.head.appendChild(s); }
  function startMeasurement() {
    if (measuring || !live) return; measuring = true;
    if (cfg.clarity_id) {
      window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
      load('https://www.clarity.ms/tag/' + cfg.clarity_id);
      window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
      window.clarity('set', 'pagina', 'gut_2027');
    }
    if (cfg.meta_pixel_id && !window.fbq) {
      var n = window.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      window._fbq = n; n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
      load('https://connect.facebook.net/en_US/fbevents.js');
      n('init', cfg.meta_pixel_id); n('track', 'PageView');
      n('track', 'ViewContent', { content_name: cfg.set.title, value: cfg.set.price, currency: 'USD' });
    }
  }
  var banner = $('cookie');
  function showBanner(on) { banner.hidden = !on; document.body.classList.toggle('cookie-open', on); }
  var choice = getConsent();
  if (choice === 'granted') startMeasurement(); else if (choice !== 'denied') showBanner(true);

  /* ---------- Clicks ---------- */
  var toastTimer;
  document.addEventListener('click', function (e) {
    var c = e.target.closest('[data-consent]');
    if (c) { setConsent(c.dataset.consent); showBanner(false); if (c.dataset.consent === 'granted') startMeasurement(); else if (measuring) location.reload(); return; }
    if (e.target.closest('[data-cookie-settings]')) { showBanner(true); return; }
    var a = e.target.closest('a[data-track]'); if (!a) return;
    mark(a.dataset.track);
    if (!a.dataset.buy) return;
    var p = product(a.dataset.buy);
    if (/^PENDING/.test(p.checkout)) {
      e.preventDefault(); var t = $('toast'); t.textContent = 'Preview: the checkout for “' + p.title + '” isn’t connected yet.'; t.hidden = false;
      clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.hidden = true; }, 3500); return;
    }
    try { if (window.fbq) window.fbq('track', 'InitiateCheckout', { content_name: p.title, value: p.price, currency: 'USD' }); } catch (err) {}
  });
  document.addEventListener('toggle', function (e) { if (e.target.tagName === 'DETAILS' && e.target.open) mark('open_' + (e.target.dataset.id || 'faq')); }, true);

  /* ---------- Buy bar on phones: after the first button, hidden while the offer is on screen ---------- */
  var sticky = $('sticky'), past = false, atOffer = false;
  function update() { var on = past && !atOffer; sticky.classList.toggle('show', on); sticky.setAttribute('aria-hidden', String(!on)); sticky.querySelector('a').tabIndex = on ? 0 : -1; }
  new IntersectionObserver(function (e) { past = !e[0].isIntersecting && e[0].boundingClientRect.top < 0; update(); }).observe(document.querySelector('.hero-buy'));
  new IntersectionObserver(function (e) { atOffer = e[0].isIntersecting; update(); }).observe($('offer'));
})();
