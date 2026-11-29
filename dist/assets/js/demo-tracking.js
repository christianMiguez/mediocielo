// Envía un evento de GA4 cada vez que alguien hace clic en un enlace de WhatsApp ("Pedí una demo").
// En GA4, marcá el evento "click_demo" como evento clave para verlo como conversión.
document.addEventListener('click', function (e) {
  var link = e.target.closest && e.target.closest('a[href*="api.whatsapp.com"], a[href*="wa.me/"]');
  if (!link || typeof window.gtag !== 'function') return;
  window.gtag('event', 'click_demo', {
    link_text: (link.textContent || link.getAttribute('aria-label') || '').trim().slice(0, 80),
    page_path: window.location.pathname,
  });
});
