import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { createHash, createHmac, randomBytes, randomUUID, scrypt, scryptSync, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

// En Vercel (hosted) el disco es efímero: la base vive en /tmp y las sesiones son cookies firmadas,
// así funcionan aunque cada pedido llegue a una instancia distinta. Localmente nada cambia.
const hosted = Boolean(process.env.VERCEL);
const port = Number(process.env.PORT || 4317);
const localOrigin = `http://127.0.0.1:${port}`;
const sessionSecret = process.env.TRAMA_SECRET || randomBytes(32).toString('hex');
let dbPath = process.env.TRAMA_DB;
if (!dbPath && hosted) dbPath = '/tmp/trama.sqlite';
if (!dbPath) {
  const dataDir = new URL('./data/', import.meta.url);
  await mkdir(dataDir, { recursive: true });
  dbPath = fileURLToPath(new URL('trama.sqlite', dataDir));
}
const db = new DatabaseSync(dbPath);
db.exec(`
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS pieces (
    id TEXT PRIMARY KEY, title TEXT NOT NULL, caption TEXT NOT NULL, format TEXT NOT NULL,
    status TEXT NOT NULL, version INTEGER NOT NULL, revision INTEGER NOT NULL DEFAULT 1,
    comment TEXT NOT NULL DEFAULT '', scheduled TEXT, updated TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS media (
    piece TEXT REFERENCES pieces(id), version INTEGER, mime TEXT, bytes BLOB, demo TEXT,
    PRIMARY KEY (piece, version)
  );
  CREATE TABLE IF NOT EXISTS activity (
    id INTEGER PRIMARY KEY, piece TEXT REFERENCES pieces(id), version INTEGER,
    action TEXT, note TEXT, happened TEXT
  );
  CREATE TABLE IF NOT EXISTS ad_campaigns (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, objective TEXT NOT NULL,
    piece TEXT NOT NULL, version INTEGER NOT NULL, budget_cents INTEGER NOT NULL,
    starts TEXT NOT NULL, ends TEXT NOT NULL, status TEXT NOT NULL,
    revision INTEGER NOT NULL DEFAULT 1, updated TEXT NOT NULL,
    FOREIGN KEY (piece, version) REFERENCES media(piece, version)
  );
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, role TEXT NOT NULL,
    salt TEXT NOT NULL, password_hash BLOB NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), expires INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS library (
    id TEXT PRIMARY KEY, title TEXT NOT NULL, mime TEXT NOT NULL, bytes BLOB,
    demo TEXT, created TEXT NOT NULL
  );
`);
if (!db.prepare('PRAGMA table_info(pieces)').all().some(column => column.name === 'owner')) {
  db.exec("ALTER TABLE pieces ADD COLUMN owner TEXT NOT NULL DEFAULT 'diseno'");
}
if (!db.prepare('PRAGMA table_info(activity)').all().some(column => column.name === 'actor')) {
  db.exec("ALTER TABLE activity ADD COLUMN actor TEXT NOT NULL DEFAULT ''");
}

const now = () => new Date().toISOString();
const event = db.prepare('INSERT INTO activity (piece,version,action,note,happened,actor) VALUES (?,?,?,?,?,?)');
const insert = db.prepare('INSERT INTO pieces (id,title,caption,format,status,version,updated,scheduled,owner) VALUES (?,?,?,?,?,1,?,?,?)');
const attach = db.prepare('INSERT INTO media (piece,version,mime,bytes,demo) VALUES (?,?,?,?,?)');
const find = db.prepare('SELECT * FROM pieces WHERE id = ?');
const formats = { foto: ['image/jpeg', 'image/png', 'image/webp'], reel: ['video/mp4'] };
const demoAssets = ['huerta', 'barrio', 'agenda'];
const userById = db.prepare('SELECT * FROM users WHERE id=?');
const sessionDigest = token => createHash('sha256').update(token).digest('hex');
const hashPassword = promisify(scrypt);
const sessionDuration = 8 * 60 * 60 * 1000;
const loginAttempts = new Map();

function transaction(work) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = work();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

// IDs fijos para los datos de prueba: si hay varias instancias (Vercel), todas coinciden.
function demoId(name) {
  const hex = createHash('sha256').update('trama-demo:' + name).digest('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

function seed() {
  if (db.prepare('SELECT count(*) AS total FROM pieces').get().total) return;
  const samples = [
    ['huerta', 'Una mañana en la huerta', 'Compartimos una mañana de trabajo con quienes sostienen la huerta comunitaria.', 'review', null],
    ['barrio', 'Un paseo por el barrio', 'Una recorrida por las calles, comercios y espacios que usamos todos los días.', 'approved', null],
    ['agenda', 'Agenda de la semana', 'Fechas y actividades abiertas de esta semana.', 'scheduled', new Date(Date.now() + 36 * 3600000).toISOString()]
  ];
  transaction(() => {
    for (const [image, title, caption, status, date] of samples.toReversed()) {
      const id = demoId(image);
      insert.run(id, title, caption, 'foto', status, now(), date, 'diseno');
      attach.run(id, 1, 'image/jpeg', null, image);
      event.run(id, 1, 'submitted', '', now(), 'Diseño');
      if (status !== 'review') event.run(id, 1, 'approved', '', now(), 'Cliente');
      if (date) event.run(id, 1, 'scheduled', date, now(), 'Ejecutivo / CM');
    }
  });
}
function seedAccounts() {
  if (db.prepare('SELECT count(*) AS total FROM users').get().total) return;
  transaction(() => {
    const addUser = db.prepare('INSERT INTO users VALUES (?,?,?,?,?)');
    for (const [id, name, role] of [['diseno', 'Diseño', 'designer'], ['ejecutivo', 'Ejecutivo / CM', 'executive'], ['cliente', 'Cliente', 'client']]) {
      const salt = randomBytes(16).toString('hex');
      addUser.run(id, name, role, salt, scryptSync('Trama-demo-2026', salt, 64));
    }
    const addAsset = db.prepare('INSERT INTO library VALUES (?,?,?,?,?,?)');
    addAsset.run(demoId('lib-huerta'), 'Fotos de la huerta', 'image/jpeg', null, 'huerta', now());
    addAsset.run(demoId('lib-barrio'), 'Recorrida del barrio', 'image/jpeg', null, 'barrio', now());
  });
}
seedAccounts();
seed();

function fail(status, message) {
  throw Object.assign(new Error(message), { status });
}

function tokenFrom(req) {
  return /(?:^|;\s*)trama_session=([A-Za-z0-9._-]{20,200})(?:;|$)/.exec(req.headers.cookie || '')?.[1];
}

const sign = payload => createHmac('sha256', sessionSecret).update(payload).digest('base64url');

function signedToken(user) {
  const payload = user.id + '.' + (Date.now() + sessionDuration);
  return payload + '.' + sign(payload);
}

function signedUser(token) {
  const [id, expires, signature] = token.split('.');
  if (!id || !expires || !signature) return null;
  const expected = Buffer.from(sign(id + '.' + expires));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given) || Number(expires) <= Date.now()) return null;
  return db.prepare('SELECT id,name,role FROM users WHERE id=?').get(id) || null;
}

function revoke(req) {
  if (hosted) return;
  const token = tokenFrom(req);
  if (token) db.prepare('DELETE FROM sessions WHERE token_hash=?').run(sessionDigest(token));
}

function currentUser(req) {
  const token = tokenFrom(req);
  if (!token) return null;
  if (hosted) return signedUser(token);
  return db.prepare(`SELECT u.id,u.name,u.role FROM users u JOIN sessions s ON s.user_id=u.id
    WHERE s.token_hash=? AND s.expires>?`).get(sessionDigest(token), Date.now()) || null;
}

function requireRole(user, ...roles) {
  if (!user) fail(401, 'Ingresá con tu usuario.');
  if (roles.length && !roles.includes(user.role)) fail(403, 'Tu perfil no tiene acceso a esta acción.');
}

function visiblePiece(user, id) {
  const piece = find.get(id);
  if (!piece || (user.role === 'designer' && piece.owner !== user.id)) fail(404, 'No encontramos esa pieza.');
  return piece;
}

async function signIn(req, res) {
  const input = await jsonBody(req);
  const username = typeof input.username === 'string' ? input.username.trim().toLowerCase() : '';
  const user = userById.get(username);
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
  let token;
  if (hosted) token = signedToken(user);
  else {
    token = randomBytes(32).toString('hex');
    transaction(() => {
      revoke(req);
      db.prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now());
      db.prepare('INSERT INTO sessions VALUES (?,?,?)').run(sessionDigest(token), user.id, Date.now() + sessionDuration);
    });
  }
  res.setHeader('Set-Cookie', `trama_session=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=28800${hosted ? '; Secure' : ''}`);
  json(res, { id: user.id, name: user.name, role: user.role });
}

async function parseBody(req, limit) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > limit) {
      req.resume();
      fail(413, `El archivo supera el límite de ${maxMb} MB.`);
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
  if (!type.startsWith('multipart/form-data;')) fail(415, 'Envía el archivo mediante el formulario.');
  const body = await parseBody(req, maxFile + 16384);
  try { return await new Response(body, { headers: { 'content-type': type } }).formData(); }
  catch { fail(400, 'El formulario está incompleto.'); }
}
// Vercel limita el cuerpo de cada pedido a 4,5 MB.
const maxMb = hosted ? 4 : 24;
const maxFile = maxMb * 1024 * 1024;

async function readUpload(file) {
  if (!(file instanceof File) || !file.size) return null;
  if (file.size > maxFile) fail(413, `El archivo supera el límite de ${maxMb} MB.`);
  return Buffer.from(await file.arrayBuffer());
}

async function upload(req, id, user) {
  const form = await multipart(req);
  const title = field(form.get('title'), 'El título', 100);
  const caption = field(form.get('caption'), 'El texto', 2200, false);
  const format = form.get('format');
  if (!Object.hasOwn(formats, format)) fail(400, 'Elegí Foto o Reel.');
  const bytes = await readUpload(form.get('file'));
  const mime = bytes ? mediaType(bytes) : null;
  if (bytes && !formats[format].includes(mime)) fail(415, 'Usá JPG, PNG o WebP para fotos y MP4 para reels.');

  return transaction(() => {
    if (!id) {
      if (!bytes) fail(400, 'Adjuntá el archivo de la pieza.');
      const created = randomUUID();
      insert.run(created, title, caption, format, 'review', now(), null, user.id);
      attach.run(created, 1, mime, bytes, null);
      event.run(created, 1, 'submitted', '', now(), user.name);
      return find.get(created);
    }
    const piece = visiblePiece(user, id);
    if (!['review', 'changes'].includes(piece.status) || String(piece.revision) !== form.get('revision')) fail(409, 'La pieza cambió. Volvé a abrirla.');
    if (!bytes && piece.format !== format) fail(400, 'Adjuntá un archivo para el nuevo formato.');
    const version = piece.version + 1;
    db.prepare(`UPDATE pieces SET title=?, caption=?, format=?, status='review', version=?,
      revision=revision+1, comment='', updated=? WHERE id=?`).run(title, caption, format, version, now(), id);
    if (bytes) attach.run(id, version, mime, bytes, null);
    else db.prepare('INSERT INTO media SELECT piece, ?, mime, bytes, demo FROM media WHERE piece=? AND version=?').run(version, id, piece.version);
    event.run(id, version, 'submitted', '', now(), user.name);
    return find.get(id);
  });
}

const actions = {
  approve: { from: 'review', to: 'approved', event: 'approved' },
  changes: { from: 'review', to: 'changes', event: 'changes' },
  schedule: { from: 'approved', to: 'scheduled', event: 'scheduled' },
  unschedule: { from: 'scheduled', to: 'approved', event: 'unscheduled' }
};

async function jsonBody(req) {
  if (!(req.headers['content-type'] || '').startsWith('application/json')) fail(415, 'Formato de solicitud incorrecto.');
  const body = await parseBody(req, 8192);
  let input;
  try { input = JSON.parse(body); } catch { fail(400, 'Revisá los datos de la solicitud.'); }
  if (!input || typeof input !== 'object' || Array.isArray(input)) fail(400, 'Revisá los datos de la solicitud.');
  return input;
}

async function change(req, id, action, user) {
  const input = await jsonBody(req);
  if (!input || !Number.isInteger(input.revision)) fail(400, 'Falta la versión de la pieza.');
  const rule = actions[action];
  const comment = action === 'changes' ? field(input.comment, 'El pedido de cambios', 600) : '';
  let scheduled = null;
  if (action === 'schedule') {
    const parsed = new Date(typeof input.scheduled === 'string' ? input.scheduled : NaN);
    if (!Number.isFinite(parsed.getTime()) || parsed.getTime() <= Date.now()) fail(400, 'Elegí una fecha y hora futura.');
    scheduled = parsed.toISOString();
  }
  return transaction(() => {
    const piece = visiblePiece(user, id);
    if (piece.status !== rule.from || piece.revision !== input.revision) fail(409, 'La pieza cambió. Volvé a abrirla.');
    db.prepare('UPDATE pieces SET status=?, comment=?, scheduled=?, revision=revision+1, updated=? WHERE id=?')
      .run(rule.to, comment, scheduled, now(), id);
    event.run(id, piece.version, rule.event, comment || scheduled || '', now(), user.name);
    return find.get(id);
  });
}

const campaignSelect = 'SELECT a.*, p.title AS piece_title FROM ad_campaigns a JOIN pieces p ON p.id=a.piece';
const campaignById = db.prepare(campaignSelect + ' WHERE a.id=?');

function isoDay(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) fail(400, 'Ingresá fechas válidas.');
  const parsed = new Date(value);
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) fail(400, 'Ingresá fechas válidas.');
  return value;
}

async function saveCampaign(req, id) {
  const input = await jsonBody(req);
  return transaction(() => {
    const current = id ? campaignById.get(id) : null;
    if (id && !current) fail(404, 'No encontramos esa campaña.');
    if (current && current.revision !== input.revision) fail(409, 'La campaña cambió. Volvé a abrirla.');
    if (current && (input.action === 'pause' || input.action === 'draft')) {
      const allowed = input.action === 'pause' ? 'draft' : 'paused';
      if (current.status !== allowed) fail(409, 'La campaña cambió. Volvé a abrirla.');
      db.prepare('UPDATE ad_campaigns SET status=?, revision=revision+1, updated=? WHERE id=?')
        .run(input.action === 'pause' ? 'paused' : 'draft', now(), id);
      return campaignById.get(id);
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
    const piece = typeof input.piece === 'string' && find.get(input.piece);
    if (!piece || !['approved', 'scheduled'].includes(piece.status) || piece.version !== input.version) {
      fail(400, 'Elegí una versión aprobada de una pieza de contenido.');
    }
    const data = [name, input.objective, piece.id, piece.version, cents, starts, ends, now()];
    if (current) {
      db.prepare(`UPDATE ad_campaigns SET name=?, objective=?, piece=?, version=?, budget_cents=?,
        starts=?, ends=?, updated=?, revision=revision+1 WHERE id=?`).run(...data, id);
      return campaignById.get(id);
    }
    const created = randomUUID();
    db.prepare(`INSERT INTO ad_campaigns (name,objective,piece,version,budget_cents,starts,ends,updated,id,status)
      VALUES (?,?,?,?,?,?,?,?,?,'draft')`).run(...data, created);
    return campaignById.get(created);
  });
}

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

async function deliverMedia(req, res, media) {
  if (!media) fail(404, 'Archivo no disponible.');
  let bytes = media.bytes;
  if (media.demo) {
    if (!demoAssets.includes(media.demo)) fail(404, 'Archivo no disponible.');
    bytes = await readFile(new URL(`./public/images/${media.demo}.jpg`, import.meta.url));
  }
  const headers = { 'Content-Type': media.mime, 'Cache-Control': 'private, no-store', 'Accept-Ranges': 'bytes' };
  if (req.headers.range) {
    const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
    const start = range?.[1] ? Number(range[1]) : Math.max(0, bytes.length - Number(range?.[2]));
    const end = range?.[1] && range[2] ? Math.min(bytes.length - 1, Number(range[2])) : bytes.length - 1;
    if (!range || !Number.isSafeInteger(start) || start > end) {
      res.writeHead(416, { 'Content-Range': `bytes */${bytes.length}` });
      res.end();
      return;
    }
    res.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${bytes.length}`, 'Content-Length': end - start + 1 });
    res.end(bytes.subarray(start, end + 1));
    return;
  }
  res.writeHead(200, { ...headers, 'Content-Length': bytes.length });
  res.end(bytes);
}

export default async function handler(req, res) {
  const origin = hosted ? `https://${req.headers['x-forwarded-host'] || req.headers.host}` : localOrigin;
  res.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' blob:; media-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'");
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  try {
    if (!hosted && req.headers.host !== new URL(origin).host) fail(403, 'Usá la URL local de Trama.');
    if (req.headers['sec-fetch-site'] === 'cross-site') fail(403, 'Solicitud de otro sitio.');
    if (req.method === 'POST' && req.headers.origin !== origin) fail(403, 'Solicitud de otro origen.');
    const { pathname } = new URL(req.url, origin);
    if (req.method === 'GET' && Object.hasOwn(types, pathname)) {
      const [name, mime] = types[pathname];
      const bytes = await readFile(new URL(`./public/${name}`, import.meta.url));
      const cache = mime.startsWith('font/') || mime.startsWith('image/') ? 'public, max-age=86400' : 'no-cache';
      res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': cache });
      res.end(bytes);
      return;
    }
    if (pathname === '/api/login' && req.method === 'POST') {
      await signIn(req, res);
      return;
    }
    const user = currentUser(req);
    if (pathname === '/api/session' && req.method === 'GET') { json(res, user); return; }
    if (pathname === '/api/logout' && req.method === 'POST') {
      revoke(req);
      res.setHeader('Set-Cookie', `trama_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${hosted ? '; Secure' : ''}`);
      json(res, {});
      return;
    }
    requireRole(user);
    if (pathname === '/api/library') {
      requireRole(user, 'designer', 'executive');
      if (req.method === 'GET') {
        json(res, db.prepare('SELECT id,title,mime,created FROM library ORDER BY created DESC').all());
        return;
      }
      if (req.method === 'POST') {
        requireRole(user, 'executive');
        const form = await multipart(req);
        const title = field(form.get('title'), 'El título', 100);
        const bytes = await readUpload(form.get('file'));
        const mime = bytes && mediaType(bytes);
        if (!formats.foto.includes(mime)) fail(415, 'Adjuntá una foto JPG, PNG o WebP.');
        const id = randomUUID();
        db.prepare('INSERT INTO library VALUES (?,?,?,?,NULL,?)').run(id, title, mime, bytes, now());
        json(res, { id }, 201);
        return;
      }
    }
    const libraryPhoto = /^\/library\/([a-f0-9-]{36})$/.exec(pathname);
    if (libraryPhoto && req.method === 'GET') {
      requireRole(user, 'designer', 'executive');
      await deliverMedia(req, res, db.prepare('SELECT * FROM library WHERE id=?').get(libraryPhoto[1]));
      return;
    }
    if (req.method === 'GET' && pathname === '/api/pieces') {
      const list = user.role === 'designer'
        ? db.prepare('SELECT * FROM pieces WHERE owner=? ORDER BY updated DESC, rowid DESC').all(user.id)
        : db.prepare('SELECT * FROM pieces ORDER BY updated DESC, rowid DESC').all();
      json(res, list);
      return;
    }
    if (req.method === 'POST' && pathname === '/api/pieces') {
      requireRole(user, 'designer', 'executive');
      json(res, await upload(req, undefined, user), 201);
      return;
    }
    if (pathname === '/api/campaigns') {
      requireRole(user, 'executive');
      if (req.method === 'GET') { json(res, db.prepare(campaignSelect + ' ORDER BY a.updated DESC, a.rowid DESC').all()); return; }
      if (req.method === 'POST') { json(res, await saveCampaign(req), 201); return; }
    }
    const campaign = /^\/api\/campaigns\/([a-f0-9-]{36})$/.exec(pathname);
    if (campaign && req.method === 'POST') {
      requireRole(user, 'executive');
      json(res, await saveCampaign(req, campaign[1]));
      return;
    }
    const match = /^\/(api\/pieces|media)\/([a-f0-9-]{36})(?:\/([a-z]+|\d+))?$/.exec(pathname);
    if (!match) fail(404, 'Página no disponible.');
    const [, group, id, action] = match;
    if (req.method === 'GET' && group === 'media' && /^\d+$/.test(action || '')) {
      visiblePiece(user, id);
      await deliverMedia(req, res, db.prepare('SELECT * FROM media WHERE piece=? AND version=?').get(id, Number(action)));
      return;
    }
    if (req.method === 'GET' && group === 'api/pieces' && !action) {
      const piece = visiblePiece(user, id);
      json(res, { ...piece, activity: db.prepare('SELECT * FROM activity WHERE piece=? ORDER BY id DESC').all(id) });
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
