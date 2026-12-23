import { createServer } from 'node:http';
import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { readFile } from 'node:fs/promises';
import postgres from 'postgres';

/* ==========================================================================
   Configuración
   Datos en Postgres (Supabase) y archivos en Supabase Storage (bucket privado).
   Variables: DATABASE_URL, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY.
   Opcionales: TRAMA_SCHEMA (trama), TRAMA_BUCKET (trama), PORT (4317).
   ========================================================================== */
const hosted = Boolean(process.env.VERCEL);
const port = Number(process.env.PORT || 4317);
const localOrigin = `http://127.0.0.1:${port}`;
const schema = process.env.TRAMA_SCHEMA || 'trama';
const bucket = process.env.TRAMA_BUCKET || 'trama';
const supabaseUrl = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
if (!process.env.DATABASE_URL || !supabaseUrl || !serviceKey) {
  throw new Error('Faltan DATABASE_URL, SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY. Copialas en .env.local.');
}
if (!/^[a-z_][a-z0-9_]*$/.test(schema) || !/^[a-z0-9_-]+$/.test(bucket)) throw new Error('TRAMA_SCHEMA o TRAMA_BUCKET inválido.');

// En Vercel cada request puede ser otra instancia: el pooler en transaction mode (6543) admite muchas más conexiones que el de session (5432).
const databaseUrl = hosted ? process.env.DATABASE_URL.replace('pooler.supabase.com:5432', 'pooler.supabase.com:6543') : process.env.DATABASE_URL;
const sql = postgres(databaseUrl, {
  prepare: false, ssl: 'require', max: hosted ? 1 : 3, idle_timeout: hosted ? 5 : 20, max_lifetime: 60 * 10, connect_timeout: 15, onnotice: () => {},
  connection: { statement_timeout: 20000, idle_in_transaction_session_timeout: 20000 }
});
const t = Object.fromEntries(['users', 'sessions', 'pieces', 'media', 'activity', 'ad_campaigns', 'library']
  .map(name => [name, sql(schema + '.' + name)]));

const maxMb = 50;
const maxFile = maxMb * 1024 * 1024;
const formats = { foto: ['image/jpeg', 'image/png', 'image/webp'], reel: ['video/mp4'], historia: ['image/jpeg', 'image/png', 'image/webp', 'video/mp4'] };
const extensions = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'video/mp4': 'mp4' };
const demoAssets = ['huerta', 'barrio', 'agenda'];
const uuid = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const sessionDigest = token => createHash('sha256').update(token).digest('hex');
const hashPassword = promisify(scrypt);
const sessionDuration = 8 * 60 * 60 * 1000;
const loginAttempts = new Map();
const now = () => new Date().toISOString();

function fail(status, message) {
  throw Object.assign(new Error(message), { status });
}

/* ==========================================================================
   Supabase Storage
   ========================================================================== */
function storage(path, init = {}) {
  return fetch(`${supabaseUrl}/storage/v1/${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${serviceKey}`, apikey: serviceKey, ...init.headers }
  });
}

async function ensureBucket() {
  const response = await storage('bucket', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: bucket, name: bucket, public: false, file_size_limit: maxFile, allowed_mime_types: Object.keys(extensions) })
  });
  if (!response.ok) {
    const text = await response.text();
    if (!/exist|duplicate/i.test(text)) throw new Error('No se pudo crear el bucket: ' + text);
  }
}

async function putObject(path, bytes, mime) {
  const response = await storage(`object/${bucket}/${path}`, { method: 'POST', headers: { 'Content-Type': mime, 'x-upsert': 'false' }, body: bytes });
  if (!response.ok) {
    const text = await response.text();
    if (!/exist|duplicate/i.test(text)) throw new Error('No se pudo guardar el archivo: ' + text);
  }
}

const signedCache = new Map();
async function signedUrl(path) {
  const cached = signedCache.get(path);
  if (cached && cached.until > Date.now()) return cached.url;
  const response = await storage(`object/sign/${bucket}/${path}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ expiresIn: 3600 })
  });
  if (!response.ok) fail(404, 'Archivo no disponible.');
  const { signedURL } = await response.json();
  const url = `${supabaseUrl}/storage/v1${signedURL}`;
  signedCache.set(path, { url, until: Date.now() + 50 * 60 * 1000 });
  return url;
}

async function uploadTicket(path) {
  const response = await storage(`object/upload/sign/${bucket}/${path}`, { method: 'POST' });
  if (!response.ok) fail(502, 'No pudimos preparar la subida. Volvé a intentar.');
  const { url } = await response.json();
  return `${supabaseUrl}/storage/v1${url}`;
}

// Lee los primeros bytes del archivo subido para verificar su tipo real y su tamaño.
async function inspectUpload(path) {
  const response = await storage(`object/authenticated/${bucket}/${path}`, { headers: { Range: 'bytes=0-31' } });
  if (!response.ok) fail(400, 'No encontramos el archivo subido. Volvé a adjuntarlo.');
  const bytes = Buffer.from(await response.arrayBuffer()).subarray(0, 32);
  const total = Number(/\/(\d+)$/.exec(response.headers.get('content-range') || '')?.[1] || response.headers.get('content-length'));
  return { mime: mediaType(bytes), size: total };
}

async function storedUpload(user, value) {
  const path = typeof value === 'string' ? value : '';
  const match = new RegExp(`^uploads/([a-z0-9_-]+)/${uuid}\\.(jpg|png|webp|mp4)$`).exec(path);
  if (!match || match[1] !== user.id) fail(400, 'Adjuntá el archivo de nuevo.');
  const { mime, size } = await inspectUpload(path);
  if (!mime) fail(415, 'Usá JPG, PNG o WebP para fotos, y MP4 o MOV para videos.');
  if (size > maxFile) fail(413, `El archivo supera el límite de ${maxMb} MB.`);
  return { path, mime };
}

/* ==========================================================================
   Esquema y datos de prueba
   ========================================================================== */
const ddl = `
  create schema if not exists ${schema};
  create table if not exists ${schema}.users (
    id text primary key, name text not null, role text not null, salt text not null, password_hash bytea not null);
  create table if not exists ${schema}.sessions (
    token_hash text primary key, user_id text not null references ${schema}.users(id) on delete cascade, expires bigint not null);
  create table if not exists ${schema}.pieces (
    id uuid primary key, title text not null, caption text not null default '', format text not null,
    status text not null, version int not null, revision int not null default 1, comment text not null default '',
    scheduled text, updated text not null, owner text not null default 'diseno');
  create table if not exists ${schema}.media (
    piece uuid references ${schema}.pieces(id) on delete cascade, version int, mime text not null, path text not null,
    primary key (piece, version));
  create table if not exists ${schema}.activity (
    id bigserial primary key, piece uuid references ${schema}.pieces(id) on delete cascade, version int,
    action text not null, note text not null default '', happened text not null, actor text not null default '');
  create table if not exists ${schema}.ad_campaigns (
    id uuid primary key, name text not null, objective text not null, piece uuid not null, version int not null,
    budget_cents bigint not null, starts text not null, ends text not null, status text not null,
    revision int not null default 1, updated text not null,
    foreign key (piece, version) references ${schema}.media(piece, version));
  create table if not exists ${schema}.library (
    id uuid primary key, title text not null, mime text not null, path text not null, created text not null);
  create index if not exists activity_piece on ${schema}.activity (piece, id desc);
  alter table ${schema}.pieces add column if not exists due text;
  alter table ${schema}.pieces add column if not exists brief text not null default '';
  alter table ${schema}.users enable row level security;
  alter table ${schema}.sessions enable row level security;
  alter table ${schema}.pieces enable row level security;
  alter table ${schema}.media enable row level security;
  alter table ${schema}.activity enable row level security;
  alter table ${schema}.ad_campaigns enable row level security;
  alter table ${schema}.library enable row level security;
`;

// IDs fijos para los datos de prueba: todas las instancias coinciden.
function demoId(name) {
  const hex = createHash('sha256').update('trama-demo:' + name).digest('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

async function seed(tx) {
  const [{ users }] = await tx`select count(*)::int as users from ${t.users}`;
  if (!users) {
    for (const [id, name, role] of [['diseno', 'Diseño', 'designer'], ['ejecutivo', 'Ejecutivo / CM', 'executive'], ['cliente', 'Cliente', 'client']]) {
      const salt = randomBytes(16).toString('hex');
      const hash = await hashPassword('Trama-demo-2026', salt, 64);
      await tx`insert into ${t.users} values (${id}, ${name}, ${role}, ${salt}, ${hash})`;
    }
    await tx`insert into ${t.library} values (${demoId('lib-huerta')}, 'Fotos de la huerta', 'image/jpeg', 'demo/huerta.jpg', ${now()}),
      (${demoId('lib-barrio')}, 'Recorrida del barrio', 'image/jpeg', 'demo/barrio.jpg', ${now()})`;
  }
  const [{ pieces }] = await tx`select count(*)::int as pieces from ${t.pieces}`;
  if (pieces) return;
  const samples = [
    ['huerta', 'Una mañana en la huerta', 'Compartimos una mañana de trabajo con quienes sostienen la huerta comunitaria.', 'review', null],
    ['barrio', 'Un paseo por el barrio', 'Una recorrida por las calles, comercios y espacios que usamos todos los días.', 'approved', null],
    ['agenda', 'Agenda de la semana', 'Fechas y actividades abiertas de esta semana.', 'scheduled', new Date(Date.now() + 36 * 3600000).toISOString()]
  ];
  for (const [image, title, caption, status, date] of samples.toReversed()) {
    const id = demoId(image);
    await tx`insert into ${t.pieces} (id,title,caption,format,status,version,updated,scheduled,owner)
      values (${id}, ${title}, ${caption}, 'foto', ${status}, 1, ${now()}, ${date}, 'diseno')`;
    await tx`insert into ${t.media} values (${id}, 1, 'image/jpeg', ${'demo/' + image + '.jpg'})`;
    await logEvent(tx, id, 1, 'submitted', '', 'Diseño');
    if (status !== 'review') await logEvent(tx, id, 1, 'approved', '', 'Cliente');
    if (date) await logEvent(tx, id, 1, 'scheduled', date, 'Ejecutivo / CM');
  }
}

let ready;
function init() {
  ready ??= (async () => {
    await ensureBucket();
    for (const name of demoAssets) {
      await putObject(`demo/${name}.jpg`, await readFile(new URL(`./public/images/${name}.jpg`, import.meta.url)), 'image/jpeg');
    }
    await sql.begin(async tx => {
      await tx`select pg_advisory_xact_lock(771402)`;
      await tx.unsafe(ddl);
      await seed(tx);
    });
  })().catch(error => { ready = undefined; throw error; });
  return ready;
}

/* ==========================================================================
   Sesión y permisos
   ========================================================================== */
function logEvent(tx, piece, version, action, note, actor) {
  return tx`insert into ${t.activity} (piece,version,action,note,happened,actor) values (${piece}, ${version}, ${action}, ${note}, ${now()}, ${actor})`;
}

function tokenFrom(req) {
  return /(?:^|;\s*)trama_session=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie || '')?.[1];
}

async function revoke(req) {
  const token = tokenFrom(req);
  if (token) await sql`delete from ${t.sessions} where token_hash = ${sessionDigest(token)}`;
}

async function currentUser(req) {
  const token = tokenFrom(req);
  if (!token) return null;
  const [user] = await sql`select u.id, u.name, u.role from ${t.users} u join ${t.sessions} s on s.user_id = u.id
    where s.token_hash = ${sessionDigest(token)} and s.expires > ${Date.now()}`;
  return user || null;
}

function requireRole(user, ...roles) {
  if (!user) fail(401, 'Ingresá con tu usuario.');
  if (roles.length && !roles.includes(user.role)) fail(403, 'Tu perfil no tiene acceso a esta acción.');
}

async function visiblePiece(db, user, id, lock = false) {
  const [piece] = lock
    ? await db`select * from ${t.pieces} where id = ${id} for update`
    : await db`select * from ${t.pieces} where id = ${id}`;
  if (!piece || (user.role === 'designer' && piece.owner !== user.id)) fail(404, 'No encontramos esa pieza.');
  return piece;
}

const cookie = value => `trama_session=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${value ? 28800 : 0}${hosted ? '; Secure' : ''}`;

async function signIn(req, res) {
  const input = await jsonBody(req);
  const username = typeof input.username === 'string' ? input.username.trim().toLowerCase() : '';
  const [user] = await sql`select * from ${t.users} where id = ${username}`;
  const key = user?.id || 'unknown';
  const limit = loginAttempts.get(key);
  const attempts = limit && limit.until > Date.now() ? limit : { count: 0, until: Date.now() + 60000 };
  if (attempts.count >= 8) fail(429, 'Esperá un minuto antes de volver a intentar.');
  attempts.count++;
  loginAttempts.set(key, attempts);
  const password = typeof input.password === 'string' ? input.password.slice(0, 128) : '';
  const hash = await hashPassword(password, user?.salt || 'trama-local-auth', 64);
  if (!user || !timingSafeEqual(hash, user.password_hash)) fail(401, 'Usuario o contraseña incorrectos.');
  loginAttempts.delete(key);
  const token = randomBytes(32).toString('hex');
  await revoke(req);
  await sql`delete from ${t.sessions} where expires <= ${Date.now()}`;
  await sql`insert into ${t.sessions} values (${sessionDigest(token)}, ${user.id}, ${Date.now() + sessionDuration})`;
  res.setHeader('Set-Cookie', cookie(token));
  json(res, { id: user.id, name: user.name, role: user.role });
}

/* ==========================================================================
   Pedidos
   ========================================================================== */
async function parseBody(req, limit) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > limit) {
      req.resume();
      fail(413, 'La solicitud es demasiado grande.');
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

function field(input, name, max, required = true) {
  const value = typeof input === 'string' ? input.trim() : '';
  if ((required && !value) || value.length > max) fail(400, `${name} debe tener ${required ? 'entre 1 y' : 'hasta'} ${max} caracteres.`);
  return value;
}

function mediaType(bytes) {
  if (bytes.length < 16) return '';
  if (bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255]))) return 'image/jpeg';
  if (bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'image/png';
  if (bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  if (bytes.toString('ascii', 4, 8) === 'ftyp') return 'video/mp4';
  return '';
}

async function multipart(req) {
  const type = req.headers['content-type'] || '';
  if (!type.startsWith('multipart/form-data;')) fail(415, 'Envía el formulario completo.');
  const body = await parseBody(req, 64 * 1024);
  try { return await new Response(body, { headers: { 'content-type': type } }).formData(); }
  catch { fail(400, 'El formulario está incompleto.'); }
}

async function jsonBody(req) {
  if (!(req.headers['content-type'] || '').startsWith('application/json')) fail(415, 'Formato de solicitud incorrecto.');
  const body = await parseBody(req, 8192);
  let input;
  try { input = JSON.parse(body); } catch { fail(400, 'Revisá los datos de la solicitud.'); }
  if (!input || typeof input !== 'object' || Array.isArray(input)) fail(400, 'Revisá los datos de la solicitud.');
  return input;
}

// Paso 1 de una subida: el servidor valida el permiso y devuelve una URL firmada
// para que el navegador suba el archivo directo a Supabase Storage.
async function prepareUpload(req, user) {
  const input = await jsonBody(req);
  const purpose = input.purpose === 'library' ? 'library' : 'piece';
  requireRole(user, ...(purpose === 'library' ? ['executive'] : ['designer', 'executive']));
  const allowed = purpose === 'library' ? formats.foto : [...formats.foto, ...formats.reel];
  if (!allowed.includes(input.type)) fail(415, purpose === 'library' ? 'Adjuntá una foto JPG, PNG o WebP.' : 'Usá JPG, PNG o WebP para fotos, y MP4 o MOV para videos.');
  if (!Number.isFinite(input.size) || input.size <= 0 || input.size > maxFile) fail(413, `El archivo supera el límite de ${maxMb} MB.`);
  const path = `uploads/${user.id}/${randomUUID()}.${extensions[input.type]}`;
  return { path, url: await uploadTicket(path) };
}

function dueDate(value) {
  if (value == null || value === '') return null;
  const text = String(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text) || Number.isNaN(Date.parse(text + 'T00:00:00Z'))) fail(400, 'La fecha no es válida.');
  return text;
}

async function pieceOut(db, id) {
  return (await db`select p.*, m.mime from ${t.pieces} p left join ${t.media} m on m.piece = p.id and m.version = p.version where p.id = ${id}`)[0];
}

async function upload(req, id, user) {
  const form = await multipart(req);
  const title = field(form.get('title'), 'El título', 100);
  const caption = field(form.get('caption'), 'El texto', 2200, false);
  const format = form.get('format');
  if (!Object.hasOwn(formats, format)) fail(400, 'Elegí Foto, Reel o Historia.');
  const due = dueDate(form.get('due'));
  const file = form.get('upload') ? await storedUpload(user, form.get('upload')) : null;
  if (file && !formats[format].includes(file.mime)) fail(415, 'Usá JPG, PNG o WebP para fotos, y MP4 o MOV para videos.');

  return sql.begin(async tx => {
    if (!id) {
      if (!file) fail(400, 'Adjuntá el archivo de la pieza.');
      const created = randomUUID();
      await tx`insert into ${t.pieces} (id,title,caption,format,status,version,updated,scheduled,owner,due)
        values (${created}, ${title}, ${caption}, ${format}, 'review', 1, ${now()}, null, ${user.id}, ${due})`;
      await tx`insert into ${t.media} values (${created}, 1, ${file.mime}, ${file.path})`;
      await logEvent(tx, created, 1, 'submitted', '', user.name);
      return pieceOut(tx, created);
    }
    const piece = await visiblePiece(tx, user, id, true);
    if (!['review', 'changes', 'requested'].includes(piece.status) || String(piece.revision) !== form.get('revision')) fail(409, 'La pieza cambió. Volvé a abrirla.');
    if (piece.version === 0 && !file) fail(400, 'Adjuntá el material del pedido.');
    if (!file && piece.format !== format) fail(400, 'Adjuntá un archivo para el nuevo formato.');
    const version = piece.version + 1;
    await tx`update ${t.pieces} set title = ${title}, caption = ${caption}, format = ${format}, due = ${due}, status = 'review', version = ${version},
      revision = revision + 1, comment = '', updated = ${now()} where id = ${id}`;
    if (file) await tx`insert into ${t.media} values (${id}, ${version}, ${file.mime}, ${file.path})`;
    else await tx`insert into ${t.media} select piece, ${version}, mime, path from ${t.media} where piece = ${id} and version = ${piece.version}`;
    await logEvent(tx, id, version, 'submitted', '', user.name);
    return pieceOut(tx, id);
  });
}

/* ---------- Pedidos de contenido (el CM encarga, Diseño entrega) ---------- */
async function saveRequest(req, id, user) {
  const input = await jsonBody(req);
  const title = field(input.title, 'El título', 100);
  const brief = field(input.brief, 'Las indicaciones', 1000, false);
  const format = input.format;
  if (!Object.hasOwn(formats, format)) fail(400, 'Elegí Foto, Reel o Historia.');
  const due = dueDate(input.due);
  if (!due) fail(400, 'Elegí la fecha de publicación.');
  return sql.begin(async tx => {
    if (!id) {
      const [designer] = await tx`select id from ${t.users} where role = 'designer' order by id limit 1`;
      const created = randomUUID();
      await tx`insert into ${t.pieces} (id,title,caption,format,status,version,updated,scheduled,owner,due,brief)
        values (${created}, ${title}, '', ${format}, 'requested', 0, ${now()}, null, ${designer?.id || 'diseno'}, ${due}, ${brief})`;
      await logEvent(tx, created, 0, 'requested', '', user.name);
      return pieceOut(tx, created);
    }
    const piece = await visiblePiece(tx, user, id, true);
    if (piece.status !== 'requested' || piece.revision !== input.revision) fail(409, 'El pedido cambió. Volvé a abrirlo.');
    await tx`update ${t.pieces} set title = ${title}, brief = ${brief}, format = ${format}, due = ${due},
      revision = revision + 1, updated = ${now()} where id = ${id}`;
    return pieceOut(tx, id);
  });
}

async function deleteRequest(req, id, user) {
  const input = await jsonBody(req);
  return sql.begin(async tx => {
    const piece = await visiblePiece(tx, user, id, true);
    if (piece.status !== 'requested' || piece.revision !== input.revision) fail(409, 'El pedido cambió. Volvé a abrirlo.');
    await tx`delete from ${t.pieces} where id = ${id}`;
    return { id };
  });
}

const actions = {
  approve: { from: 'review', to: 'approved', event: 'approved' },
  changes: { from: 'review', to: 'changes', event: 'changes' },
  schedule: { from: 'approved', to: 'scheduled', event: 'scheduled' },
  unschedule: { from: 'scheduled', to: 'approved', event: 'unscheduled' }
};

async function change(req, id, action, user) {
  const input = await jsonBody(req);
  if (!Number.isInteger(input.revision)) fail(400, 'Falta la versión de la pieza.');
  const rule = actions[action];
  const comment = action === 'changes' ? field(input.comment, 'El pedido de cambios', 600) : '';
  let scheduled = null;
  if (action === 'schedule') {
    const parsed = new Date(typeof input.scheduled === 'string' ? input.scheduled : NaN);
    if (!Number.isFinite(parsed.getTime()) || parsed.getTime() <= Date.now()) fail(400, 'Elegí una fecha y hora futura.');
    scheduled = parsed.toISOString();
  }
  return sql.begin(async tx => {
    const piece = await visiblePiece(tx, user, id, true);
    if (piece.status !== rule.from || piece.revision !== input.revision) fail(409, 'La pieza cambió. Volvé a abrirla.');
    await tx`update ${t.pieces} set status = ${rule.to}, comment = ${comment}, scheduled = ${scheduled},
      revision = revision + 1, updated = ${now()} where id = ${id}`;
    await logEvent(tx, id, piece.version, rule.event, comment || scheduled || '', user.name);
    return pieceOut(tx, id);
  });
}

/* ---------- Meta Ads (simulación) ---------- */
function campaignById(db, id) {
  return db`select a.id, a.name, a.objective, a.piece, a.version, a.budget_cents::float8 as budget_cents, a.starts, a.ends,
    a.status, a.revision, a.updated, p.title as piece_title
    from ${t.ad_campaigns} a join ${t.pieces} p on p.id = a.piece where a.id = ${id}`.then(rows => rows[0]);
}

function isoDay(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) fail(400, 'Ingresá fechas válidas.');
  const parsed = new Date(value);
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) fail(400, 'Ingresá fechas válidas.');
  return value;
}

async function saveCampaign(req, id) {
  const input = await jsonBody(req);
  return sql.begin(async tx => {
    if (id) await tx`select id from ${t.ad_campaigns} where id = ${id} for update`;
    const current = id ? await campaignById(tx, id) : null;
    if (id && !current) fail(404, 'No encontramos esa campaña.');
    if (current && current.revision !== input.revision) fail(409, 'La campaña cambió. Volvé a abrirla.');
    if (current && (input.action === 'pause' || input.action === 'draft')) {
      const allowed = input.action === 'pause' ? 'draft' : 'paused';
      if (current.status !== allowed) fail(409, 'La campaña cambió. Volvé a abrirla.');
      await tx`update ${t.ad_campaigns} set status = ${input.action === 'pause' ? 'paused' : 'draft'}, revision = revision + 1, updated = ${now()} where id = ${id}`;
      return campaignById(tx, id);
    }
    if (current?.status === 'paused') fail(409, 'Volvé a borrador para editar la campaña.');
    const name = field(input.name, 'El nombre', 100);
    if (!['awareness', 'traffic', 'engagement'].includes(input.objective)) fail(400, 'Elegí un objetivo.');
    const budget = typeof input.budget === 'string' ? input.budget.trim().replace(',', '.') : '';
    if (!/^\d{1,9}(\.\d{1,2})?$/.test(budget) || Number(budget) <= 0) fail(400, 'Ingresá un presupuesto total mayor a cero.');
    const [whole, fraction = ''] = budget.split('.');
    const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
    const starts = isoDay(input.starts);
    const ends = isoDay(input.ends);
    if (ends < starts) fail(400, 'La fecha de cierre debe ser igual o posterior a la de inicio.');
    const pieceId = typeof input.piece === 'string' && new RegExp(`^${uuid}$`).test(input.piece) ? input.piece : null;
    const [piece] = pieceId ? await tx`select * from ${t.pieces} where id = ${pieceId}` : [];
    if (!piece || !['approved', 'scheduled'].includes(piece.status) || piece.version !== input.version) {
      fail(400, 'Elegí una versión aprobada de una pieza de contenido.');
    }
    if (current) {
      await tx`update ${t.ad_campaigns} set name = ${name}, objective = ${input.objective}, piece = ${piece.id}, version = ${piece.version},
        budget_cents = ${cents}, starts = ${starts}, ends = ${ends}, updated = ${now()}, revision = revision + 1 where id = ${id}`;
      return campaignById(tx, id);
    }
    const created = randomUUID();
    await tx`insert into ${t.ad_campaigns} (id,name,objective,piece,version,budget_cents,starts,ends,status,updated)
      values (${created}, ${name}, ${input.objective}, ${piece.id}, ${piece.version}, ${cents}, ${starts}, ${ends}, 'draft', ${now()})`;
    return campaignById(tx, created);
  });
}

/* ==========================================================================
   Respuestas
   ========================================================================== */
const types = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8'],
  '/agenda.js': ['agenda.js', 'text/javascript; charset=utf-8'],
  '/style.css': ['style.css', 'text/css; charset=utf-8'],
  '/fonts/manrope-400.woff2': ['fonts/manrope-400.woff2', 'font/woff2'],
  '/fonts/manrope-500.woff2': ['fonts/manrope-500.woff2', 'font/woff2'],
  '/fonts/manrope-600.woff2': ['fonts/manrope-600.woff2', 'font/woff2'],
  '/fonts/manrope-700.woff2': ['fonts/manrope-700.woff2', 'font/woff2'],
  '/images/huerta.jpg': ['images/huerta.jpg', 'image/jpeg'],
  '/images/barrio.jpg': ['images/barrio.jpg', 'image/jpeg'],
  '/images/agenda.jpg': ['images/agenda.jpg', 'image/jpeg']
};

function json(res, data, status = 200) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

// El permiso se verifica antes; el archivo se entrega con una URL firmada de corta duración.
async function deliverMedia(res, path, download) {
  if (!path) fail(404, 'Archivo no disponible.');
  let url = await signedUrl(path);
  if (download) url += '&download=' + encodeURIComponent(download);
  res.writeHead(302, { Location: url, 'Cache-Control': 'no-store' });
  res.end();
}

const storageOrigin = new URL(supabaseUrl).origin;
const csp = `default-src 'self'; img-src 'self' blob: ${storageOrigin}; media-src 'self' blob: ${storageOrigin}; connect-src 'self' ${storageOrigin}; ` +
  "frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'";

export default async function handler(req, res) {
  const origin = hosted ? `https://${req.headers['x-forwarded-host'] || req.headers.host}` : localOrigin;
  res.setHeader('Content-Security-Policy', csp);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  try {
    if (!hosted && req.headers.host !== new URL(origin).host) fail(403, 'Usá la URL local de Trama.');
    // Abrir la app desde un link externo es una navegación cross-site legítima; todo lo demás (API, media) no.
    const navigation = req.method === 'GET' && req.headers['sec-fetch-mode'] === 'navigate' && !req.url.startsWith('/api/');
    if (req.headers['sec-fetch-site'] === 'cross-site' && !navigation) fail(403, 'Solicitud de otro sitio.');
    if (req.method === 'POST' && req.headers.origin !== origin) fail(403, 'Solicitud de otro origen.');
    const { pathname, searchParams } = new URL(req.url, origin);
    if (req.method === 'GET' && Object.hasOwn(types, pathname)) {
      const [name, mime] = types[pathname];
      const bytes = await readFile(new URL(`./public/${name}`, import.meta.url));
      const cache = mime.startsWith('font/') || mime.startsWith('image/') ? 'public, max-age=86400' : 'no-cache';
      res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': cache });
      res.end(bytes);
      return;
    }
    await init();
    if (pathname === '/api/login' && req.method === 'POST') { await signIn(req, res); return; }
    const user = await currentUser(req);
    if (pathname === '/api/session' && req.method === 'GET') { json(res, user); return; }
    if (pathname === '/api/logout' && req.method === 'POST') {
      await revoke(req);
      res.setHeader('Set-Cookie', cookie(''));
      json(res, {});
      return;
    }
    requireRole(user);
    if (pathname === '/api/uploads' && req.method === 'POST') { json(res, await prepareUpload(req, user), 201); return; }
    if (pathname === '/api/library') {
      requireRole(user, 'designer', 'executive');
      if (req.method === 'GET') {
        json(res, await sql`select id, title, mime, created from ${t.library} order by created desc`);
        return;
      }
      if (req.method === 'POST') {
        requireRole(user, 'executive');
        const form = await multipart(req);
        const title = field(form.get('title'), 'El título', 100);
        const file = await storedUpload(user, form.get('upload'));
        if (!formats.foto.includes(file.mime)) fail(415, 'Adjuntá una foto JPG, PNG o WebP.');
        const id = randomUUID();
        await sql`insert into ${t.library} values (${id}, ${title}, ${file.mime}, ${file.path}, ${now()})`;
        json(res, { id }, 201);
        return;
      }
    }
    const libraryPhoto = new RegExp(`^/library/(${uuid})$`).exec(pathname);
    if (libraryPhoto && req.method === 'GET') {
      requireRole(user, 'designer', 'executive');
      const [asset] = await sql`select * from ${t.library} where id = ${libraryPhoto[1]}`;
      if (!asset) fail(404, 'Archivo no disponible.');
      await deliverMedia(res, asset.path, searchParams.has('download') ? asset.title + '.' + extensions[asset.mime] : '');
      return;
    }
    if (req.method === 'GET' && pathname === '/api/pieces') {
      json(res, user.role === 'designer'
        ? await sql`select p.*, m.mime from ${t.pieces} p left join ${t.media} m on m.piece = p.id and m.version = p.version where p.owner = ${user.id} order by p.updated desc, p.id`
        : await sql`select p.*, m.mime from ${t.pieces} p left join ${t.media} m on m.piece = p.id and m.version = p.version order by p.updated desc, p.id`);
      return;
    }
    if (req.method === 'POST' && pathname === '/api/requests') {
      requireRole(user, 'executive');
      json(res, await saveRequest(req, null, user), 201);
      return;
    }
    const request = new RegExp(`^/api/requests/(${uuid})(/delete)?$`).exec(pathname);
    if (request && req.method === 'POST') {
      requireRole(user, 'executive');
      json(res, request[2] ? await deleteRequest(req, request[1], user) : await saveRequest(req, request[1], user));
      return;
    }
    if (req.method === 'POST' && pathname === '/api/pieces') {
      requireRole(user, 'designer', 'executive');
      json(res, await upload(req, undefined, user), 201);
      return;
    }
    if (pathname === '/api/campaigns') {
      requireRole(user, 'executive');
      if (req.method === 'GET') {
        json(res, await sql`select a.id, a.name, a.objective, a.piece, a.version, a.budget_cents::float8 as budget_cents, a.starts, a.ends,
          a.status, a.revision, a.updated, p.title as piece_title
          from ${t.ad_campaigns} a join ${t.pieces} p on p.id = a.piece order by a.updated desc, a.id`);
        return;
      }
      if (req.method === 'POST') { json(res, await saveCampaign(req), 201); return; }
    }
    const campaign = new RegExp(`^/api/campaigns/(${uuid})$`).exec(pathname);
    if (campaign && req.method === 'POST') {
      requireRole(user, 'executive');
      json(res, await saveCampaign(req, campaign[1]));
      return;
    }
    const match = new RegExp(`^/(api/pieces|media)/(${uuid})(?:/([a-z]+|\\d+))?$`).exec(pathname);
    if (!match) fail(404, 'Página no disponible.');
    const [, group, id, action] = match;
    if (req.method === 'GET' && group === 'media' && /^\d+$/.test(action || '')) {
      await visiblePiece(sql, user, id);
      const [media] = await sql`select path from ${t.media} where piece = ${id} and version = ${Number(action)}`;
      await deliverMedia(res, media?.path);
      return;
    }
    if (req.method === 'GET' && group === 'api/pieces' && !action) {
      await visiblePiece(sql, user, id);
      const piece = await pieceOut(sql, id);
      json(res, { ...piece, activity: await sql`select piece, version, action, note, happened, actor from ${t.activity} where piece = ${id} order by id desc` });
      return;
    }
    if (req.method === 'POST' && group === 'api/pieces') {
      if (action === 'resubmit') {
        requireRole(user, 'designer', 'executive');
        json(res, await upload(req, id, user));
        return;
      }
      if (Object.hasOwn(actions, action)) {
        requireRole(user, action === 'approve' || action === 'changes' ? 'client' : 'executive');
        json(res, await change(req, id, action, user));
        return;
      }
    }
    fail(404, 'Página no disponible.');
  } catch (error) {
    if (!error.status) console.error(error);
    if (!res.headersSent) json(res, { message: error.status ? error.message : 'Ocurrió un error. Volvé a intentar.' }, error.status || 500);
    else res.end();
  }
}

if (!hosted) createServer(handler).listen(port, '127.0.0.1', () => console.log(`Trama disponible en ${localOrigin}`));
