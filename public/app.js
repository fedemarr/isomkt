import { createAgenda } from './agenda.js';
import { createStudio } from './studio.js';

/* ==========================================================================
   Íconos (trazo 1.7, 24 px)
   ========================================================================== */
const paths = {
  brand: '<path d="M4 5h16l-6 6H4zm0 8h8l-6 6H4zm12 0h4v6h-4z" fill="currentColor" stroke="none"/>',
  inbox: '<path d="M3.5 13.5 6 5.5h12l2.5 8v5h-17z"/><path d="M3.5 13.5h5l1 2h5l1-2h5"/>',
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r=".8"/><circle cx="4.5" cy="12" r=".8"/><circle cx="4.5" cy="18" r=".8"/>',
  image: '<rect x="3.5" y="4" width="17" height="16" rx="2.5"/><circle cx="9" cy="9.5" r="1.6"/><path d="m4 17 4.5-4.5 3 3 3.5-4 5.5 6"/>',
  calendar: '<rect x="3.5" y="5.5" width="17" height="15" rx="2.5"/><path d="M8 3.5v4m8-4v4M3.5 10.5h17"/>',
  megaphone: '<path d="M4 10v4h3.5l6 4.5v-13L7.5 10z"/><path d="m7.5 14 1.5 5.5M17.5 9.5a3.5 3.5 0 0 1 0 5"/>',
  'check-circle': '<circle cx="12" cy="12" r="8.5"/><path d="m8.5 12 2.3 2.3 4.7-4.6"/>',
  check: '<path d="m5 12.5 4.2 4.2L19 7"/>',
  chevron: '<path d="m9.5 6 6 6-6 6"/>',
  'chevron-down': '<path d="m6 9.5 6 6 6-6"/>',
  'arrow-right': '<path d="M5 12h14m-5-5 5 5-5 5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 4.5 4.5"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v5l3 2"/>',
  pause: '<path d="M9 5.5v13m6-13v13"/>',
  play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke="none"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  edit: '<path d="M14 5.5 18.5 10M4.5 19.5l1-5L15 5l4 4-9.5 9.5z"/>',
  upload: '<path d="M12 16V4.5m-4.5 4.5L12 4.5 16.5 9M4.5 15v3a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-3"/>',
  download: '<path d="M12 4.5V16m-4.5-4.5L12 16l4.5-4.5M4.5 15v3a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-3"/>',
  switch: '<path d="M16 3.5 19.5 7 16 10.5M19.5 7h-11a4 4 0 0 0-4 4M8 20.5 4.5 17 8 13.5M4.5 17h11a4 4 0 0 0 4-4"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 8.5-8.5M16 7l2.5 2.5M14 9l2 2"/>',
  message: '<path d="M20 12a8 8 0 0 1-11.8 7L4 20l1.1-4A8 8 0 1 1 20 12z"/>',
  history: '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 9"/><path d="M4.5 4.5V9H9M12 8v4.5l3 1.5"/>',
  wand: '<path d="m4 20 11-11m2-5v3m-1.5-1.5h3M19 10v2m-1-1h2M10 3.5v2m-1-1h2"/><path d="m14 7 3 3"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8v.2"/>',
  alert: '<path d="M12 4 2.8 19.5h18.4z"/><path d="M12 10v4.5m0 2.5v.2"/>',
  sparkle: '<path d="M12 3.5c.6 4.3 2.2 5.9 6.5 6.5-4.3.6-5.9 2.2-6.5 6.5-.6-4.3-2.2-5.9-6.5-6.5 4.3-.6 5.9-2.2 6.5-6.5zM18.5 15.5c.3 1.9 1 2.6 2.9 2.9-1.9.3-2.6 1-2.9 2.9-.3-1.9-1-2.6-2.9-2.9 1.9-.3 2.6-1 2.9-2.9z"/>',
  undo: '<path d="M9 14 4.5 9.5 9 5"/><path d="M4.5 9.5H15a4.5 4.5 0 0 1 0 9h-3"/>',
  redo: '<path d="m15 14 4.5-4.5L15 5"/><path d="M19.5 9.5H9a4.5 4.5 0 0 0 0 9h3"/>',
  type: '<path d="M5 7V5h14v2M12 5v14m-3 0h6"/>',
  square: '<rect x="4.5" y="4.5" width="15" height="15" rx="2.5"/>',
  sliders: '<path d="M4 7h9m4 0h3M4 17h3m4 0h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  film: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M7.5 4.5v15m9-15v15M3.5 9h4m9 0h4m-17 6h4m9 0h4"/>',
  trash: '<path d="M4.5 7h15M10 11v6m4-6v6M6 7l1 12.5h10L18 7M9 7V4.5h6V7"/>',
  'arrow-up': '<path d="M12 19V5m-6 6 6-6 6 6"/>',
  'arrow-down': '<path d="M12 5v14m-6-6 6 6 6-6"/>',
  flip: '<path d="M12 3.5v17M9 7 4 17h5zm6 0 5 10h-5z"/>',
  'align-left': '<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>',
  'align-center': '<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>',
  'align-right': '<path d="M4 6h16M10 10h10M4 14h16M10 18h10"/>',
  flask: '<path d="M9.5 3.5h5M10 3.5v6L5 18.5A1.5 1.5 0 0 0 6.3 20.5h11.4a1.5 1.5 0 0 0 1.3-2L14 9.5v-6M7.5 15h9"/>'
};
const icon = name => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (paths[name] || '') + '</svg>';
const $ = selector => document.querySelector(selector);
const safe = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
document.querySelectorAll('[data-icon]').forEach(node => { node.innerHTML = icon(node.dataset.icon); });

/* ==========================================================================
   Datos de referencia
   ========================================================================== */
const statusLabels = { requested: 'Pedido', review: 'En revisión', changes: 'Con cambios', approved: 'Aprobada', scheduled: 'Programada' };
const formatLabels = { foto: 'Foto', reel: 'Reel', historia: 'Historia' };
const isVideo = item => item.format === 'reel' || String(item.mime || '').startsWith('video/');
const dueDay = new Intl.DateTimeFormat('es-AR', { timeZone: 'UTC', day: 'numeric', month: 'short' });
const todayAR = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Argentina/Buenos_Aires', dateStyle: 'short' }).format(new Date());
/* Urgencia según la fecha de publicación prevista. Las programadas ya no apuran. */
function dueInfo(item) {
  if (!item.due) return null;
  const days = Math.round((Date.parse(item.due + 'T00:00:00Z') - Date.parse(todayAR() + 'T00:00:00Z')) / 86400000);
  const date = dueDay.format(new Date(item.due + 'T00:00:00Z')).replace('.', '');
  if (item.status === 'scheduled') return { days, cls: 'calm', label: 'Fecha ' + date };
  if (days < 0) return { days, cls: 'overdue', label: 'Atrasada · ' + date };
  if (days === 0) return { days, cls: 'today', label: 'Para hoy' };
  if (days === 1) return { days, cls: 'soon', label: 'Para mañana' };
  if (days <= 3) return { days, cls: 'soon', label: 'En ' + days + ' días · ' + date };
  return { days, cls: 'later', label: 'Para el ' + date };
}
const dueChip = item => { const info = dueInfo(item); return info ? '<span class="due ' + info.cls + '">' + icon('calendar') + info.label + '</span>' : ''; };
const priority = (a, b) => {
  const active = item => item.due && item.status !== 'scheduled' ? 0 : 1;
  return active(a) - active(b) || (active(a) === 0 ? a.due.localeCompare(b.due) : 0) || b.updated.localeCompare(a.updated);
};
const filters = { all: 'Todas', requested: 'Pedidos', review: 'En revisión', changes: 'Con cambios', approved: 'Aprobadas', scheduled: 'Programadas' };
const pages = {
  aprobaciones: { label: 'Aprobaciones', short: 'Aprobar', icon: 'inbox' },
  contenido: { label: 'Contenido', short: 'Contenido', icon: 'grid' },
  estudio: { label: 'Estudio', short: 'Estudio', icon: 'wand' },
  biblioteca: { label: 'Fotos de campaña', short: 'Fotos', icon: 'image' },
  calendario: { label: 'Agenda', short: 'Agenda', icon: 'calendar' },
  campanas: { label: 'Meta Ads', short: 'Meta Ads', icon: 'megaphone' }
};
const access = {
  designer: ['contenido', 'estudio', 'biblioteca'],
  executive: ['aprobaciones', 'contenido', 'estudio', 'biblioteca', 'calendario', 'campanas'],
  client: ['aprobaciones', 'contenido', 'calendario']
};
const roles = {
  designer: { initials: 'DI', blurb: 'Subís fotos, Reels e historias, editás fotos en el Estudio y resolvés primero lo más urgente.' },
  executive: { initials: 'CM', blurb: 'Coordinás el contenido, programás las piezas aprobadas y preparás la pauta.' },
  client: { initials: 'CL', blurb: 'Revisás cada pieza: ✓ para aprobar o ✗ con un comentario. En la Agenda ves todo por fecha.' }
};
const messages = { requested: 'Pedido creado', submitted: 'Enviada a revisión', approved: 'Aprobada', changes: 'Cambios solicitados', scheduled: 'Programada', unscheduled: 'Programación cancelada' };
const zone = 'America/Argentina/Buenos_Aires';
const shortDate = new Intl.DateTimeFormat('es-AR', { timeZone: zone, day: 'numeric', month: 'short' });
const fullDate = new Intl.DateTimeFormat('es-AR', { timeZone: zone, weekday: 'long', day: 'numeric', month: 'long' });
const time = new Intl.DateTimeFormat('es-AR', { timeZone: zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const timestamp = value => shortDate.format(new Date(value)) + ' · ' + time.format(new Date(value));
const arInputDate = new Intl.DateTimeFormat('sv-SE', { timeZone: zone, dateStyle: 'short', timeStyle: 'short' });
const relative = new Intl.RelativeTimeFormat('es-AR', { numeric: 'auto' });
const objectives = { awareness: 'Reconocimiento', traffic: 'Tráfico', engagement: 'Interacción' };
const price = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', currencyDisplay: 'code', maximumFractionDigits: 0 });
const priceExact = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', currencyDisplay: 'code' });
const campaignDate = new Intl.DateTimeFormat('es-AR', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' });
const campaignDateShort = new Intl.DateTimeFormat('es-AR', { timeZone: 'UTC', day: 'numeric', month: 'short' });
const campaignState = { draft: 'Borrador', paused: 'En pausa' };

function ago(value) {
  const seconds = (new Date(value).getTime() - Date.now()) / 1000;
  for (const [unit, size] of [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]]) {
    if (Math.abs(seconds) >= size) return relative.format(Math.round(seconds / size), unit);
  }
  return 'recién';
}
const capitalize = text => text.charAt(0).toLocaleUpperCase('es-AR') + text.slice(1);
const plural = (count, one, many) => count + ' ' + (count === 1 ? one : many);

/* ==========================================================================
   Estado
   ========================================================================== */
const modal = $('#modal');
const modalContent = $('#dialog-content');
const view = $('#view');
const agenda = createAgenda({ icon, safe, thumb, tag: item => tag(item), dueChip: item => dueChip(item), canCancel: true });
const clientAgenda = createAgenda({ icon, safe, thumb, tag: item => tag(item), dueChip: item => dueChip(item), canCancel: false });
const studio = createStudio({
  icon, safe, notify,
  getPieces: () => pieces.filter(item => item.version && !isVideo(item)),
  getLibrary: () => libraryLoaded ? library : null,
  loadLibrary: () => refreshLibrary(),
  canVersion: piece => ['review', 'changes'].includes(piece.status) && !isVideo(piece),
  handoff: (file, piece, name) => {
    opening++;
    editor(piece || null);
    const form = $('#upload-form');
    if (!piece) form.elements.title.value = (name || '').slice(0, 100);
    const transfer = new DataTransfer();
    transfer.items.add(file);
    form.elements.file.files = transfer.files;
    form.elements.file.dispatchEvent(new Event('change', { bubbles: true }));
    form.elements[piece ? 'caption' : 'title'].focus();
  }
});
let pendingStudio = null;
let pieces = [];
let campaigns = [];
let library = [];
let libraryLoaded = false;
let libraryError = '';
let user = null;
let campaignError = '';
let campaignsLoaded = false;
let loaded = false;
let loadError = '';
let filter = 'all';
let query = '';
let layout = localStorage.getItem('trama:layout') === 'grid' ? 'grid' : 'list';
let page = 'contenido';
let selected = null;
let selectedCampaign = null;
let viewVersion = 0;
let changesOpen = false;
let quickOpen = null;   // tarjeta del Cliente con el comentario de ✗ abierto
let quickDraft = '';
let opening = 0;
let previewUrl;
let toastTimer;
let armedTimer;

async function api(path, method = 'GET', data) {
  const options = { method, cache: 'no-store' };
  if (data instanceof FormData) options.body = data;
  else if (data) {
    options.headers = { 'Content-Type': 'application/json' };
    options.body = JSON.stringify(data);
  }
  const response = await fetch('/api' + path, options);
  const payload = await response.json();
  if (response.status === 401 && path !== '/login') setUser(null);
  if (!response.ok) throw Object.assign(new Error(payload.message), { status: response.status });
  return payload;
}

const MAX_FILE = 50 * 1024 * 1024;

// Sube el archivo directo a Supabase Storage con una URL firmada que entrega el servidor.
async function sendFile(file, purpose, progress) {
  const ticket = await api('/uploads', 'POST', { purpose, type: file.type, size: file.size });
  await new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('PUT', ticket.url);
    request.setRequestHeader('Content-Type', file.type);
    request.setRequestHeader('x-upsert', 'false');
    request.upload.onprogress = event => { if (event.lengthComputable) progress?.(Math.round(event.loaded / event.total * 100)); };
    request.onload = () => request.status < 300 ? resolve() : reject(new Error('No pudimos subir el archivo. Volvé a intentar.'));
    request.onerror = () => reject(new Error('Se cortó la conexión durante la subida.'));
    request.send(file);
  });
  return ticket.path;
}

function progressReporter(form) {
  const node = form.querySelector('[data-progress]');
  return percent => {
    if (!node) return;
    node.hidden = false;
    node.querySelector('span').style.width = percent + '%';
    node.querySelector('small').textContent = percent < 100 ? 'Subiendo archivo… ' + percent + '%' : 'Verificando archivo…';
  };
}

const progressBar = '<div class="progress" data-progress hidden><div class="progress-track"><span></span></div><small></small></div>';

function notify(message, kind = 'ok') {
  const node = $('#toast');
  node.className = 'toast' + (kind === 'error' ? ' error' : '');
  node.innerHTML = '<span class="toast-icon">' + icon(kind === 'error' ? 'close' : 'check') + '</span><span>' + safe(message) + '</span>';
  node.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { node.hidden = true; }, 4200);
}

function busy(button, state) {
  if (!button) return;
  button.disabled = state;
  button.classList.toggle('is-loading', state);
}

/* ==========================================================================
   Piezas: medios y fragmentos
   ========================================================================== */
const mediaSrc = (item, version = item.version) => '/media/' + item.id + '/' + version;

function visual(item, version = item.version) {
  if (!item.version) return '<span class="placeholder">' + icon(item.format === 'reel' ? 'play' : item.format === 'historia' ? 'clock' : 'image') + '<small>Por subir</small></span>';
  const url = mediaSrc(item, version);
  if (isVideo(item)) {
    return '<video src="' + url + '#t=0.1" muted playsinline preload="metadata" tabindex="-1" aria-hidden="true"></video><span class="reel-mark">' + icon('play') + '</span>';
  }
  return '<img src="' + url + '" alt="" loading="lazy" decoding="async">';
}

function thumb(item) {
  return '<span class="thumb">' + visual(item) + '</span>';
}

function tag(item) {
  return '<span class="status ' + item.status + '">' + statusLabels[item.status] + '</span>';
}

function formatChip(item, dark = false) {
  return '<span class="chip' + (dark ? ' dark' : '') + '">' + icon(isVideo(item) ? 'play' : 'image') + formatLabels[item.format] + '</span>';
}

function card(item, cta) {
  return '<button class="card" data-piece="' + item.id + '" aria-label="' + safe(cta + ': ' + item.title) + '">' +
    '<span class="card-media"><span class="media-fill">' + visual(item) + '</span>' +
    '<span class="card-badges">' + formatChip(item, true) + (item.version ? '<span class="chip dark">v' + item.version + '</span>' : '<span class="chip dark">Pedido</span>') +
    (item.status === 'review' && item.version > 1 ? '<span class="chip new">Nueva versión</span>' : '') + '</span>' +
    (item.status !== 'review' ? '<span class="card-status">' + tag(item) + '</span>' : '') + '</span>' +
    '<span class="card-body">' + dueChip(item) + '<strong>' + safe(item.title) + '</strong>' +
    (item.caption ? '<span class="caption">' + safe(item.caption) + '</span>' : '') + '</span>' +
    '<span class="card-foot"><span>' + capitalize(ago(item.updated)) + '</span><span class="card-cta">' + cta + icon('arrow-right') + '</span></span></button>';
}

function quickCard(item) {
  const open = quickOpen === item.id;
  return '<div class="card-wrap' + (open ? ' rejecting' : '') + '">' + card(item, 'Ver en grande') + '<div class="card-decide">' + (open
    ? '<form class="quick-form" data-quick-form="' + item.id + '" novalidate><label class="field"><span>¿Por qué no va?</span>' +
      '<textarea name="comment" rows="3" maxlength="600" required placeholder="Contale a Diseño qué cambiar.">' + safe(quickDraft) + '</textarea></label>' +
      '<div class="quick-actions"><button class="button sm" type="button" data-quick-cancel>Volver</button>' +
      '<button class="button sm danger-solid" type="submit">' + icon('close') + 'Enviar comentario</button></div></form>'
    : '<button class="decide sm no" type="button" data-quick-no="' + item.id + '" aria-label="No va: ' + safe(item.title) + '"><span class="decide-mark">' + icon('close') + '</span>No va</button>' +
      '<button class="decide sm yes" type="button" data-quick-yes="' + item.id + '" aria-label="Aprobar: ' + safe(item.title) + '"><span class="decide-mark">' + icon('check') + '</span>Aprobar</button>') +
    '</div></div>';
}

async function sendQuick(button, item, action, extra, message) {
  if (button) busy(button, true);
  try {
    await api('/pieces/' + item.id + '/' + action, 'POST', { revision: item.revision, ...extra });
    quickOpen = null;
    quickDraft = '';
    notify(message);
  } catch (error) {
    notify(error.message, 'error');
  } finally {
    if (button) busy(button, false);
  }
  await refresh();
}

function mini(item, detail) {
  return '<button class="mini" data-piece="' + item.id + '">' + thumb(item) +
    '<span><strong>' + safe(item.title) + '</strong>' + detail + dueChip(item) + '</span>' + tag(item) + '</button>';
}

function row(item) {
  const date = item.scheduled
    ? '<span class="row-date">' + icon('calendar') + timestamp(item.scheduled) + '</span>'
    : '<span class="row-date none">Sin programar</span>';
  const note = item.status === 'changes' && item.comment
    ? '<span class="row-note">' + icon('message') + '<span>' + safe(item.comment) + '</span></span>'
    : item.status === 'requested' && item.brief ? '<span class="row-note brief">' + icon('info') + '<span>' + safe(item.brief) + '</span></span>' : '';
  return '<article class="row"><button class="row-main" data-piece="' + item.id + '" aria-label="Abrir ' + safe(item.title) + '">' +
    '<span class="row-piece">' + thumb(item) + '<span class="row-title"><strong>' + safe(item.title) + '</strong><small>' +
    formatLabels[item.format] + ' · ' + (item.version ? 'Versión ' + item.version : 'Por subir') + ' · ' + capitalize(ago(item.updated)) + '</small>' + dueChip(item) + note + '</span></span>' +
    '<span class="row-meta">' + tag(item) + date + '</span>' +
    '<span class="row-go">' + icon('chevron') + '</span></button></article>';
}

function skeletonCards(count = 4) {
  return '<div class="cards" aria-hidden="true">' + Array.from({ length: count }, () =>
    '<div class="card"><span class="card-media skeleton sk-flat"></span><span class="card-body"><span class="skeleton sk-line w70"></span><span class="skeleton sk-line sm w45"></span></span><span class="card-foot"></span></div>').join('') + '</div>';
}

function skeletonRows(count = 4) {
  return '<div class="list" aria-hidden="true">' + Array.from({ length: count }, () =>
    '<div class="row"><div class="row-main"><span class="row-piece"><span class="thumb skeleton"></span><span class="sk-stack"><span class="skeleton sk-line w60"></span><span class="skeleton sk-line sm w35"></span></span></span><span class="skeleton sk-pill"></span><span class="skeleton sk-line sm w110"></span><span></span></div></div>').join('') + '</div>';
}

function emptyState(glyph, title, text, extra = '', cls = '') {
  return '<div class="empty ' + cls + '"><span class="empty-icon">' + icon(glyph) + '</span><h3>' + title + '</h3>' + (text ? '<p>' + text + '</p>' : '') + extra + '</div>';
}

function errorState(message, attribute) {
  return emptyState('alert', 'Algo no cargó', safe(message), '<button class="button" ' + attribute + '>Reintentar</button>');
}

function pageHead(title, description, actions = '') {
  return '<header class="page-head"><div><h1>' + title + '</h1>' + (description ? '<p>' + description + '</p>' : '') + '</div>' +
    (actions ? '<div class="actions">' + actions + '</div>' : '') + '</header>';
}

/* ==========================================================================
   Navegación
   ========================================================================== */
function renderNav() {
  const allowed = access[user.role];
  const reviewCount = pieces.filter(item => item.status === 'review').length;
  const badge = key => key === 'aprobaciones' && reviewCount ? '<span class="nav-count" aria-label="' + plural(reviewCount, 'pendiente', 'pendientes') + '">' + reviewCount + '</span>' : '';
  const current = key => key === page ? ' aria-current="page"' : '';
  $('#nav').innerHTML = '<span class="nav-label">Operación</span>' + allowed.map(key =>
    '<a class="nav-link" href="#' + key + '"' + current(key) + '>' + icon(pages[key].icon) + '<span>' + pages[key].label + '</span>' + badge(key) + '</a>').join('');
  $('#tabbar').innerHTML = allowed.filter(key => !(key === 'estudio' && user.role === 'executive')).map(key =>
    '<a class="tab-link" href="#' + key + '"' + current(key) + '><span class="tab-ico">' + icon(pages[key].icon) + '</span>' + (key === 'aprobaciones' && user.role !== 'client' ? 'Revisión' : pages[key].short) + badge(key) + '</a>').join('');
  document.title = pages[page].label + ' · Trama';
}

/* ==========================================================================
   Páginas
   ========================================================================== */
function render() {
  if (!user) return;
  renderNav();
  const busyState = page === 'campanas' ? !campaignsLoaded && !campaignError : page === 'biblioteca' ? !libraryLoaded && !libraryError : !loaded && !loadError;
  view.setAttribute('aria-busy', String(busyState));
  const searchFocused = document.activeElement?.id === 'search';
  if (page === 'aprobaciones') renderApprovals();
  if (page === 'contenido') renderContent();
  if (page === 'biblioteca') renderLibrary();
  if (page === 'calendario') renderAgenda();
  if (page === 'estudio') renderStudio();
  if (page === 'campanas') renderCampaigns();
  if (searchFocused) {
    const input = $('#search');
    input?.focus();
    input?.setSelectionRange(input.value.length, input.value.length);
  }
}

/* ---------- Aprobaciones ---------- */
function renderApprovals() {
  const client = user.role === 'client';
  const pending = pieces.filter(item => item.status === 'review').sort(priority);
  const waiting = pieces.filter(item => item.status === 'changes').sort(priority);
  const decided = pieces.filter(item => ['approved', 'scheduled'].includes(item.status)).slice(0, 6);
  const description = !loaded ? 'Cargando la bandeja…'
    : client
      ? (pending.length ? 'Tenés ' + plural(pending.length, 'pieza esperando', 'piezas esperando') + ' tu decisión. Marcá ✓ para aprobar o ✗ para pedir cambios, o tocá la imagen para verla en grande.' : 'Estás al día. Cuando Diseño envíe una pieza, va a aparecer acá.')
      : 'Seguí qué piezas esperan la decisión del Cliente. Aprobar y pedir cambios corresponde al perfil Cliente.';
  let pendingBlock;
  if (loadError) pendingBlock = errorState(loadError, 'data-retry');
  else if (!loaded) pendingBlock = skeletonCards(4);
  else if (!pending.length) pendingBlock = emptyState('check', client ? 'No hay piezas para revisar' : 'Nada esperando al Cliente', client ? 'Todo lo que te enviaron ya tiene una decisión.' : 'Todas las piezas enviadas ya tienen una decisión.', '', 'done');
  else pendingBlock = '<div class="cards">' + pending.map(item => client ? quickCard(item) : card(item, 'Ver revisión')).join('') + '</div>';

  view.innerHTML = pageHead('Aprobaciones', description) +
    '<section class="section" aria-labelledby="pending-title"><div class="section-head"><h2 id="pending-title">Para revisar' +
    (loaded && pending.length ? ' <span class="count">' + pending.length + '</span>' : '') + '</h2></div>' + pendingBlock + '</section>' +
    (loaded && waiting.length ? '<section class="section" aria-labelledby="waiting-title"><div class="section-head"><h2 id="waiting-title">Esperando nueva versión <span class="count">' + waiting.length + '</span></h2><p>' + (client ? 'Pediste cambios. Diseño está trabajando.' : 'El Cliente pidió cambios. Diseño está trabajando.') + '</p></div>' +
      '<div class="cards compact">' + waiting.map(item => mini(item, '<small class="note">“' + safe(item.comment) + '”</small>')).join('') + '</div></section>' : '') +
    (loaded && decided.length ? '<section class="section" aria-labelledby="decided-title"><div class="section-head"><h2 id="decided-title">Decididas recientemente</h2></div>' +
      '<div class="cards compact">' + decided.map(item => mini(item, '<small>' + (item.scheduled ? 'Sale el ' + timestamp(item.scheduled) : 'Aprobada ' + ago(item.updated)) + '</small>')).join('') + '</div></section>' : '');
}

/* ---------- Contenido ---------- */
function renderContent() {
  const role = user.role;
  const count = key => key === 'all' ? pieces.length : pieces.filter(item => item.status === key).length;
  const description = role === 'designer' ? 'Tus pedidos y piezas, ordenados por fecha: arriba, lo más urgente.'
    : role === 'client' ? 'Todo el contenido de tu campaña y el estado de cada pieza.'
    : 'Todo el contenido del espacio. Abrí una pieza aprobada para programarla.';
  const action = role === 'client' ? ''
    : role === 'executive' ? '<button class="button" data-new-piece>' + icon('upload') + 'Subir pieza</button><button class="button primary" data-new-request>' + icon('plus') + 'Nuevo pedido</button>'
    : '<button class="button primary" data-new-piece>' + icon('plus') + 'Nueva pieza</button>';
  let callout = '';
  const urgent = pieces.filter(item => ['requested', 'review', 'changes', 'approved'].includes(item.status) && dueInfo(item) && dueInfo(item).days <= 1);
  if (loaded && role !== 'client' && urgent.length) {
    const late = urgent.filter(item => dueInfo(item).days < 0).length;
    callout = '<div class="callout urgent"><span class="callout-icon">' + icon('alert') + '</span><p><strong>' + (late ? plural(late, 'pieza atrasada', 'piezas atrasadas') + (urgent.length > late ? ' y ' + plural(urgent.length - late, 'para hoy o mañana', 'para hoy o mañana') : '') : plural(urgent.length, 'pieza sale', 'piezas salen') + ' hoy o mañana') +
      '.</strong> La lista está ordenada por fecha: arriba, lo más urgente.</p></div>';
  } else if (loaded && role === 'designer' && count('requested')) {
    callout = '<div class="callout"><span class="callout-icon">' + icon('inbox') + '</span><p><strong>' + plural(count('requested'), 'pedido por hacer', 'pedidos por hacer') +
      '.</strong> Abrí cada uno, leé las indicaciones y subí el material.</p><button class="button sm" data-filter="requested">Ver pedidos</button></div>';
  } else if (loaded && role === 'designer' && count('changes')) {
    callout = '<div class="callout"><span class="callout-icon">' + icon('message') + '</span><p><strong>' + plural(count('changes'), 'pieza tiene', 'piezas tienen') +
      ' cambios pedidos.</strong> Leé el comentario del Cliente y subí una nueva versión.</p><button class="button sm" data-filter="changes">Ver pedidos</button></div>';
  }
  if (loaded && role === 'client' && count('review')) {
    callout = '<div class="callout sim"><span class="callout-icon">' + icon('inbox') + '</span><p><strong>' + plural(count('review'), 'pieza espera', 'piezas esperan') +
      ' tu decisión.</strong> Revisalas desde la bandeja de Aprobaciones.</p><a class="button sm primary" href="#aprobaciones">Ir a Aprobaciones</a></div>';
  }
  view.innerHTML = pageHead('Contenido', description, action) + callout +
    '<div class="toolbar"><div class="tabs" role="group" aria-label="Filtrar por estado">' + Object.entries(filters).map(([key, title]) =>
      '<button class="tab" aria-pressed="' + (filter === key) + '" data-filter="' + key + '">' + title + '<span class="tab-count">' + (loaded ? count(key) : '·') + '</span></button>').join('') + '</div>' +
    '<div class="tool-right"><label class="search">' + icon('search') + '<input type="search" id="search" placeholder="Buscar por título" aria-label="Buscar pieza" value="' + safe(query) + '"></label>' +
    '<div class="segmented" role="group" aria-label="Vista"><button data-layout="list" aria-pressed="' + (layout === 'list') + '" aria-label="Vista de lista">' + icon('list') + '</button>' +
    '<button data-layout="grid" aria-pressed="' + (layout === 'grid') + '" aria-label="Vista de galería">' + icon('grid') + '</button></div></div></div>' +
    '<div id="listing" aria-live="polite"></div>';
  renderListing();
}

function renderListing() {
  const listing = $('#listing');
  if (!listing) return;
  const words = query.trim().toLocaleLowerCase('es-AR');
  const visible = pieces.filter(item => (filter === 'all' || filter === item.status) && item.title.toLocaleLowerCase('es-AR').includes(words)).sort(priority);
  if (loadError) { listing.innerHTML = errorState(loadError, 'data-retry'); return; }
  if (!loaded) { listing.innerHTML = layout === 'grid' ? skeletonCards(4) : skeletonRows(4); return; }
  if (!visible.length) {
    listing.innerHTML = words
      ? emptyState('search', 'Sin resultados', 'No encontramos piezas con “' + safe(query.trim()) + '”.', '<button class="button" data-clear-search>Limpiar búsqueda</button>', 'compact')
      : pieces.length
        ? emptyState('grid', 'No hay piezas en esta vista', 'Probá con otro estado.', '<button class="button" data-filter="all">Ver todas</button>', 'compact')
        : emptyState('upload', 'Todavía no hay piezas', user.role === 'client' ? 'Cuando Diseño envíe contenido, lo vas a ver acá.' : 'Subí una foto o un Reel para empezar el circuito de revisión.',
          user.role === 'client' ? '' : '<button class="button primary" data-new-piece>' + icon('plus') + 'Nueva pieza</button>');
    return;
  }
  if (layout === 'grid') {
    listing.innerHTML = '<div class="cards">' + visible.map(item => card(item, 'Abrir')).join('') + '</div>';
    return;
  }
  listing.innerHTML = '<div class="list"><div class="list-head" aria-hidden="true"><span>Pieza</span><span>Estado</span><span>Programación</span><span></span></div>' +
    visible.map(row).join('') + '</div>';
}

/* ---------- Biblioteca ---------- */
async function refreshLibrary() {
  const active = user;
  try {
    const photos = await api('/library');
    if (user !== active) return;
    library = photos;
    libraryLoaded = true;
    libraryError = '';
  } catch {
    if (user !== active) return;
    libraryError = 'No pudimos cargar las fotos.';
  }
  if (page === 'biblioteca') render();
}

function renderLibrary() {
  const executive = user.role === 'executive';
  const head = pageHead('Fotos de campaña', 'Material aprobado para diseñar. Descargá una foto o convertila en un flyer vertical listo para revisión.',
    executive ? '<button class="button primary" data-new-asset>' + icon('upload') + 'Subir foto</button>' : '');
  let content;
  if (libraryError) content = errorState(libraryError, 'data-retry-library');
  else if (!libraryLoaded) content = '<div class="gallery" aria-hidden="true">' + Array.from({ length: 3 }, () => '<div class="photo"><span class="photo-media skeleton sk-flat"></span><div class="photo-body"><span class="skeleton sk-line w60"></span></div></div>').join('') + '</div>';
  else if (!library.length) content = emptyState('image', 'Todavía no hay fotos', executive ? 'Subí material para que Diseño pueda usarlo.' : 'El CM todavía no subió material.', executive ? '<button class="button primary" data-new-asset>' + icon('upload') + 'Subir foto</button>' : '');
  else content = '<div class="gallery">' + library.map(asset => {
    const url = '/library/' + asset.id;
    const extension = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' }[asset.mime] || '';
    return '<article class="photo"><div class="photo-media"><img src="' + url + '" alt="' + safe(asset.title) + '" loading="lazy" decoding="async"></div>' +
      '<div class="photo-body"><div><h3>' + safe(asset.title) + '</h3><small>Subida ' + ago(asset.created) + '</small></div>' +
      '<div class="photo-actions"><button class="button primary sm" data-studio-asset="' + asset.id + '">' + icon('wand') + 'Editar en Estudio</button>' +
      '<button class="button sm" data-flyer="' + asset.id + '" aria-label="Flyer rápido de ' + safe(asset.title) + '">Flyer</button>' +
      '<a class="button sm" href="' + url + '?download=1" download="' + safe(asset.title) + extension + '" aria-label="Descargar ' + safe(asset.title) + '">' + icon('download') + '<span class="sr-only">Descargar</span></a></div></div></article>';
  }).join('') + '</div>';
  view.innerHTML = head + content;
}

/* ---------- Estudio ---------- */
function renderStudio() {
  if (!studio.isMounted()) studio.mount(view);
  else studio.refreshSources();
  if (pendingStudio) {
    const { piece, asset } = pendingStudio;
    pendingStudio = null;
    (piece ? studio.open(piece) : studio.openAsset(asset)).catch(error => notify(error.message, 'error'));
  }
}

function goStudio(target) {
  pendingStudio = target;
  if (page === 'estudio') renderStudio();
  else location.hash = '#estudio';
}

window.addEventListener('beforeunload', event => { if (studio.dirty()) event.preventDefault(); });

/* ---------- Agenda ---------- */
function renderAgenda() {
  const client = user.role === 'client';
  view.innerHTML = pageHead('Agenda', client ? 'Todo tu contenido por fecha: lo programado y lo que está en camino. Elegí un día para ver el detalle.' : 'Publicaciones de Instagram y fechas de entrega en bloques de 30 días. Elegí un día para ver el detalle.') +
    (loadError ? errorState(loadError, 'data-retry') : '<div id="agenda-root"></div>');
  if (!client) view.querySelector('.page-head')?.insertAdjacentHTML('beforeend', '<div class="actions"><button class="button primary" data-new-request>' + icon('plus') + 'Nuevo pedido</button></div>');
  const node = $('#agenda-root');
  if (node) (client ? clientAgenda : agenda).mount(node, pieces, loaded);
}

/* ---------- Meta Ads ---------- */
async function refreshCampaigns() {
  const active = user;
  try {
    const list = await api('/campaigns');
    if (active !== user) return;
    campaigns = list;
    campaignsLoaded = true;
    campaignError = '';
  } catch {
    if (active !== user) return;
    campaignError = 'No pudimos cargar las campañas.';
  }
  if (page === 'campanas') render();
}

const displayDay = day => campaignDate.format(new Date(day + 'T00:00:00Z'));
const spanDays = (starts, ends) => Math.round((new Date(ends + 'T00:00:00Z') - new Date(starts + 'T00:00:00Z')) / 86400000) + 1;
const campaignTag = item => '<span class="status ' + item.status + '">' + campaignState[item.status] + '</span>';

function campaignThumb(item) {
  const piece = pieces.find(candidate => candidate.id === item.piece);
  return thumb({ id: item.piece, version: item.version, format: piece?.format || 'foto' });
}

function renderCampaigns() {
  const sim = '<div class="callout sim"><span class="callout-icon">' + icon('flask') + '</span><p><strong>Simulación local.</strong> Estas campañas se guardan en este equipo: no se publican en Meta ni generan gasto.</p></div>';
  const action = '<button class="button primary" data-new-campaign>' + icon('plus') + 'Nueva campaña</button>';
  const head = pageHead('Meta Ads', 'Pauta planificada para Facebook e Instagram, vinculada a piezas aprobadas.', campaignsLoaded && campaigns.length ? action : '');
  if (campaignError) { view.innerHTML = head + sim + errorState(campaignError, 'data-retry-campaigns'); return; }
  if (!campaignsLoaded) { view.innerHTML = head + sim + skeletonRows(3); return; }
  if (!campaigns.length) {
    view.innerHTML = head + sim + emptyState('megaphone', 'Todavía no hay campañas', 'Creá un borrador y vinculá una pieza aprobada. Después podés dejarlo en pausa.', action);
    return;
  }
  const total = campaigns.reduce((sum, item) => sum + item.budget_cents, 0);
  const draft = campaigns.filter(item => item.status === 'draft');
  const paused = campaigns.filter(item => item.status === 'paused');
  const sum = list => list.reduce((acc, item) => acc + item.budget_cents, 0);
  const share = value => total ? (value / total * 100).toFixed(2) + '%' : '0%';
  const kpis = '<div class="kpis">' +
    '<div class="kpi"><small>Presupuesto planificado</small><strong>' + price.format(total / 100) + '</strong>' +
    '<div class="budget-bar" role="img" aria-label="Borradores ' + price.format(sum(draft) / 100) + ', en pausa ' + price.format(sum(paused) / 100) + '">' +
    '<span class="b-draft" data-width="' + share(sum(draft)) + '"></span><span class="b-paused" data-width="' + share(sum(paused)) + '"></span></div>' +
    '<div class="legend"><span><i class="lg-draft"></i>Borradores · ' + price.format(sum(draft) / 100) + '</span><span><i class="lg-paused"></i>En pausa · ' + price.format(sum(paused) / 100) + '</span></div></div>' +
    '<div class="kpi"><small>Borradores</small><strong>' + draft.length + '</strong><p class="kpi-sub">Editables antes de pausar</p></div>' +
    '<div class="kpi"><small>En pausa</small><strong>' + paused.length + '</strong><p class="kpi-sub">Listas, sin activar</p></div></div>';
  const list = '<div class="list"><div class="ads-head" aria-hidden="true"><span>Campaña</span><span>Pieza</span><span>Estado</span><span class="h-dates">Fechas</span><span class="r">Presupuesto</span><span></span></div>' +
    campaigns.map(item => {
      const days = spanDays(item.starts, item.ends);
      return '<article class="row"><button class="ad-main" data-campaign="' + item.id + '" aria-label="Abrir ' + safe(item.name) + '">' +
        '<span class="ad-name"><strong>' + safe(item.name) + '</strong><small>' + objectives[item.objective] + '</small></span>' +
        '<span class="ad-piece">' + campaignThumb(item) + '<span>' + safe(item.piece_title) + ' · v' + item.version + '</span></span>' +
        '<span class="ad-state">' + campaignTag(item) + '<span class="help" hidden data-mobile-dates>' + campaignDateShort.format(new Date(item.starts + 'T00:00:00Z')) + ' – ' + displayDay(item.ends) + '</span></span>' +
        '<span class="ad-dates">' + campaignDateShort.format(new Date(item.starts + 'T00:00:00Z')) + ' – ' + displayDay(item.ends) + '<small>' + plural(days, 'día', 'días') + '</small></span>' +
        '<span class="ad-budget"><strong>' + price.format(item.budget_cents / 100) + '</strong><small>≈ ' + price.format(item.budget_cents / 100 / days) + ' por día</small></span>' +
        '<span class="row-go">' + icon('chevron') + '</span></button></article>';
    }).join('') + '</div>';
  view.innerHTML = head + sim + kpis + list;
  view.querySelectorAll('[data-width]').forEach(node => { node.style.width = node.dataset.width; });
  if (matchMedia('(max-width: 640px)').matches) view.querySelectorAll('[data-mobile-dates]').forEach(node => { node.hidden = false; });
}

/* ==========================================================================
   Carga y sesión
   ========================================================================== */
async function refresh() {
  const active = user;
  try {
    const list = await api('/pieces');
    if (active !== user) return;
    pieces = list;
    loaded = true;
    loadError = '';
  } catch {
    if (active !== user) return;
    loadError = 'No pudimos cargar las piezas.';
  }
  render();
}

function route() {
  if (!user) return;
  const requested = location.hash.slice(1);
  const fallback = user.role === 'client' ? 'aprobaciones' : 'contenido';
  const next = access[user.role].includes(requested) ? requested : fallback;
  const changed = next !== page;
  page = next;
  if (changed) { filter = 'all'; query = ''; }
  render();
  if (changed) { window.scrollTo(0, 0); view.focus({ preventScroll: true }); }
  if (page === 'campanas' && (!campaignsLoaded || changed)) refreshCampaigns();
  if (page === 'biblioteca' && (!libraryLoaded || changed)) refreshLibrary();
  return changed;
}

function setUser(account) {
  user = account;
  opening++;
  if (modal.open) modal.close();
  pieces = [];
  campaigns = [];
  library = [];
  loaded = campaignsLoaded = libraryLoaded = false;
  loadError = campaignError = libraryError = '';
  page = '';
  $('#login').hidden = Boolean(account);
  $('#shell').hidden = !account;
  if (!account) { document.title = 'Ingresar · Trama'; return; }
  const meta = roles[account.role];
  for (const id of ['#profile-avatar', '#mobile-avatar']) {
    $(id).textContent = meta.initials;
    $(id).dataset.tone = account.role;
  }
  $('#profile-name').textContent = account.name;
  $('#mobile-name').textContent = account.name;
  $('#menu-name').textContent = account.name;
  $('#profile-blurb').textContent = meta.blurb;
  $('#menu-blurb').textContent = meta.blurb;
  $('#account').open = false;
  route();
  refresh();
}

async function logIn(credentials, button) {
  if ($('#login').dataset.busy) return;
  $('#login').dataset.busy = 'true';
  busy(button, true);
  $('#login-notice').hidden = true;
  try {
    const account = await api('/login', 'POST', credentials);
    $('#login-form').reset();
    history.replaceState(null, '', account.role === 'client' ? '#aprobaciones' : '#contenido');
    setUser(account);
  } catch (error) {
    $('#login-notice').textContent = error.message;
    $('#login-notice').hidden = false;
  } finally {
    busy(button, false);
    delete $('#login').dataset.busy;
  }
}

/* ==========================================================================
   Diálogos
   ========================================================================== */
function modalHead(label, title) {
  return '<header class="modal-head"><div><p class="eyebrow">' + label + '</p><h2 id="dialog-title">' + safe(title) + '</h2></div>' +
    '<button class="button icon sm ghost" data-close aria-label="Cerrar">' + icon('close') + '</button></header>';
}

function clearPreview() {
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = undefined;
}

function show(content, size = '', focus) {
  clearPreview();
  modal.className = size;
  modalContent.innerHTML = content;
  if (!modal.open) modal.showModal();
  const target = (focus && modal.querySelector(focus)) || modal.querySelector('[data-close]');
  target?.focus();
  if (target?.matches('textarea, input')) target.scrollIntoView({ block: 'center' });
}

/* ---------- Nueva pieza / nueva versión ---------- */
function editor(item = null) {
  selected = item;
  const format = item?.format || 'foto';
  show(modalHead(item ? (item.version ? 'Diseño · Versión ' + (item.version + 1) : 'Pedido · ' + formatLabels[item.format]) : 'Diseño', item ? (item.version ? 'Subir nueva versión' : 'Subir material del pedido') : 'Nueva pieza') +
    '<form id="upload-form" class="modal-body stack" novalidate>' +
    (item?.brief && !item.version ? '<div class="note flush"><span class="note-label">' + icon('info') + 'Indicaciones del CM</span>' + safe(item.brief) + '</div>' : '') +
    (item?.comment ? '<div class="note flush"><span class="note-label">' + icon('message') + 'Pedido del Cliente</span>' + safe(item.comment) + '</div>' : '') +
    '<div class="field"><span class="field-label">' + (item?.version ? 'Archivo nuevo (opcional)' : 'Archivo') + '</span>' +
    '<label class="dropzone"><input name="file" type="file" accept=".jpg,.jpeg,.png,.webp,.mp4"' + (item?.version ? '' : ' required') + ' aria-describedby="file-help">' +
    '<span class="dropzone-icon">' + icon('upload') + '</span><span class="drop-preview"></span>' +
    '<span class="drop-text"><strong>' + (item?.version ? 'Arrastrá el archivo nuevo o elegilo' : 'Arrastrá la foto, el Reel o la historia, o elegilo') + '</strong><br>' +
    '<span class="help" id="file-help">' + (item?.version ? 'Si no adjuntás nada, se mantiene el archivo de la versión ' + item.version + '. ' : '') + 'Fotos JPG, PNG o WebP · Reels e historias en MP4 · hasta 50 MB</span></span></label></div>' +
    '<label class="field"><span>Título</span><input name="title" maxlength="100" required placeholder="Ej. Agenda de la semana" value="' + safe(item?.title) + '"></label>' +
    '<div class="field"><span class="field-label" id="format-label">Formato</span><div class="choice" role="radiogroup" aria-labelledby="format-label">' +
    '<label><input type="radio" name="format" value="foto"' + (format === 'foto' ? ' checked' : '') + '><span>' + icon('image') + 'Foto</span></label>' +
    '<label><input type="radio" name="format" value="reel"' + (format === 'reel' ? ' checked' : '') + '><span>' + icon('play') + 'Reel</span></label>' +
    '<label><input type="radio" name="format" value="historia"' + (format === 'historia' ? ' checked' : '') + '><span>' + icon('clock') + 'Historia</span></label></div></div>' +
    '<label class="field"><span>Fecha de publicación prevista</span><input type="date" name="due" value="' + safe(item?.due) + '"><span class="help">Ordena el trabajo por urgencia y ubica la pieza en la Agenda.</span></label>' +
    '<label class="field"><span class="field-row"><span>Texto de Instagram</span><span class="counter" data-counter>' + (item?.caption?.length || 0) + ' / 2200</span></span>' +
    '<textarea name="caption" maxlength="2200" rows="5" placeholder="Escribí el texto de la publicación…">' + safe(item?.caption) + '</textarea></label>' +
    progressBar + '<p class="notice" role="alert" hidden></p></form>' +
    '<footer class="modal-foot"><button class="button ghost spacer" type="button" data-close-secondary>Cancelar</button>' +
    '<button type="submit" form="upload-form" class="button primary">' + icon('arrow-right') + 'Enviar a revisión</button></footer>', '', 'input[name="file"]');
}

/* ---------- Pedido de contenido (CM) ---------- */
function requestEditor(item = null) {
  selected = item;
  const format = item?.format || 'foto';
  show(modalHead('Pedido de contenido', item ? 'Editar pedido' : 'Nuevo pedido') +
    '<form id="request-form" class="modal-body stack" novalidate>' +
    '<label class="field"><span>Qué hay que hacer</span><input name="title" maxlength="100" required placeholder="Ej. Reel de la feria del sábado" value="' + safe(item?.title) + '"></label>' +
    '<div class="field"><span class="field-label" id="request-format-label">Formato</span><div class="choice" role="radiogroup" aria-labelledby="request-format-label">' +
    ['foto', 'reel', 'historia'].map(key => '<label><input type="radio" name="format" value="' + key + '"' + (format === key ? ' checked' : '') + '><span>' +
      icon(key === 'foto' ? 'image' : key === 'reel' ? 'play' : 'clock') + formatLabels[key] + '</span></label>').join('') + '</div></div>' +
    '<label class="field"><span>Fecha de publicación</span><input type="date" name="due" required' + (item ? '' : ' min="' + todayAR() + '"') + ' value="' + safe(item?.due) + '">' +
    '<span class="help">Diseño ve los pedidos ordenados por esta fecha, con lo urgente arriba.</span></label>' +
    '<label class="field"><span class="field-row"><span>Indicaciones para Diseño</span><span class="counter" data-counter>' + (item?.brief?.length || 0) + ' / 1000</span></span>' +
    '<textarea name="brief" maxlength="1000" rows="4" placeholder="Qué mostrar, tono, textos, referencias…">' + safe(item?.brief) + '</textarea></label>' +
    '<p class="notice" role="alert" hidden></p></form>' +
    '<footer class="modal-foot"><button class="button ghost spacer" type="button" data-close-secondary>Cancelar</button>' +
    '<button type="submit" form="request-form" class="button primary">' + icon('check') + (item ? 'Guardar cambios' : 'Crear pedido') + '</button></footer>', '', 'input[name="title"]');
}

/* ---------- Biblioteca: subir foto ---------- */
function assetEditor() {
  show(modalHead('Fotos de campaña', 'Subir foto') + '<form id="asset-form" class="modal-body stack" novalidate>' +
    '<div class="field"><span class="field-label">Foto</span><label class="dropzone"><input name="file" type="file" accept=".jpg,.jpeg,.png,.webp" required aria-describedby="asset-help">' +
    '<span class="dropzone-icon">' + icon('upload') + '</span><span class="drop-preview"></span>' +
    '<span class="drop-text"><strong>Arrastrá la foto o elegila</strong><br><span class="help" id="asset-help">JPG, PNG o WebP · hasta 50 MB</span></span></label></div>' +
    '<label class="field"><span>Título</span><input name="title" maxlength="100" required placeholder="Ej. Recorrida del sábado"></label>' +
    progressBar + '<p class="notice" role="alert" hidden></p></form>' +
    '<footer class="modal-foot"><button class="button ghost spacer" type="button" data-close-secondary>Cancelar</button>' +
    '<button class="button primary" type="submit" form="asset-form">' + icon('check') + 'Guardar foto</button></footer>', '', 'input[name="file"]');
}

async function saveAsset(form, button) {
  if (modalContent.dataset.busy) return;
  if (!form.reportValidity()) return;
  modalContent.dataset.busy = 'true';
  busy(button, true);
  const notice = form.querySelector('.notice');
  notice.hidden = true;
  try {
    const data = new FormData(form);
    const file = data.get('file');
    data.delete('file');
    if (file?.size) data.set('upload', await sendFile(file, 'library', progressReporter(form)));
    await api('/library', 'POST', data);
    modal.close();
    await refreshLibrary();
    notify('Foto disponible para Diseño.');
  } catch (error) {
    notice.textContent = error.message;
    notice.hidden = false;
  } finally {
    busy(button, false);
    delete modalContent.dataset.busy;
  }
}

/* ---------- Flyer ---------- */
function flyerEditor(asset) {
  if (!asset) return;
  const tints = [['#7b5cf5', 'Violeta'], ['#2fb3a8', 'Turquesa'], ['#ef7d3c', 'Naranja'], ['#f2c94c', 'Amarillo']];
  show(modalHead('Plantilla · Instagram 4:5', 'Crear flyer') +
    '<div class="modal-body"><div class="flyer-layout"><div class="flyer-stage"><canvas class="flyer-canvas" width="1080" height="1350" role="img" aria-label="Vista previa del flyer"></canvas><p>1080 × 1350 px · vista previa en vivo</p></div>' +
    '<form id="flyer-form" class="stack"><label class="field"><span class="field-row"><span>Título del flyer</span><span class="counter" data-counter-for="title"></span></span><input name="title" maxlength="64" required value="' + safe(asset.title.slice(0, 64)) + '"></label>' +
    '<label class="field"><span class="field-row"><span>Texto secundario</span><span class="counter" data-counter-for="subtitle"></span></span><input name="subtitle" maxlength="75" placeholder="Ej. Sábado 10 h · Plaza central"></label>' +
    '<div class="field"><span class="field-label" id="tint-label">Color de acento</span><div class="swatches" role="radiogroup" aria-labelledby="tint-label">' +
    tints.map(([value, name], index) => '<label title="' + name + '"><input type="radio" name="tint" value="' + value + '" aria-label="' + name + '"' + (index === 0 ? ' checked' : '') + '><span class="sw-' + index + '"></span></label>').join('') + '</div></div>' +
    '<div class="field"><span class="field-label" id="place-label">Ubicación del texto</span><div class="choice" role="radiogroup" aria-labelledby="place-label">' +
    '<label><input type="radio" name="place" value="bottom" checked><span>Abajo</span></label><label><input type="radio" name="place" value="top"><span>Arriba</span></label></div></div>' +
    '<p class="help">Al usarla como pieza, se abre el formulario de Diseño con el flyer adjunto y pasa por la misma revisión del Cliente.</p>' +
    '<p class="notice" role="alert" hidden></p></form></div></div>' +
    '<footer class="modal-foot"><button class="button ghost spacer" type="button" data-close-secondary>Cancelar</button>' +
    '<button class="button primary" type="submit" form="flyer-form" disabled>' + icon('arrow-right') + 'Usar como pieza</button></footer>', 'wide');
  const form = $('#flyer-form');
  const submit = modal.querySelector('[form="flyer-form"]');
  const canvas = modal.querySelector('canvas');
  const context = canvas.getContext('2d');
  const photo = new Image();
  const counters = () => form.querySelectorAll('[data-counter-for]').forEach(node => {
    const input = form.elements[node.dataset.counterFor];
    node.textContent = input.value.length + ' / ' + input.maxLength;
  });
  const draw = () => {
    const W = 1080, H = 1350, pad = 84;
    const top = form.elements.place.value === 'top';
    const tint = form.elements.tint.value;
    const scale = Math.max(W / photo.width, H / photo.height);
    const width = photo.width * scale;
    const height = photo.height * scale;
    context.clearRect(0, 0, W, H);
    context.drawImage(photo, (W - width) / 2, (H - height) / 2, width, height);
    const shade = top ? context.createLinearGradient(0, 0, 0, 820) : context.createLinearGradient(0, 520, 0, H);
    shade.addColorStop(top ? 1 : 0, '#14101c00');
    shade.addColorStop(top ? 0 : 1, '#14101cf2');
    context.fillStyle = shade;
    context.fillRect(0, 0, W, H);
    const title = form.elements.title.value.trim();
    const subtitle = form.elements.subtitle.value.trim();
    context.font = '700 88px Manrope, system-ui, sans-serif';
    const lines = [];
    for (const word of title.split(/\s+/).filter(Boolean)) {
      const last = lines.at(-1);
      const next = last ? last + ' ' + word : word;
      if (!last || context.measureText(next).width > W - pad * 2) lines.push(word);
      else lines[lines.length - 1] = next;
    }
    const shown = lines.slice(0, 3);
    if (lines.length > 3) shown[2] += '…';
    const lineHeight = 94;
    const blockHeight = shown.length * lineHeight + (subtitle ? 76 : 0);
    let y = top ? pad + 40 : H - pad - blockHeight + 20;
    context.fillStyle = tint;
    context.beginPath();
    context.roundRect(pad, y - 22, 110, 12, 6);
    context.fill();
    y += 70;
    context.fillStyle = '#ffffff';
    shown.forEach((line, index) => context.fillText(line, pad, y + index * lineHeight, W - pad * 2));
    if (subtitle) {
      context.font = '600 40px Manrope, system-ui, sans-serif';
      context.fillStyle = '#ffffffdd';
      context.fillText(subtitle, pad, y + shown.length * lineHeight + 16, W - pad * 2);
    }
    counters();
  };
  photo.onload = async () => {
    try { await document.fonts.load('700 88px Manrope'); } catch {}
    if (!form.isConnected) return;
    draw();
    submit.disabled = false;
    form.addEventListener('input', draw);
  };
  photo.onerror = () => {
    const notice = form.querySelector('.notice');
    notice.textContent = 'No pudimos abrir la foto.';
    notice.hidden = false;
  };
  photo.crossOrigin = 'anonymous';
  photo.src = '/library/' + asset.id;
  counters();
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    busy(submit, true);
    canvas.toBlob(blob => {
      if (!blob || !form.isConnected) { busy(submit, false); return; }
      const title = form.elements.title.value.trim();
      const transfer = new DataTransfer();
      transfer.items.add(new File([blob], 'flyer.jpg', { type: 'image/jpeg' }));
      editor();
      const upload = $('#upload-form');
      upload.elements.title.value = title;
      upload.elements.file.files = transfer.files;
      upload.elements.file.dispatchEvent(new Event('change', { bubbles: true }));
      upload.elements.caption.focus();
    }, 'image/jpeg', 0.92);
  });
}

/* ---------- Meta Ads: formulario ---------- */
function campaignView(item, preset) {
  selectedCampaign = item;
  const existing = Boolean(item);
  const paused = item?.status === 'paused';
  const eligible = pieces.filter(piece => ['approved', 'scheduled'].includes(piece.status));
  const choice = eligible.map(piece => {
    const chosen = item ? piece.id === item.piece && piece.version === item.version : piece.id === preset;
    return '<option value="' + piece.id + ':' + piece.version + '"' + (chosen ? ' selected' : '') + '>' + safe(piece.title) + ' · v' + piece.version + '</option>';
  }).join('');
  const objectiveOptions = Object.entries(objectives).map(([key, label]) =>
    '<option value="' + key + '"' + (key === item?.objective ? ' selected' : '') + '>' + label + '</option>').join('');
  show(modalHead('Meta Ads · Simulación', existing ? item.name : 'Nueva campaña') + '<form id="campaign-form" class="modal-body stack">' +
    (existing ? '<div class="meta-line">' + campaignTag(item) + '<span class="help">' + (paused ? 'Volvé a borrador para editarla.' : 'Guardá los cambios y después pasala a pausa.') + '</span></div>' : '') +
    '<fieldset class="stack"' + (paused ? ' disabled' : '') + '>' +
    '<label class="field"><span>Nombre</span><input name="name" maxlength="100" required placeholder="Ej. Actividades de verano" value="' + safe(item?.name) + '"></label>' +
    '<label class="field"><span>Pieza aprobada</span><select name="piece" required><option value="">Elegí una pieza</option>' + choice + '</select>' +
    (!eligible.length ? '<span class="help">Todavía no hay piezas aprobadas. El Cliente tiene que aprobar una desde Aprobaciones.</span>' : '') + '</label>' +
    '<div class="pair"><label class="field"><span>Objetivo</span><select name="objective" required>' + objectiveOptions + '</select></label>' +
    '<label class="field"><span>Presupuesto total (ARS)</span><input name="budget" inputmode="decimal" maxlength="12" required placeholder="25000" value="' + (item ? (item.budget_cents / 100).toFixed(2) : '') + '"></label></div>' +
    '<div class="pair"><label class="field"><span>Inicio</span><input name="starts" type="date" required value="' + safe(item?.starts) + '"></label>' +
    '<label class="field"><span>Fin</span><input name="ends" type="date" required value="' + safe(item?.ends) + '"></label></div></fieldset>' +
    '<div class="estimate" data-estimate hidden></div>' +
    '<p class="notice" role="alert" hidden></p><p class="help" data-campaign-dirty hidden>Guardá los cambios antes de pasar la campaña a pausa.</p></form>' +
    '<footer class="modal-foot"><span class="help spacer">No activa pauta ni genera gasto.</span>' +
    (paused ? '<button class="button primary" type="button" data-campaign-action="draft">' + icon('edit') + 'Volver a borrador</button>'
      : (existing ? '<button class="button" type="button" data-campaign-action="pause">' + icon('pause') + 'Dejar en pausa</button>' : '') +
        '<button class="button primary" type="submit" form="campaign-form">' + icon('check') + 'Guardar borrador</button>') + '</footer>', '', 'input[name="name"]');
  updateEstimate();
}

function updateEstimate() {
  const form = $('#campaign-form');
  const box = modal.querySelector('[data-estimate]');
  if (!form || !box) return;
  const budget = Number(String(form.elements.budget.value).replace(',', '.'));
  const { starts, ends } = form.elements;
  if (!(budget > 0) || !starts.value || !ends.value || ends.value < starts.value) { box.hidden = true; return; }
  const days = spanDays(starts.value, ends.value);
  box.hidden = false;
  box.innerHTML = icon('sparkle') + '<span>≈ <strong>' + priceExact.format(budget / days) + '</strong> por día durante <strong>' + plural(days, 'día', 'días') + '</strong>. Estimación simulada.</span>';
}

async function campaignMutation(button, data, message) {
  if (modalContent.dataset.busy) return;
  modalContent.dataset.busy = 'true';
  busy(button, true);
  const notice = modalContent.querySelector('.notice');
  notice.hidden = true;
  const item = selectedCampaign;
  try {
    const saved = await api('/campaigns' + (item ? '/' + item.id : ''), 'POST', { ...data, revision: item?.revision });
    campaignView(saved);
    refreshCampaigns();
    notify(message);
  } catch (error) {
    if (error.status === 409 && item) {
      await refreshCampaigns();
      const latest = campaigns.find(candidate => candidate.id === item.id);
      if (latest) campaignView(latest);
      notify(error.message, 'error');
    } else {
      notice.textContent = error.message;
      notice.hidden = false;
    }
  } finally {
    busy(button, false);
    delete modalContent.dataset.busy;
  }
}

/* ==========================================================================
   Revisión de una pieza
   ========================================================================== */
function renderHistory(item) {
  return '<details class="history"><summary>' + icon('history') + 'Historial <span class="count">' + item.activity.length + '</span>' + '<span class="chev">' + icon('chevron') + '</span></summary>' +
    '<ul class="timeline">' + item.activity.map(log =>
      '<li data-action="' + log.action + '"><strong>' + messages[log.action] + '</strong> · v' + log.version +
      '<small>' + (log.actor ? safe(log.actor) + ' · ' : '') + timestamp(log.happened) + '</small>' +
      (log.action === 'changes' && log.note ? '<blockquote>' + safe(log.note) + '</blockquote>' : '') +
      (log.action === 'scheduled' && log.note ? '<small>Para el ' + timestamp(log.note) + ' (Buenos Aires)</small>' : '') + '</li>').join('') + '</ul></details>';
}

function infoBox(kind, glyph, title, text = '') {
  return '<div class="info ' + kind + '">' + icon(glyph) + '<span><strong>' + title + '</strong>' + text + '</span></div>';
}

function scheduledText(item) {
  return capitalize(fullDate.format(new Date(item.scheduled))) + ' · ' + time.format(new Date(item.scheduled)) + ' h';
}

function reviewBody(item) {
  const role = user.role;
  if (item.status === 'requested') {
    const brief = item.brief ? '<div class="note"><span class="note-label">' + icon('info') + 'Indicaciones del CM</span>' + safe(item.brief) + '</div>' : '';
    return brief + (role === 'client' ? infoBox('', 'clock', 'En producción', '<br>El equipo está preparando esta pieza.')
      : role === 'designer' ? infoBox('', 'upload', 'Pedido para hacer', '<br>Cuando lo tengas, subí el material y pasa a revisión del Cliente.')
      : infoBox('', 'clock', 'Esperando el material de Diseño', '<br>Podés editar o borrar el pedido mientras no tenga material.'));
  }
  if (role === 'client') {
    if (item.status === 'review') {
      return changesOpen
        ? '<form id="changes-form" class="decision stack" data-submit="changes"><label class="field"><span class="field-row"><span>¿Por qué no va? Contale a Diseño qué cambiar</span><span class="counter" data-counter>0 / 600</span></span>' +
          '<textarea name="comment" rows="4" required maxlength="600" placeholder="Ej. Usar una foto más luminosa y acortar el texto."></textarea></label>' +
          '<p class="help">Diseño recibe tu comentario y sube una nueva versión. Vas a poder compararla con esta.</p></form>'
        : '';
    }
    if (item.status === 'changes') return infoBox('', 'clock', 'Esperando una nueva versión', '<br>Diseño está trabajando en tu pedido.');
    if (item.status === 'approved') return infoBox('approved', 'check-circle', 'Aprobada', '<br>El equipo la va a programar para Instagram.');
    return infoBox('scheduled', 'calendar', scheduledText(item), '<br>Hora de Buenos Aires · Publicación simulada');
  }
  if (item.status === 'review') return infoBox('', 'clock', 'Esperando la decisión del Cliente', '<br>Aprobar o pedir cambios corresponde al perfil Cliente.');
  if (item.status === 'changes') return '';
  if (item.status === 'approved') {
    if (role === 'designer') return infoBox('approved', 'check-circle', 'Aprobada por el Cliente', '<br>El CM la va a programar.');
    return '<form id="schedule-form" class="decision stack" data-submit="schedule"><label class="field"><span>Fecha y hora de publicación</span>' +
      '<input type="datetime-local" name="scheduled" required min="' + arInputDate.format(new Date()).replace(' ', 'T') + '">' +
      '<span class="help">Hora de Buenos Aires (GMT−3). La publicación es simulada.</span></label></form>';
  }
  return infoBox('scheduled', 'calendar', scheduledText(item), '<br>Hora de Buenos Aires · Publicación simulada');
}

function reviewActions(item) {
  const role = user.role;
  if (item.status === 'requested') {
    if (role === 'client') return '';
    return (role === 'executive' ? '<button class="button ghost danger" data-delete-request>' + icon('trash') + 'Borrar</button><button class="button" data-edit-request>' + icon('edit') + 'Editar pedido</button>' : '') +
      '<button class="button primary" data-edit>' + icon('upload') + 'Subir material</button>';
  }
  if (role === 'client') {
    if (item.status !== 'review') return '';
    return changesOpen
      ? '<button class="button" type="button" data-toggle="changes">Volver</button><button class="button danger-solid" type="submit" form="changes-form">' + icon('close') + 'Enviar comentario</button>'
      : '<button class="decide no" type="button" data-toggle="changes" aria-label="No va: pedir cambios con un comentario"><span class="decide-mark">' + icon('close') + '</span>No va</button>' +
        '<button class="decide yes" type="button" data-action="approve" aria-label="Aprobar la pieza"><span class="decide-mark">' + icon('check') + '</span>Aprobar</button>';
  }
  if (['review', 'changes'].includes(item.status)) {
    return (isVideo(item) ? '' : '<button class="button" data-studio>' + icon('wand') + 'Editar en Estudio</button>') +
      '<button class="button' + (item.status === 'changes' ? ' primary' : '') + '" data-edit>' + icon('upload') + 'Subir versión</button>';
  }
  if (role === 'designer') return '';
  if (item.status === 'approved') {
    return '<button class="button" type="button" data-ad-from="' + item.id + '">' + icon('megaphone') + 'Crear anuncio</button>' +
      '<button class="button primary" type="submit" form="schedule-form">' + icon('calendar') + 'Programar para IG</button>';
  }
  return '<button class="button danger" data-action="unschedule">' + icon('close') + 'Cancelar programación</button>';
}

function stageMarkup(item, version) {
  if (!item.version) return '<div class="stage-placeholder">' + icon(item.format === 'reel' ? 'play' : item.format === 'historia' ? 'clock' : 'image') + '<strong>Todavía sin material</strong><span>' + formatLabels[item.format] + (item.due ? ' · para el ' + dueDay.format(new Date(item.due + 'T00:00:00Z')) : '') + '</span></div>';
  const url = mediaSrc(item, version);
  if (version === item.version && isVideo(item)) return '<video src="' + url + '" controls playsinline preload="metadata" aria-label="' + formatLabels[item.format] + ': ' + safe(item.title) + '"></video>';
  return '<img src="' + url + '" alt="' + safe(item.title) + (version !== item.version ? ', versión ' + version : '') + '" data-fallback-video>';
}

function wireStage() {
  const image = modal.querySelector('[data-fallback-video]');
  image?.addEventListener('error', () => {
    const video = document.createElement('video');
    video.src = image.src;
    video.controls = true;
    video.playsInline = true;
    image.replaceWith(video);
  }, { once: true });
}

function reviewQueue() {
  return pieces.filter(item => item.status === 'review');
}

function renderReview({ banner, conflict, focus } = {}) {
  const item = selected;
  const queue = reviewQueue();
  const index = queue.findIndex(candidate => candidate.id === item.id);
  const navigable = index !== -1 && queue.length > 1;
  const versions = item.version > 1
    ? '<div class="versions" role="group" aria-label="Versiones">' + Array.from({ length: item.version }, (_, i) => i + 1).map(v =>
      '<button data-version="' + v + '" aria-pressed="' + (v === viewVersion) + '" aria-label="Ver versión ' + v + (v === item.version ? ' (actual)' : '') + '">v' + v + '</button>').join('') + '</div>'
    : '';
  const bannerHtml = banner
    ? '<div class="banner ' + (banner.kind || '') + '" role="status"><span class="banner-icon">' + icon(banner.kind === 'changes' ? 'message' : 'check') + '</span><div><strong>' + banner.title + '</strong><p>' + banner.text + '</p>' +
      (banner.next ? '<button class="button sm" data-open="' + banner.next.id + '">Revisar siguiente: ' + safe(banner.next.title) + icon('arrow-right') + '</button>'
        : banner.done ? '<button class="button sm" data-close-secondary>Volver a la bandeja</button>' : '') + '</div></div>'
    : '';
  show('<div class="review-layout">' +
    '<section class="stage" aria-label="Vista previa">' +
    '<div class="stage-top">' + versions + (navigable ? '<span class="stage-counter">' + (index + 1) + ' de ' + queue.length + ' pendientes</span>' : '') + '</div>' +
    '<div class="stage-media">' + stageMarkup(item, viewVersion) + '</div>' +
    (viewVersion !== item.version ? '<span class="stage-old">Versión anterior · v' + viewVersion + '</span>' : '') +
    (navigable ? '<button class="stage-nav prev" data-step="-1" aria-label="Pieza pendiente anterior"' + (index === 0 ? ' disabled' : '') + '>' + icon('chevron') + '</button>' +
      '<button class="stage-nav next" data-step="1" aria-label="Pieza pendiente siguiente"' + (index === queue.length - 1 ? ' disabled' : '') + '>' + icon('chevron') + '</button>' : '') +
    '</section>' +
    '<section class="panel">' +
    '<div class="panel-head"><span class="eyebrow">Instagram · ' + formatLabels[item.format] + '</span><button class="button icon sm ghost" data-close aria-label="Cerrar">' + icon('close') + '</button></div>' +
    '<div class="panel-scroll">' + bannerHtml +
    (conflict ? '<div class="banner changes" role="alert"><span class="banner-icon">' + icon('alert') + '</span><div><strong>La pieza cambió mientras estaba abierta</strong><p>Te mostramos su estado actual. Revisala antes de decidir.</p></div></div>' : '') +
    '<div class="meta-line">' + tag(item) + (item.version ? '<span class="chip">Versión ' + item.version + '</span>' : '') + dueChip(item) + '<span class="help">Actualizada ' + ago(item.updated) + '</span></div>' +
    '<h2 class="panel-title" id="dialog-title">' + safe(item.title) + '</h2>' +
    '<div class="ig-card"><div class="ig-card-head"><span class="ig-avatar"><img src="/images/barrio.jpg" alt=""></span><span><strong>campaña.prueba</strong><small>Texto de la publicación</small></span></div>' +
    (item.caption ? '<p class="ig-caption"><b>campaña.prueba</b> ' + safe(item.caption) + '</p>' : '<p class="ig-caption empty-caption">Sin texto de Instagram.</p>') + '</div>' +
    (item.comment ? '<div class="note"><span class="note-label">' + icon('message') + 'Pedido de cambios</span>' + safe(item.comment) + '</div>' : '') +
    reviewBody(item) + '<p class="notice" role="alert" hidden></p>' + renderHistory(item) + '</div>' +
    '<div class="panel-actions">' + reviewActions(item) + '</div>' +
    (navigable ? '<p class="kbd-hint"><kbd>←</kbd> <kbd>→</kbd> para moverte entre pendientes</p>' : '') +
    '</section></div>', 'review', focus);
  wireStage();
}

async function openPiece(id, options = {}) {
  const request = ++opening;
  const item = await api('/pieces/' + id);
  if (request !== opening) return;
  selected = item;
  viewVersion = item.version;
  changesOpen = false;
  renderReview(options);
}

async function mutate(button, operation, success, outcome) {
  if (modalContent.dataset.busy) return;
  modalContent.dataset.busy = 'true';
  busy(button, true);
  const notice = modalContent.querySelector('.notice');
  if (notice) notice.hidden = true;
  const before = reviewQueue().map(item => item.id);
  try {
    const item = await operation();
    await refresh();
    const banner = outcome?.(item, before);
    try { await openPiece(item.id, { banner }); }
    catch { modal.close(); }
    notify(success);
  } catch (error) {
    if (error.status === 409 && selected) {
      await Promise.allSettled([refresh().then(() => openPiece(selected.id, { conflict: true }))]);
      notify(error.message, 'error');
    } else if (notice) {
      notice.textContent = error.message;
      notice.hidden = false;
    } else notify(error.message, 'error');
  } finally {
    busy(button, false);
    delete modalContent.dataset.busy;
  }
}

function nextPending(id, before) {
  const queue = reviewQueue();
  if (!queue.length) return null;
  const position = before.indexOf(id);
  const after = before.slice(position + 1).concat(before.slice(0, position));
  return queue.find(item => after.includes(item.id)) || queue[0];
}

function decisionOutcome(kind) {
  return (item, before) => {
    const next = nextPending(item.id, before);
    const base = kind === 'approved'
      ? { kind: '', title: 'Pieza aprobada', text: 'Quedó registrada en el historial. El CM ya puede programarla.' }
      : { kind: 'changes', title: 'Pedido de cambios enviado', text: 'Diseño ve tu comentario en su lista de Contenido.' };
    return { ...base, next, done: !next };
  };
}

/* ==========================================================================
   Eventos
   ========================================================================== */
window.addEventListener('hashchange', () => { if (route() && loaded) refresh(); });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && user && !modal.open) refresh();
});

view.addEventListener('input', event => {
  if (event.target.id === 'search') { query = event.target.value; renderListing(); }
  if (event.target.closest('[data-quick-form]')) quickDraft = event.target.value;
});

view.addEventListener('submit', event => {
  const form = event.target.closest('[data-quick-form]');
  if (!form) return;
  event.preventDefault();
  if (!form.reportValidity()) return;
  const item = pieces.find(candidate => candidate.id === form.dataset.quickForm);
  if (item) sendQuick(event.submitter, item, 'changes', { comment: form.elements.comment.value }, 'Comentario enviado a Diseño.');
});

view.addEventListener('click', async event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.hasAttribute('data-new-piece')) { opening++; editor(); return; }
  if (button.hasAttribute('data-new-request')) { opening++; requestEditor(); return; }
  if (button.hasAttribute('data-quick-cancel')) { quickOpen = null; quickDraft = ''; render(); return; }
  if (button.dataset.quickNo) {
    quickOpen = button.dataset.quickNo;
    quickDraft = '';
    render();
    view.querySelector('[data-quick-form] textarea')?.focus();
    return;
  }
  if (button.dataset.quickYes) {
    const item = pieces.find(candidate => candidate.id === button.dataset.quickYes);
    if (item) await sendQuick(button, item, 'approve', {}, 'Aprobada: ' + item.title + ' ✓');
    return;
  }
  if (button.hasAttribute('data-new-asset')) { assetEditor(); return; }
  if (button.hasAttribute('data-new-campaign')) { campaignView(null); return; }
  if (button.hasAttribute('data-retry-library')) { await refreshLibrary(); return; }
  if (button.hasAttribute('data-retry-campaigns')) { await refreshCampaigns(); return; }
  if (button.hasAttribute('data-retry')) { await refresh(); return; }
  if (button.hasAttribute('data-clear-search')) { query = ''; render(); $('#search')?.focus(); return; }
  if (button.dataset.flyer) { flyerEditor(library.find(asset => asset.id === button.dataset.flyer)); return; }
  if (button.dataset.studioAsset) { goStudio({ asset: library.find(asset => asset.id === button.dataset.studioAsset) }); return; }
  if (button.dataset.layout) {
    layout = button.dataset.layout;
    localStorage.setItem('trama:layout', layout);
    render();
    view.querySelector('[data-layout="' + layout + '"]').focus();
    return;
  }
  if (button.dataset.campaign) {
    const item = campaigns.find(candidate => candidate.id === button.dataset.campaign);
    if (item) campaignView(item);
    return;
  }
  if (button.dataset.unschedule) {
    if (!button.classList.contains('armed')) {
      button.classList.add('armed');
      button.textContent = 'Confirmar cancelación';
      clearTimeout(armedTimer);
      armedTimer = setTimeout(() => { if (button.isConnected) { button.classList.remove('armed'); button.textContent = 'Cancelar programación'; } }, 4000);
      return;
    }
    const item = pieces.find(candidate => candidate.id === button.dataset.unschedule);
    if (!item) return;
    busy(button, true);
    try {
      await api('/pieces/' + item.id + '/unschedule', 'POST', { revision: item.revision });
      notify('Programación cancelada. La pieza vuelve a "Listas para programar".');
    } catch (error) { notify(error.message, 'error'); }
    await refresh();
    return;
  }
  if (button.dataset.filter) {
    filter = button.dataset.filter;
    render();
    view.querySelector('.tab[data-filter="' + filter + '"]')?.focus();
    return;
  }
  if (button.dataset.piece) {
    try { await openPiece(button.dataset.piece); } catch (error) { notify(error.message, 'error'); }
  }
});

modal.addEventListener('close', () => { opening++; clearPreview(); changesOpen = false; });
modal.addEventListener('cancel', event => { if (modalContent.dataset.busy) event.preventDefault(); });
modal.addEventListener('click', event => {
  if (event.target === modal && !modalContent.dataset.busy) { modal.close(); return; }
  const button = event.target.closest('button');
  if (!button || modalContent.dataset.busy) return;
  if (button.hasAttribute('data-close') || button.hasAttribute('data-close-secondary')) { modal.close(); return; }
  if (button.dataset.campaignAction) {
    const action = button.dataset.campaignAction;
    campaignMutation(button, { action }, action === 'pause' ? 'Campaña de prueba en pausa.' : 'Campaña devuelta a borrador.');
    return;
  }
  if (button.hasAttribute('data-edit-request')) { requestEditor(selected); return; }
  if (button.hasAttribute('data-delete-request')) {
    const item = selected;
    if (!window.confirm('¿Borrar el pedido «' + item.title + '»?')) return;
    busy(button, true);
    api('/requests/' + item.id + '/delete', 'POST', { revision: item.revision })
      .then(() => { modal.close(); notify('Pedido borrado.'); return refresh(); })
      .catch(error => { busy(button, false); notify(error.message, 'error'); });
    return;
  }
  if (button.hasAttribute('data-edit')) { editor(selected); return; }
  if (button.hasAttribute('data-studio')) {
    const piece = pieces.find(candidate => candidate.id === selected.id) || selected;
    modal.close();
    goStudio({ piece });
    return;
  }
  if (button.dataset.adFrom) { const id = button.dataset.adFrom; modal.close(); location.hash = '#campanas'; campaignView(null, id); return; }
  if (button.dataset.open) { openPiece(button.dataset.open).catch(error => notify(error.message, 'error')); return; }
  if (button.dataset.step) { stepReview(Number(button.dataset.step)); return; }
  if (button.dataset.version) {
    viewVersion = Number(button.dataset.version);
    renderReview({ focus: '[data-version="' + viewVersion + '"]' });
    return;
  }
  if (button.dataset.toggle === 'changes') {
    changesOpen = !changesOpen;
    renderReview({ focus: changesOpen ? 'textarea[name="comment"]' : '[data-toggle="changes"]' });
    return;
  }
  const action = button.dataset.action;
  if (!action) return;
  mutate(button, () => api('/pieces/' + selected.id + '/' + action, 'POST', { revision: selected.revision }),
    action === 'approve' ? 'Pieza aprobada.' : 'Programación cancelada.',
    action === 'approve' ? decisionOutcome('approved') : () => ({ kind: '', title: 'Programación cancelada', text: 'La pieza sigue aprobada y puede volver a programarse.' }));
});

function stepReview(step) {
  if (!selected || modalContent.dataset.busy) return;
  const queue = reviewQueue();
  const index = queue.findIndex(item => item.id === selected.id);
  const target = queue[index + step];
  if (index === -1 || !target) return;
  openPiece(target.id, { focus: '[data-step="' + step + '"]' }).catch(error => notify(error.message, 'error'));
}

modal.addEventListener('keydown', event => {
  if (!modal.classList.contains('review') || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.target.closest('input, textarea, select, video')) return;
  if (event.key === 'ArrowRight') { event.preventDefault(); stepReview(1); }
  if (event.key === 'ArrowLeft') { event.preventDefault(); stepReview(-1); }
});

modal.addEventListener('submit', event => {
  event.preventDefault();
  const form = event.target;
  if (form.id === 'flyer-form') return;
  if (form.id === 'asset-form') { saveAsset(form, event.submitter); return; }
  if (!form.reportValidity()) return;
  const data = new FormData(form);
  if (form.id === 'campaign-form') {
    const payload = Object.fromEntries(data);
    const [id, version] = payload.piece.split(':');
    campaignMutation(event.submitter, { ...payload, piece: id, version: Number(version) }, 'Borrador guardado.');
    return;
  }
  if (form.id === 'request-form') {
    const item = selected;
    const payload = Object.fromEntries(data);
    if (item) payload.revision = item.revision;
    mutate(event.submitter, () => api(item ? '/requests/' + item.id : '/requests', 'POST', payload),
      item ? 'Pedido actualizado.' : 'Pedido creado. Diseño ya lo ve en su lista.',
      () => ({ kind: '', title: item ? 'Pedido actualizado' : 'Pedido creado', text: 'Diseño lo ve en Contenido, ordenado por fecha.' }));
    return;
  }
  if (form.id === 'upload-form') {
    const item = selected;
    if (item) data.set('revision', item.revision);
    const file = data.get('file');
    data.delete('file');
    if ((!item || !item.version) && !file?.size) {
      const notice = form.querySelector('.notice');
      notice.textContent = 'Adjuntá la foto o el Reel de la pieza.';
      notice.hidden = false;
      return;
    }
    mutate(event.submitter, async () => {
      if (file?.size) data.set('upload', await sendFile(file, 'piece', progressReporter(form)));
      return api(item ? '/pieces/' + item.id + '/resubmit' : '/pieces', 'POST', data);
    }, 'Pieza enviada a revisión.',
      created => ({ kind: '', title: item?.version ? 'Versión ' + created.version + ' enviada' : 'Pieza enviada a revisión', text: 'El Cliente la ve en su bandeja de Aprobaciones.' }));
    return;
  }
  const action = form.dataset.submit;
  const payload = { revision: selected.revision };
  if (action === 'schedule') payload.scheduled = data.get('scheduled') + ':00-03:00';
  else payload.comment = data.get('comment');
  mutate(event.submitter, () => api('/pieces/' + selected.id + '/' + action, 'POST', payload),
    action === 'schedule' ? 'Pieza programada en la agenda de prueba.' : 'Pedido de cambios enviado.',
    action === 'schedule'
      ? created => ({ kind: '', title: 'Programada', text: scheduledText(created) + ' (Buenos Aires). Ya figura en la Agenda.' })
      : decisionOutcome('changes'));
});

modal.addEventListener('change', event => {
  const input = event.target;
  if (input.name !== 'file') return;
  clearPreview();
  const file = input.files[0];
  const zone = input.closest('.dropzone');
  const target = zone.querySelector('.drop-preview');
  const text = zone.querySelector('.drop-text');
  const notice = input.form.querySelector('.notice');
  target.replaceChildren();
  zone.classList.remove('has-file');
  notice.hidden = true;
  if (!file) return;
  const isVideo = file.type === 'video/mp4';
  const isImage = ['image/jpeg', 'image/png', 'image/webp'].includes(file.type);
  const allowVideo = input.accept.includes('.mp4');
  if (file.size > MAX_FILE || !(isImage || (isVideo && allowVideo))) {
    notice.textContent = file.size > MAX_FILE ? 'El archivo supera el límite de 50 MB.' : 'Usá JPG, PNG o WebP' + (allowVideo ? ' para fotos y MP4 para Reels.' : '.');
    notice.hidden = false;
    input.value = '';
    return;
  }
  const media = document.createElement(isVideo ? 'video' : 'img');
  if (isVideo) { media.muted = true; media.playsInline = true; }
  else media.alt = 'Vista previa del archivo elegido';
  const formatField = input.form.elements.format;
  if (formatField && formatField.value !== 'historia') formatField.value = isVideo ? 'reel' : 'foto';
  previewUrl = URL.createObjectURL(file);
  media.src = previewUrl;
  target.append(media);
  zone.classList.add('has-file');
  const size = file.size > 1048576 ? (file.size / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(file.size / 1024)) + ' KB';
  text.innerHTML = '<strong>' + safe(file.name) + '</strong><br><span class="help">' + (isVideo ? 'Video' : 'Foto') + ' · ' + size + ' · Tocá para cambiarlo</span>';
});

modal.addEventListener('dragenter', event => event.target.closest?.('.dropzone')?.classList.add('drag'));
modal.addEventListener('dragleave', event => event.target.closest?.('.dropzone')?.classList.remove('drag'));
modal.addEventListener('drop', event => event.target.closest?.('.dropzone')?.classList.remove('drag'));

modal.addEventListener('input', event => {
  const field = event.target;
  const counter = field.closest('.field')?.querySelector('[data-counter]');
  if (counter && field.maxLength > 0) counter.textContent = field.value.length + ' / ' + field.maxLength;
  const form = field.form;
  if (form?.id !== 'campaign-form') return;
  updateEstimate();
  const pause = modal.querySelector('[data-campaign-action="pause"]');
  if (!pause) return;
  pause.disabled = true;
  form.querySelector('[data-campaign-dirty]').hidden = false;
});

$('#login').addEventListener('click', event => {
  const button = event.target.closest('[data-login]');
  if (button) logIn({ username: button.dataset.login, password: 'Trama-demo-2026' }, button);
});
$('#login-form').addEventListener('submit', event => {
  event.preventDefault();
  logIn(Object.fromEntries(new FormData(event.target)), event.submitter);
});
document.addEventListener('click', async event => {
  const account = $('#account');
  if (account.open && !account.contains(event.target)) account.open = false;
  const button = event.target.closest('[data-logout]');
  if (!button) return;
  busy(button, true);
  try {
    await api('/logout', 'POST');
    setUser(null);
  } catch (error) { notify(error.message, 'error'); }
  finally { busy(button, false); }
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && $('#account').open) { $('#account').open = false; $('#account summary').focus(); }
});

try { setUser(await api('/session')); }
catch {
  setUser(null);
  $('#login-notice').textContent = 'No se pudo conectar con el servidor local.';
  $('#login-notice').hidden = false;
}
