# Pendientes SEO — mediocieloestudio.com

Actualizado: 29/11/2026. Estos pendientes ya no se muestran en el sitio. En el código cada uno quedó como comentario `<!-- TODO: … -->` en la página correspondiente, así que podés encontrarlos todos con `grep -rn "TODO" dist --include=*.html`.

## 1. Confirmar afirmaciones del producto (ya publicadas)
Estas frases están online. Si alguna no es exacta, hay que corregir el texto.

- [ ] **WhatsApp** (`/whatsapp-para-institutos/`): tiempos reales de cada recordatorio (el texto dice "a los pocos días") y que, al inscribirse, la persona sale del seguimiento automático.
- [ ] **Inscripciones** (`/inscripciones-online-institutos/`): que después del formulario sale un mensaje automático por WhatsApp. Confirmar también si el formulario admite pago online o subida de documentos; si es así, sumarlo a la página y al FAQ.
- [ ] **Idiomas** (`/institutos/idiomas/`): que el sistema envía los pasos de la prueba de nivel por WhatsApp.
- [ ] **Academias** (`/institutos/academias/`): recordatorios automáticos de inicio, simulacros y fechas de examen.
- [ ] **Formación profesional** (`/institutos/formacion-profesional/`): que al cargar una edición en el panel la web se actualiza sola.
- [ ] **WhatsApp, FAQ**: que en la mayoría de los casos el número actual se puede migrar a la API oficial, y que la cantidad de usuarios se define según el equipo.

## 2. Datos reales para sumar en cada página
- [ ] **WhatsApp**: un dato real de tiempos de respuesta o consultas atendidas (por ejemplo, de Humanizar) y, si hay, un testimonio con nombre y permiso.
- [ ] **WhatsApp**: video demo de 60 a 90 s (alguien escribe → respuesta automática → recordatorio a los 2 días → aviso al equipo) o capturas reales de la bandeja, con alt descriptivo. Subir el video a YouTube con título optimizado.
- [ ] **Inscripciones**: capturas reales del formulario y del tablero de cupos (por ejemplo, de Humanizar, con datos anonimizados).
- [ ] **Enfermería**: resultados de Humanizar (consultas por mes, inscriptos, tiempo de respuesta antes y después), una cita de la dirección con permiso y la URL de su sitio público.
- [ ] **Idiomas**: caso o testimonio de un cliente de idiomas, si existe.
- [ ] **Academias**: un dato real de una academia cliente (consultas en temporada alta, tiempo de respuesta), si existe.
- [ ] **Formación profesional**: caso o testimonio de un centro cliente, o un dato de interesados reactivados con la alerta de nueva edición.
- [ ] **Hub** (`/sitio-web-para-escuelas/`): enlazar el sitio público de Humanizar cuando la URL esté confirmada.
- [ ] **Hub**: completar apellido y años de experiencia en la tarjeta de Christian junto al formulario de demo (hoy dicen `[Apellido]` y `[X] años`).

## 3. Caso Humanizar (`/casos/humanizar/`)
La página existe con `noindex`, está fuera del sitemap y **no tiene enlaces desde el sitio** (saqué el botón "Leer el caso" del hub y de enfermería). Para publicarla:
- [ ] Contexto: ciudad, años de trayectoria, cantidad de cursos y turnos, tamaño del equipo que atiende consultas.
- [ ] Problema: consultas por mes, tiempo de respuesta promedio antes, cómo controlaban cupos y pagos, qué se perdía.
- [ ] Resultados con números reales: tiempo de respuesta antes y después, consultas atendidas, inscripciones, horas ahorradas.
- [ ] Una cita de la dirección, con nombre y permiso.
- [ ] Al completarla: quitar `noindex`, sumar la URL a `dist/sitemap.xml` y volver a poner el botón "Leer el caso" en el hub y en enfermería.

## 4. Blog: un dato propio por artículo
El plan pide que cada artículo tenga un dato, un ejemplo o una experiencia tuya.
- [ ] **Consultas de WhatsApp perdidas**: cuántas consultas sin respuesta encontraron en un instituto cliente, o cuánto bajó el tiempo de respuesta.
- [ ] **WhatsApp Business o API**: un ejemplo real del costo mensual de Meta para un instituto típico (cantidad de mensajes y monto), verificado con la tabla de precios vigente.
- [ ] **Llenar los cupos de un curso**: con cuánta anticipación se inscribe la mayoría, según un instituto cliente.
- [ ] **7 mensajes de seguimiento**: qué mensaje funcionó mejor (por ejemplo, el porcentaje de respuesta al aviso de nueva edición) o un ejemplo real anonimizado.
- [ ] **Conseguir más alumnos**: tiempo de respuesta antes y después en un cliente, o qué porcentaje de consultas llega fuera de horario.
- [ ] **CRM para academias**: una academia que dejó de usar su CRM, o cuánto tiempo por semana llevaba cargar consultas a mano.
- [ ] **En los 6 artículos**: confirmar autor y fecha de publicación (hoy dicen "el equipo de Medio Cielo · 29/11/2026", también en el JSON-LD).
- [ ] Artículos que faltan de la tabla del plan: **6. Checklist de la web de un instituto de enfermería** y **8. Caso Humanizar** (depende del punto 3).

## 5. Técnico
- [ ] **Home, `LocalBusiness`**: sumar `address` (PostalAddress) con la misma dirección del Perfil de Empresa en Google, y su enlace de Maps en `sameAs`. El enlace `share.google` no se puede leer: pasar la dirección a mano o el enlace largo de Google Maps.
- [ ] **og:image propia de 1200×630** (JPG o PNG) para cada página. El hub ya tiene `hero-school-og.jpg`; el resto usa `devices3@2x.png` o el mockup de Humanizar.
- [ ] **Google Search Console**: verificar el dominio y enviar `https://mediocieloestudio.com/sitemap.xml`.
- [ ] **GA4**: marcar el evento `click_demo` como evento clave.
- [ ] **PageSpeed Insights** en mobile: LCP < 2,5 s y CLS < 0,1 en el hub y los nichos.
- [ ] **Rich Results Test** en el hub, un nicho y un artículo.
- [ ] **Redirecciones**: `/index.html` responde 308 (Vercel aplica `cleanUrls` antes que el 301 de `vercel.json`). Google lo trata igual que un 301; no hace falta cambiarlo.

## 6. Palabras clave
- [ ] Pasar las 15 palabras clave por **Google Keyword Planner** (Uruguay) y ajustar prioridades. Hoy los volúmenes no están verificados.
- [ ] Si "cuánto cuesta la API de WhatsApp" tiene volumen propio, hacer un artículo aparte con precios reales de Meta (hoy es una sección del artículo de Business o API).

## 7. SEO local y autoridad (del plan; no depende del código)
- [ ] Perfil de Empresa en Google: categoría principal "Diseñador de sitios web" y secundaria "Servicio de marketing"; sumar los servicios "WhatsApp automático para institutos" y "Web para escuelas"; fotos y un post por mes.
- [ ] Reseñas en Google de Humanizar, Escuela Horizonte y cada cliente nuevo, idealmente mencionando el servicio. Meta: 5 o más.
- [ ] Directorios con el mismo nombre, teléfono y URL: Clutch, GoodFirms, Páginas Amarillas Uruguay, Cámara de Comercio.
- [ ] "Sitio hecho por Mediocielo" en el pie de las webs de institutos clientes, enlazando al hub.
- [ ] Gremios de institutos privados y de enfermería en Uruguay: ofrecer una charla o un artículo invitado.
- [ ] LinkedIn: publicar cada artículo como post nativo, con el enlace en el primer comentario.
- [ ] Prospección: en los correos en frío, enlazar a la página del nicho del destinatario, no a la home.
- [ ] Plantillas descargables ("10 respuestas de WhatsApp para institutos") como imán de prospectos.
- [ ] Semana 12: revisar Search Console y decidir qué páginas reforzar y qué nicho priorizar.

## 8. Landing de Google Ads (`/sitio-web-para-escuelas/`) — antes de publicar
- [ ] **Formulario**: en Vercel > Settings > Environment Variables cargar `RESEND_API_KEY`, `LEAD_FROM_EMAIL` (remitente en un dominio verificado en Resend) y `LEAD_TO_EMAIL` (casilla que recibe las solicitudes). Sin ellas el formulario muestra un error y ofrece WhatsApp; nunca simula éxito.
- [ ] **Preview de Vercel**: enviar una solicitud real y confirmar que llega el email y que se abre `/sitio-web-para-escuelas/gracias/`. Confirmar que `/api/demo-request` responde con `trailingSlash: true` (Root Directory del proyecto = `dist`).
- [ ] **Google Ads**: completar `adsId`, `adsLeadLabel` y `adsWhatsappLabel` al principio de `dist/assets/js/escuelas-landing.js`. Usar una sola vía por conversión (etiqueta de Ads **o** evento importado desde GA4).
- [ ] **GA4**: marcar `generate_lead` como evento clave (principal) y `whatsapp_click` (secundario). En esta landing `whatsapp_click` reemplaza a `click_demo`.
- [ ] **GA4 > Flujos de datos > Medición mejorada**: desactivar "Interacciones con formularios"; si no, GA4 manda su propio `form_start`/`form_submit` y se duplican.
- [ ] **GTM** (opcional): si se usa, completar `gtmId` en el mismo archivo y configurar GA4 y Ads dentro de GTM con los eventos del dataLayer.
- [ ] **Política de privacidad** (`/politica-de-privacidad/`): revisar con asesoría legal, completar razón social y RUT si corresponde e inscribir la base de datos ante la URCDP.
- [ ] **PageSpeed Insights** en mobile después de publicar (LCP < 2,5 s, CLS < 0,1).
