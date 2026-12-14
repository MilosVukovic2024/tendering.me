/* Mjerenje na stranicama izvještaja i obrazaca, bez ličnih podataka.
   Događaji idu u dataLayer (za Google Tag Manager / GA4 kad se doda), u gtag ako je učitan
   i u Meta piksel kao prilagođeni događaji (tm_view_report, tm_begin_checkout …).
   Donja traka na telefonu (.mbar) se sklanja dok je obrazac na ekranu. */
(function () {
  var page = location.pathname.replace(/\/+$/, '/') || '/';
  window.dataLayer = window.dataLayer || [];
  function tm(ev, p) {
    p = p || {}; p.page = page;
    try { window.dataLayer.push(Object.assign({ event: ev }, p)) } catch (e) {}
    try { if (window.gtag) window.gtag('event', ev, p) } catch (e) {}
    try { if (window.fbq) window.fbq('trackCustom', 'tm_' + ev, p) } catch (e) {}
  }
  window.tm = tm;

  var PROIZVOD = { '/izvjestaji/': 'pregled', '/kartica/': 'kartica', '/detaljan-izvjestaj/': 'detaljan', '/premium/': 'premium', '/posaljite-tender/': 'tender' };
  tm('view_report', { proizvod: PROIZVOD[page] || page });

  // Izbor paketa i pregled primjera
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href]');
    if (!a) return;
    var h = a.getAttribute('href');
    if (/#(narudzba|razgovor)$/.test(h)) tm('select_plan', { cilj: h });
    else if (/#(primjer|sadrzaj|dk-naslov)$/.test(h)) tm('view_sample', { cilj: h });
  });

  // Početak popunjavanja i greške u obrascima
  var started = {};
  document.addEventListener('focusin', function (e) {
    var f = e.target.closest('form');
    if (!f || !f.id || started[f.id]) return;
    started[f.id] = 1; tm('begin_checkout', { obrazac: f.id });
    // Standardni Meta događaj za optimizaciju kampanja: početak narudžbe izvještaja
    var V = { '/kartica/': ['Kartica', 99], '/detaljan-izvjestaj/': ['Detaljan izvještaj', 299], '/premium/': ['Premium izvještaj', 1990] }[page];
    if (f.id === 'order' && V) try { window.fbq && window.fbq('track', 'InitiateCheckout', { content_name: V[0], value: V[1], currency: 'EUR' }) } catch (e) {}
  });
  document.addEventListener('submit', function (e) {
    var f = e.target;
    setTimeout(function () {
      var bad = f.querySelectorAll('.f.bad').length;
      if (bad) tm('form_error', { obrazac: f.id, polja: bad });
    }, 0);
  }, true);

  // Potvrđene narudžbe (stranice šalju ove događaje kad skripta potvrdi prijem)
  // Google Ads konverzije: oznaka (label) i vrijednost po događaju; šalje se samo ako je Google tag učitan.
  var ADS = 'AW-977959178';
  var KONV = {
    'kartica:narudzba':  ['_yvhCNCooswdEIryqdID', 99],
    'kartica:detaljna':  ['_yvhCNCooswdEIryqdID', 299],
    'detaljan:narudzba': ['_yvhCNCooswdEIryqdID', 299],
    'premium:narudzba':  ['_yvhCNCooswdEIryqdID', 1990],
    'premium:razgovor':  ['7WEhCNOooswdEIryqdID', 1],
    'tender:poslat':     ['7WEhCNOooswdEIryqdID', 1]
  };
  Object.keys(KONV).forEach(function (k) {
    window.addEventListener(k, function () {
      tm(k === 'premium:razgovor' ? 'generate_lead' : 'submit_order', { vrsta: k });
      var c = KONV[k];
      if (!c[0] || c[0].indexOf('__') === 0) return;
      try { window.gtag && window.gtag('event', 'conversion', { send_to: ADS + '/' + c[0], value: c[1], currency: 'EUR' }) } catch (e) {}
    });
  });

  // Donja traka: sklanja se dok je obrazac vidljiv
  var bar = document.querySelector('.mbar');
  if (bar && 'IntersectionObserver' in window) {
    document.body.classList.add('has-mbar');
    var seen = new Set();
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (x) { x.isIntersecting ? seen.add(x.target) : seen.delete(x.target) });
      bar.classList.toggle('off', seen.size > 0);
    }, { threshold: 0, rootMargin: '0px 0px -30% 0px' });
    document.querySelectorAll('form, [data-mbar-hide]').forEach(function (el) { io.observe(el) });
  } else if (bar) document.body.classList.add('has-mbar');
})();
