/*
 * Landing /sitio-web-para-escuelas/ y su página /gracias/.
 * Medición (GA4, Google Ads, GTM), formulario de demo y barra fija en mobile.
 *
 * ─── CONFIGURACIÓN ────────────────────────────────────────────────────────────
 * Completá solo lo que tengas. Un campo vacío desactiva esa parte.
 *
 *  ga4Id            ID de GA4 que ya usa el sitio.
 *  gtmId            'GTM-XXXXXXX'. Si lo completás, esta página carga GTM en lugar de gtag.js
 *                   y solo envía eventos al dataLayer: GA4 y Google Ads se configuran dentro de GTM.
 *  adsId            'AW-XXXXXXXXXX' (Google Ads > Objetivos > Conversiones > Etiqueta).
 *  adsLeadLabel     Etiqueta de la conversión principal "Solicitud de demo" (generate_lead).
 *  adsWhatsappLabel Etiqueta de la conversión secundaria "Clic en WhatsApp".
 *
 * Usá una sola vía para cada conversión en Google Ads: o la etiqueta de Ads de acá,
 * o el evento clave importado desde GA4. Las dos juntas cuentan doble.
 */
(function () {
  'use strict';

  var CONFIG = {
    ga4Id: 'G-L057SJR48G',
    gtmId: '',
    adsId: '',
    adsLeadLabel: '',
    adsWhatsappLabel: ''
  };

  var LEAD_KEY = 'mc_lead';
  var ATTR_KEY = 'mc_attr';
  var ATTR_PARAMS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'gbraid', 'wbraid'];

  // ─── Carga de etiquetas ────────────────────────────────────────────────────
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  if (typeof window.gtag !== 'function') window.gtag = gtag;

  (function loadTags() {
    var s = document.createElement('script');
    s.async = true;
    if (CONFIG.gtmId) {
      window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
      s.src = 'https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(CONFIG.gtmId);
    } else {
      s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(CONFIG.ga4Id);
      window.gtag('js', new Date());
      window.gtag('config', CONFIG.ga4Id);
      if (CONFIG.adsId) window.gtag('config', CONFIG.adsId);
    }
    document.head.appendChild(s);
  })();

  // Envía un evento. Nunca recibe datos personales: solo ubicaciones y categorías.
  function track(name, params) {
    params = params || {};
    if (CONFIG.gtmId) {
      var payload = { event: name };
      for (var k in params) if (Object.prototype.hasOwnProperty.call(params, k)) payload[k] = params[k];
      window.dataLayer.push(payload);
    } else {
      window.gtag('event', name, params);
    }
  }

  function adsConversion(label, extra) {
    if (CONFIG.gtmId || !CONFIG.adsId || !label) return;
    var p = { send_to: CONFIG.adsId + '/' + label };
    if (extra) for (var k in extra) p[k] = extra[k];
    window.gtag('event', 'conversion', p);
  }

  function storage(fn) {
    try { return fn(window.sessionStorage); } catch (e) { return null; }
  }

  // ─── Atribución de campaña (se adjunta a la solicitud, no a Analytics) ─────
  (function captureAttribution() {
    var q = new URLSearchParams(window.location.search);
    var found = {};
    var any = false;
    ATTR_PARAMS.forEach(function (p) {
      var v = q.get(p);
      if (v) { found[p] = v.slice(0, 200); any = true; }
    });
    if (any) storage(function (s) { s.setItem(ATTR_KEY, JSON.stringify(found)); });
  })();

  // ─── Página de gracias: conversión principal ───────────────────────────────
  // Solo se registra si esta sesión acaba de enviar el formulario con éxito.
  // La marca se borra al leerla, así que recargar o entrar directo no cuenta.
  if (document.body && document.body.hasAttribute('data-lead-confirmation')) {
    var raw = storage(function (s) {
      var v = s.getItem(LEAD_KEY);
      s.removeItem(LEAD_KEY);
      return v;
    });
    if (raw) {
      var lead = {};
      try { lead = JSON.parse(raw) || {}; } catch (e) { lead = {}; }
      if (lead.id) {
        track('generate_lead', { form_id: 'demo_escuelas', institution_type: lead.type || 'sin_dato' });
        adsConversion(CONFIG.adsLeadLabel, { transaction_id: lead.id });
      }
    }
  }

  // ─── Clics: WhatsApp y CTA de demo ─────────────────────────────────────────
  var waConversionSent = false;
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a') : null;
    if (!a) return;
    var href = a.getAttribute('href') || '';
    if (/(^|\/\/)(api\.whatsapp\.com|wa\.me)\//.test(href)) {
      track('whatsapp_click', { link_location: a.getAttribute('data-track-location') || 'contenido' });
      if (!waConversionSent) {
        waConversionSent = true;
        adsConversion(CONFIG.adsWhatsappLabel);
      }
      return;
    }
    var cta = a.getAttribute('data-demo-cta');
    if (cta) track('demo_cta_click', { cta_location: cta });
  });

  // ─── Formulario ────────────────────────────────────────────────────────────
  function initForm() {
    var form = document.getElementById('demo-form');
    if (!form) return;

    var alertBox = document.getElementById('demo-form-alert');
    var submitBtn = form.querySelector('button[type="submit"]');
    var submitLabel = submitBtn.querySelector('.ms-submit-label');
    var defaultLabel = submitLabel.textContent.replace(/\s+/g, ' ').trim();
    var thanksUrl = form.getAttribute('data-thanks-url');
    var sending = false;
    var started = false;

    form.elements.started_at.value = String(Date.now());

    form.addEventListener('focusin', function () {
      if (started) return;
      started = true;
      track('form_start', { form_id: 'demo_escuelas' });
    });

    var MESSAGES = {
      nombre: 'Escribí tu nombre.',
      institucion: 'Escribí el nombre de la institución.',
      email: 'Escribí un email válido, por ejemplo nombre@institucion.edu.uy.',
      whatsapp: 'Escribí un número de WhatsApp válido, por ejemplo 099 123 456.',
      tipo: 'Elegí el tipo de institución.',
      consent: 'Para enviarte la demo necesitamos que aceptes la política de privacidad.'
    };

    function value(name) {
      var el = form.elements[name];
      return el ? String(el.value || '').trim() : '';
    }

    function validate() {
      var errors = {};
      if (value('nombre').length < 2) errors.nombre = MESSAGES.nombre;
      if (value('institucion').length < 2) errors.institucion = MESSAGES.institucion;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value('email'))) errors.email = MESSAGES.email;
      var digits = value('whatsapp').replace(/\D/g, '');
      if (!/^[+\d\s().-]+$/.test(value('whatsapp')) || digits.length < 8 || digits.length > 15) errors.whatsapp = MESSAGES.whatsapp;
      if (!value('tipo')) errors.tipo = MESSAGES.tipo;
      if (!form.elements.consent.checked) errors.consent = MESSAGES.consent;
      return errors;
    }

    function setFieldError(name, msg) {
      var el = form.elements[name];
      var box = document.getElementById('f-' + name + '-err');
      if (!el || !box) return;
      box.textContent = msg || '';
      if (msg) el.setAttribute('aria-invalid', 'true');
      else el.removeAttribute('aria-invalid');
    }

    function clearErrors() {
      ['nombre', 'institucion', 'email', 'whatsapp', 'tipo', 'necesidad', 'consent'].forEach(function (n) { setFieldError(n, ''); });
      alertBox.hidden = true;
      alertBox.innerHTML = '';
    }

    function showAlert(html) {
      alertBox.innerHTML = html;
      alertBox.hidden = false;
      alertBox.focus();
    }

    function setSending(on) {
      sending = on;
      submitBtn.disabled = on;
      submitBtn.setAttribute('aria-busy', on ? 'true' : 'false');
      submitLabel.textContent = on ? 'Enviando…' : defaultLabel;
    }

    // Si un campo mostraba un error, lo quita apenas el valor es válido, mientras se escribe.
    // No se hace al salir del campo: el texto que desaparece movería el formulario debajo
    // del cursor y el clic siguiente (por ejemplo, en la casilla de consentimiento) se perdería.
    function revalidate(e) {
      var n = e.target && e.target.name;
      if (!n || e.target.getAttribute('aria-invalid') !== 'true') return;
      if (!validate()[n]) setFieldError(n, '');
    }
    form.addEventListener('input', revalidate);
    form.addEventListener('change', revalidate);

    var WA_FALLBACK = '<a href="https://wa.me/59892646464?text=Hola%2C%20quiero%20una%20demo%20de%20Mediocielo%20Students" data-track-location="form_error" target="_blank" rel="noopener">escribinos por WhatsApp</a>';

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (sending) return;
      clearErrors();

      var errors = validate();
      var names = Object.keys(errors);
      if (names.length) {
        names.forEach(function (n) { setFieldError(n, errors[n]); });
        var first = form.elements[names[0]];
        if (first && first.focus) first.focus();
        return;
      }

      var attr = storage(function (s) { return JSON.parse(s.getItem(ATTR_KEY) || '{}'); }) || {};
      var data = {
        nombre: value('nombre'),
        institucion: value('institucion'),
        email: value('email'),
        whatsapp: value('whatsapp'),
        tipo: value('tipo'),
        necesidad: value('necesidad'),
        consent: form.elements.consent.checked,
        website: value('website'),
        started_at: Number(form.elements.started_at.value) || 0,
        page: window.location.pathname,
        attribution: attr
      };

      setSending(true);

      fetch(form.getAttribute('action'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(data)
      }).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (json) {
          return { status: res.status, ok: res.ok, json: json };
        });
      }).then(function (r) {
        if (r.ok && r.json && r.json.ok === true && r.json.id) {
          var saved = storage(function (s) {
            s.setItem(LEAD_KEY, JSON.stringify({ id: r.json.id, type: data.tipo }));
            return true;
          });
          if (!saved) {
            // Sin sessionStorage: se registra acá, ya confirmado por el servidor.
            track('generate_lead', { form_id: 'demo_escuelas', institution_type: data.tipo });
            adsConversion(CONFIG.adsLeadLabel, { transaction_id: r.json.id });
          }
          window.location.assign(thanksUrl);
          return;
        }
        setSending(false);
        if (r.status === 422 && r.json && r.json.errors) {
          var fieldNames = Object.keys(r.json.errors);
          fieldNames.forEach(function (n) { setFieldError(n, r.json.errors[n]); });
          if (fieldNames.length && form.elements[fieldNames[0]]) form.elements[fieldNames[0]].focus();
          else showAlert('Revisá los datos e intentá de nuevo, o ' + WA_FALLBACK + '.');
          return;
        }
        showAlert('No pudimos enviar tu solicitud. Probá de nuevo en unos minutos o ' + WA_FALLBACK + '.');
      }).catch(function () {
        setSending(false);
        showAlert('No hay conexión o el servidor no respondió. Revisá tu conexión y probá de nuevo, o ' + WA_FALLBACK + '.');
      });
    });
  }

  // ─── Barra fija en mobile ──────────────────────────────────────────────────
  // Aparece cuando ya no se ven los botones del hero y se oculta al llegar al formulario.
  function initStickyBar() {
    var bar = document.getElementById('ms-sticky-cta');
    var hero = document.getElementById('hero-ctas');
    var formSection = document.getElementById('solicitar-demo');
    if (!bar || !hero || !formSection || !('IntersectionObserver' in window)) return;
    var heroVisible = true;
    var formVisible = false;
    function update() { bar.classList.toggle('is-visible', !heroVisible && !formVisible); }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.target === hero) heroVisible = en.isIntersecting;
        else formVisible = en.isIntersecting;
      });
      update();
    });
    io.observe(hero);
    io.observe(formSection);
  }

  // Cierra el menú lateral de mobile al tocar un enlace interno (#seccion).
  function initMenuAnchors() {
    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('.offcanvas-nav a[href^="#"]') : null;
      if (!a || !window.bootstrap || !window.bootstrap.Offcanvas) return;
      var panel = a.closest('.offcanvas-nav');
      var inst = window.bootstrap.Offcanvas.getInstance(panel);
      if (inst) inst.hide();
    });
  }

  function init() {
    initForm();
    initStickyBar();
    initMenuAnchors();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
