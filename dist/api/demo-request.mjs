/*
 * POST /api/demo-request/  (con barra final: el sitio usa trailingSlash: true)
 * Recibe las solicitudes de demo de /sitio-web-para-escuelas/ y las envía por email con Resend.
 *
 * Variables de entorno (Vercel > Project > Settings > Environment Variables):
 *   RESEND_API_KEY   API key de Resend (https://resend.com).
 *   LEAD_FROM_EMAIL  Remitente en un dominio verificado en Resend, por ejemplo "Mediocielo <demos@tu-dominio>".
 *   LEAD_TO_EMAIL    Casilla que recibe las solicitudes.
 *
 * Si falta alguna, responde 503 y el formulario muestra un error con la alternativa
 * de WhatsApp. Nunca responde éxito sin que Resend haya aceptado el email.
 */

const ALLOWED_TYPES = {
  academia: 'Academia',
  escuela: 'Escuela',
  instituto: 'Instituto',
  centro_formacion: 'Centro de formación',
  otro: 'Otro',
};
const ATTR_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'gbraid', 'wbraid'];
const MIN_FILL_MS = 2500;
const THANKS_PATH = '/sitio-web-para-escuelas/gracias/';

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

function clean(v, max) {
  return String(v ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, max);
}

function oneLine(v, max) {
  return clean(v, max).replace(/\s+/g, ' ');
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

function allowedOrigin(origin) {
  if (!origin) return true; // envíos sin JS o clientes que no mandan Origin
  try {
    const host = new URL(origin).hostname;
    return host === 'mediocieloestudio.com' || host.endsWith('.mediocieloestudio.com') ||
      host.endsWith('.vercel.app') || host === 'localhost' || host === '127.0.0.1';
  } catch {
    return false;
  }
}

export function validate(input) {
  const data = {
    nombre: oneLine(input.nombre, 80),
    institucion: oneLine(input.institucion, 120),
    email: oneLine(input.email, 120).toLowerCase(),
    whatsapp: oneLine(input.whatsapp, 25),
    tipo: oneLine(input.tipo, 30),
    necesidad: clean(input.necesidad, 1000),
    consent: input.consent === true || input.consent === 'si' || input.consent === 'on',
  };
  const errors = {};
  if (data.nombre.length < 2) errors.nombre = 'Escribí tu nombre.';
  if (data.institucion.length < 2) errors.institucion = 'Escribí el nombre de la institución.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email)) errors.email = 'Escribí un email válido.';
  const digits = data.whatsapp.replace(/\D/g, '');
  if (!/^[+\d\s().-]+$/.test(data.whatsapp) || digits.length < 8 || digits.length > 15) {
    errors.whatsapp = 'Escribí un número de WhatsApp válido.';
  }
  if (!ALLOWED_TYPES[data.tipo]) errors.tipo = 'Elegí el tipo de institución.';
  if (!data.consent) errors.consent = 'Necesitamos que aceptes la política de privacidad.';
  return { data, errors };
}

function buildEmail(data, attribution, id) {
  const tipo = ALLOWED_TYPES[data.tipo];
  const waDigits = data.whatsapp.replace(/\D/g, '');
  // Celulares uruguayos escritos como 09X XXX XXX → 5989X XXX XXX
  const waNumber = waDigits.length === 9 && waDigits.startsWith('09') ? '598' + waDigits.slice(1) : waDigits;
  const waLink = `https://wa.me/${waNumber}`;
  const rows = [
    ['Nombre', data.nombre],
    ['Institución', data.institucion],
    ['Tipo', tipo],
    ['Email', data.email],
    ['WhatsApp', data.whatsapp],
    ['Qué necesita mejorar', data.necesidad || '—'],
  ];
  const attrRows = Object.entries(attribution);
  const text = [
    'Nueva solicitud de demo desde /sitio-web-para-escuelas/',
    '',
    ...rows.map(([k, v]) => `${k}: ${v}`),
    '',
    `Responder por WhatsApp: ${waLink}`,
    attrRows.length ? '\nOrigen de campaña:\n' + attrRows.map(([k, v]) => `${k}: ${v}`).join('\n') : '',
    '',
    `ID de solicitud: ${id}`,
    'Consentimiento: aceptó la política de privacidad.',
  ].join('\n');
  const html = `<h2 style="font-family:sans-serif">Nueva solicitud de demo</h2>
<table style="font-family:sans-serif;border-collapse:collapse">
${rows.map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;color:#60697b;vertical-align:top">${escapeHtml(k)}</td><td style="padding:4px 0;white-space:pre-wrap">${escapeHtml(v)}</td></tr>`).join('\n')}
</table>
<p style="font-family:sans-serif"><a href="${escapeHtml(waLink)}">Responder por WhatsApp</a></p>
${attrRows.length ? `<p style="font-family:sans-serif;color:#60697b;font-size:13px">Origen: ${attrRows.map(([k, v]) => `${escapeHtml(k)}=${escapeHtml(v)}`).join(' · ')}</p>` : ''}
<p style="font-family:sans-serif;color:#60697b;font-size:13px">ID ${escapeHtml(id)} · Aceptó la política de privacidad.</p>`;
  return { subject: `Demo: ${data.institucion} (${tipo})`, text, html };
}

async function readBody(request) {
  const type = request.headers.get('content-type') || '';
  if (type.includes('application/json')) return { body: await request.json(), isJson: true };
  if (type.includes('application/x-www-form-urlencoded') || type.includes('multipart/form-data')) {
    const fd = await request.formData();
    return { body: Object.fromEntries(fd.entries()), isJson: false };
  }
  throw new Error('unsupported content type');
}

export async function handle(request, env = process.env, send = fetch) {
  if (request.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'POST' } });
  }
  if (!allowedOrigin(request.headers.get('origin'))) return json(403, { ok: false, error: 'forbidden' });
  if (Number(request.headers.get('content-length') || 0) > 20000) return json(413, { ok: false, error: 'too_large' });

  let body;
  let isJson = true;
  try {
    ({ body, isJson } = await readBody(request));
  } catch {
    return json(400, { ok: false, error: 'bad_request' });
  }
  if (!body || typeof body !== 'object') return json(400, { ok: false, error: 'bad_request' });

  // Antispam: campo trampa y tiempo mínimo de llenado.
  const startedAt = Number(body.started_at) || 0;
  const tooFast = startedAt > 0 && Date.now() - startedAt < MIN_FILL_MS;
  if (clean(body.website, 200) || tooFast || (isJson && !startedAt)) {
    return json(422, { ok: false, error: 'rejected' });
  }

  const { data, errors } = validate(body);
  if (Object.keys(errors).length) {
    if (!isJson) return new Response('Faltan datos. Volvé atrás y revisá el formulario.', { status: 422 });
    return json(422, { ok: false, errors });
  }

  if (!env.RESEND_API_KEY || !env.LEAD_FROM_EMAIL || !env.LEAD_TO_EMAIL) {
    console.error('demo-request: faltan RESEND_API_KEY, LEAD_FROM_EMAIL o LEAD_TO_EMAIL');
    return json(503, { ok: false, error: 'not_configured' });
  }

  const attribution = {};
  const rawAttr = body.attribution && typeof body.attribution === 'object' ? body.attribution : {};
  for (const k of ATTR_KEYS) {
    const v = oneLine(rawAttr[k], 200);
    if (v) attribution[k] = v;
  }

  const id = crypto.randomUUID();
  const mail = buildEmail(data, attribution, id);

  let res;
  try {
    res = await send('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
        'User-Agent': 'mediocielo-landing/1.0',
        'Idempotency-Key': `demo-request/${id}`,
      },
      body: JSON.stringify({
        from: env.LEAD_FROM_EMAIL,
        to: env.LEAD_TO_EMAIL.split(',').map((s) => s.trim()).filter(Boolean),
        reply_to: [data.email],
        subject: mail.subject,
        text: mail.text,
        html: mail.html,
        tags: [{ name: 'source', value: 'landing_escuelas' }],
      }),
    });
  } catch (err) {
    console.error('demo-request: error de red con Resend', err && err.name);
    return json(502, { ok: false, error: 'delivery_failed' });
  }

  if (!res.ok) {
    // Se registra el estado, nunca los datos de la persona.
    console.error('demo-request: Resend respondió', res.status);
    return json(502, { ok: false, error: 'delivery_failed' });
  }

  if (!isJson) {
    return new Response(null, { status: 303, headers: { Location: THANKS_PATH } });
  }
  return json(200, { ok: true, id });
}

export default {
  fetch(request) {
    return handle(request);
  },
};
