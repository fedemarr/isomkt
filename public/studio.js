/* ==========================================================================
   Estudio · editor de fotos en el navegador. Los videos, Reels e historias
   se editan afuera y se suben ya terminados desde Contenido.
   Un solo lienzo a resolución de Instagram (1080 px de ancho): lo que se ve es
   lo que se exporta. Fotos → JPG. Videos → MP4 (H.264 + AAC) con MediaRecorder.
   ========================================================================== */

const FORMATS = {
  '4:5': { w: 1080, h: 1350, label: 'Feed 4:5' },
  '1:1': { w: 1080, h: 1080, label: 'Cuadrado' },
  '9:16': { w: 1080, h: 1920, label: 'Reel · Historia' }
};
const PALETTE = ['#ffffff', '#17141d', '#5a3dd0', '#f2c94c', '#ef7d3c', '#2fb3a8', '#e0457b'];
const FONTS = {
  manrope: { label: 'Manrope', stack: 'Manrope, system-ui, sans-serif' },
  serif: { label: 'Serif', stack: 'Georgia, "Times New Roman", serif' },
  heavy: { label: 'Impacto', stack: '"Arial Black", Impact, "Segoe UI Black", sans-serif' },
  mono: { label: 'Mono', stack: '"Courier New", ui-monospace, monospace' }
};
const PRESETS = {
  original: { label: 'Original', adjust: {} },
  vivido: { label: 'Vívido', adjust: { contrast: 112, saturation: 138 } },
  calido: { label: 'Cálido', adjust: { warmth: 35, saturation: 108 } },
  frio: { label: 'Frío', adjust: { warmth: -35, contrast: 104 } },
  suave: { label: 'Suave', adjust: { brightness: 106, contrast: 88, saturation: 88 } },
  bn: { label: 'B y N', adjust: { saturation: 0, contrast: 118 } },
  retro: { label: 'Retro', adjust: { sepia: 35, contrast: 94, warmth: 18, vignette: 35 } }
};
const ADJUST_DEFAULT = { brightness: 100, contrast: 100, saturation: 100, warmth: 0, sepia: 0, vignette: 0 };
const ADJUSTERS = [['brightness', 'Brillo', 50, 150], ['contrast', 'Contraste', 50, 150], ['saturation', 'Saturación', 0, 200], ['warmth', 'Temperatura', -100, 100], ['vignette', 'Viñeta', 0, 100]];
const MP4_TYPES = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4'];
const MAX_FILE = 50 * 1024 * 1024;

let uid = 0;
const nextId = () => 'l' + (++uid);
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const seconds = value => {
  const s = Math.max(0, value || 0);
  return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0') + (s < 60 ? '.' + Math.floor((s % 1) * 10) : '');
};

export function createStudio({ icon, safe, getPieces, getLibrary, loadLibrary, notify, handoff, canVersion }) {
  const state = {
    format: '4:5',
    view: { zoom: 1, x: 0, y: 0, flip: false },
    adjust: { ...ADJUST_DEFAULT },
    preset: 'original',
    overlay: { kind: 'none', color: '#17141d', strength: 65 },
    layers: [],
    video: { start: 0, end: 0, muted: false }
  };
  let source = null;          // { kind, el, name, piece }
  let selected = null;
  let tab = 'adjust';
  let sourceTab = 'library';
  let root = null;
  let canvas = null;
  let ctx = null;
  let boxes = new Map();
  let drag = null;
  let guides = { x: false, y: false };
  let exporting = false;
  let frame = 0;
  let audio = null;
  const images = new Map();   // id de capa → HTMLImageElement
  const past = [];
  const future = [];

  /* ---------- Historial (deshacer / rehacer) ---------- */
  const snapshot = () => JSON.stringify({ format: state.format, view: state.view, adjust: state.adjust, preset: state.preset, overlay: state.overlay, layers: state.layers, video: state.video });
  let last = snapshot();
  function commit() {
    const now = snapshot();
    if (now === last) return;
    past.push(last);
    if (past.length > 60) past.shift();
    future.length = 0;
    last = now;
    syncHistoryButtons();
  }
  function restore(text) {
    const data = JSON.parse(text);
    Object.assign(state, data);
    last = text;
    if (selected && !state.layers.some(layer => layer.id === selected)) selected = null;
    resizeCanvas();
    renderInspector();
    syncHistoryButtons();
  }
  function undo() { if (past.length) { future.push(last); restore(past.pop()); } }
  function redo() { if (future.length) { past.push(last); restore(future.pop()); } }
  function syncHistoryButtons() {
    if (!root) return;
    root.querySelector('[data-undo]').disabled = !past.length;
    root.querySelector('[data-redo]').disabled = !future.length;
  }

  /* ---------- Fuente (foto o video) ---------- */
  function loadSource({ url, kind, name, piece = null, revoke = false }) {
    return new Promise((resolve, reject) => {
      const el = document.createElement(kind === 'video' ? 'video' : 'img');
      el.crossOrigin = 'anonymous';
      const done = () => {
        if (source?.revoke) URL.revokeObjectURL(source.el.src);
        if (source?.kind === 'video') source.el.pause();
        audio = null;
        source = { kind, el, name, piece, revoke };
        state.view = { zoom: 1, x: 0, y: 0, flip: false };
        if (kind === 'video') {
          state.video = { start: 0, end: Math.min(el.duration || 0, 900), muted: false };
          el.loop = false;
          el.playsInline = true;
          if (state.format === '4:5' && el.videoHeight > el.videoWidth) state.format = '9:16';
        }
        last = snapshot();
        past.length = future.length = 0;
        mountDom();
        resolve();
      };
      el.onerror = () => reject(new Error('No pudimos abrir el archivo.'));
      if (kind === 'video') {
        el.preload = 'auto';
        el.muted = false;
        el.onloadeddata = done;
      } else el.onload = done;
      el.src = url;
    });
  }

  async function openPiece(piece) {
    await loadSource({ url: '/media/' + piece.id + '/' + piece.version, kind: piece.format === 'reel' ? 'video' : 'image', name: piece.title, piece: canVersion(piece) ? piece : null });
  }

  /* ---------- Dibujo ---------- */
  const dims = () => FORMATS[state.format];

  function resizeCanvas() {
    if (!canvas) return;
    const { w, h } = dims();
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    canvas.closest('.stage-frame').dataset.format = state.format;
  }

  function filterString() {
    const a = state.adjust;
    return `brightness(${a.brightness}%) contrast(${a.contrast}%) saturate(${a.saturation}%) sepia(${a.sepia}%)`;
  }

  function wrapLines(text, max) {
    const lines = [];
    for (const paragraph of String(text).split('\n')) {
      let line = '';
      for (const word of paragraph.split(/\s+/).filter(Boolean)) {
        const next = line ? line + ' ' + word : word;
        if (line && ctx.measureText(next).width > max) { lines.push(line); line = word; }
        else line = next;
      }
      lines.push(line);
    }
    return lines;
  }

  function draw() {
    if (!ctx) return;
    const { w: W, h: H } = dims();
    boxes = new Map();
    ctx.save();
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#17141d';
    ctx.fillRect(0, 0, W, H);
    if (source) {
      const el = source.el;
      const mw = source.kind === 'video' ? el.videoWidth : el.naturalWidth;
      const mh = source.kind === 'video' ? el.videoHeight : el.naturalHeight;
      if (mw && mh) {
        const scale = Math.max(W / mw, H / mh) * state.view.zoom;
        const dw = mw * scale;
        const dh = mh * scale;
        const dx = (W - dw) / 2 + state.view.x * W;
        const dy = (H - dh) / 2 + state.view.y * H;
        ctx.save();
        ctx.filter = filterString();
        if (state.view.flip) { ctx.translate(W, 0); ctx.scale(-1, 1); }
        ctx.drawImage(el, state.view.flip ? W - dx - dw : dx, dy, dw, dh);
        ctx.restore();
      }
      const warmth = state.adjust.warmth;
      if (warmth) {
        ctx.save();
        ctx.globalCompositeOperation = 'soft-light';
        ctx.fillStyle = warmth > 0 ? `rgba(255,138,40,${warmth / 100 * 0.7})` : `rgba(50,120,255,${-warmth / 100 * 0.7})`;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }
      if (state.adjust.vignette) {
        const gradient = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.hypot(W, H) / 2);
        gradient.addColorStop(0, 'rgba(0,0,0,0)');
        gradient.addColorStop(1, `rgba(0,0,0,${state.adjust.vignette / 100 * 0.85})`);
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, W, H);
      }
    }
    drawOverlay(W, H);
    for (const layer of state.layers) drawLayer(layer, W, H);
    if (!exporting) drawSelection(W, H);
    ctx.restore();
  }

  function drawOverlay(W, H) {
    const { kind, color, strength } = state.overlay;
    if (kind === 'none') return;
    const alpha = Math.round(strength / 100 * 255).toString(16).padStart(2, '0');
    if (kind === 'full') { ctx.fillStyle = color + alpha; ctx.fillRect(0, 0, W, H); return; }
    const gradient = kind === 'bottom' ? ctx.createLinearGradient(0, H * 0.35, 0, H) : ctx.createLinearGradient(0, H * 0.65, 0, 0);
    gradient.addColorStop(0, color + '00');
    gradient.addColorStop(1, color + alpha);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, W, H);
  }

  function drawLayer(layer, W, H) {
    ctx.save();
    ctx.globalAlpha = (layer.opacity ?? 100) / 100;
    if (layer.type === 'text') {
      const font = FONTS[layer.font] || FONTS.manrope;
      const text = layer.upper ? layer.text.toLocaleUpperCase('es-AR') : layer.text;
      ctx.font = `${layer.weight} ${layer.size}px ${font.stack}`;
      if ('letterSpacing' in ctx) ctx.letterSpacing = (layer.tracking || 0) + 'px';
      const lines = wrapLines(text || ' ', layer.width * W);
      const lineHeight = layer.size * (layer.leading || 1.12);
      const widths = lines.map(line => ctx.measureText(line).width);
      const bw = Math.max(...widths, 10);
      const bh = lines.length * lineHeight;
      const cx = layer.x * W;
      const cy = layer.y * H;
      const left = cx - bw / 2;
      const top = cy - bh / 2;
      const pad = layer.size * 0.38;
      if (layer.bg) {
        ctx.fillStyle = layer.bg;
        ctx.beginPath();
        ctx.roundRect(left - pad, top - pad * 0.7, bw + pad * 2, bh + pad * 1.4, pad * 0.7);
        ctx.fill();
      }
      if (layer.shadow) { ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = layer.size * 0.35; ctx.shadowOffsetY = layer.size * 0.06; }
      ctx.fillStyle = layer.color;
      ctx.textBaseline = 'middle';
      lines.forEach((line, index) => {
        const x = layer.align === 'left' ? left : layer.align === 'right' ? left + bw - widths[index] : cx - widths[index] / 2;
        ctx.fillText(line, x, top + lineHeight * (index + 0.5));
      });
      boxes.set(layer.id, { x: left - pad, y: top - pad * 0.7, w: bw + pad * 2, h: bh + pad * 1.4 });
    }
    if (layer.type === 'rect') {
      const w = layer.w * W;
      const h = layer.h * H;
      const x = layer.x * W - w / 2;
      const y = layer.y * H - h / 2;
      ctx.fillStyle = layer.color;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, Math.min(w, h) / 2 * (layer.radius || 0) / 100);
      ctx.fill();
      boxes.set(layer.id, { x, y, w, h });
    }
    if (layer.type === 'image') {
      const img = images.get(layer.id);
      if (img?.naturalWidth) {
        const w = layer.w * W;
        const h = w * img.naturalHeight / img.naturalWidth;
        const x = layer.x * W - w / 2;
        const y = layer.y * H - h / 2;
        ctx.drawImage(img, x, y, w, h);
        boxes.set(layer.id, { x, y, w, h });
      }
    }
    ctx.restore();
  }

  function drawSelection(W, H) {
    if (guides.x) { ctx.strokeStyle = '#f2c94c'; ctx.lineWidth = 2; ctx.setLineDash([12, 10]); ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke(); }
    if (guides.y) { ctx.strokeStyle = '#f2c94c'; ctx.lineWidth = 2; ctx.setLineDash([12, 10]); ctx.beginPath(); ctx.moveTo(0, H / 2); ctx.lineTo(W, H / 2); ctx.stroke(); }
    const box = selected && boxes.get(selected);
    if (!box) return;
    ctx.setLineDash([]);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#ffffff';
    ctx.strokeRect(box.x - 6, box.y - 6, box.w + 12, box.h + 12);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#7a5cf0';
    ctx.strokeRect(box.x - 6, box.y - 6, box.w + 12, box.h + 12);
  }

  function loop() {
    if (!canvas?.isConnected) { frame = 0; return; }
    if (source?.kind === 'video' && !source.el.paused && !exporting) {
      if (source.el.currentTime >= state.video.end - 0.03) source.el.currentTime = state.video.start;
      syncVideoBar();
    }
    draw();
    frame = requestAnimationFrame(loop);
  }

  /* ---------- Capas ---------- */
  const layerById = id => state.layers.find(layer => layer.id === id);

  function addText(preset = {}) {
    const layer = { id: nextId(), type: 'text', text: 'Escribí tu título', x: 0.5, y: 0.5, width: 0.82, size: 92, weight: 700, font: 'manrope', color: '#ffffff', align: 'center', bg: '', shadow: true, upper: false, tracking: 0, leading: 1.1, opacity: 100, ...preset };
    state.layers.push(layer);
    selected = layer.id;
    tab = 'text';
    return layer;
  }

  function addRect(preset = {}) {
    const layer = { id: nextId(), type: 'rect', x: 0.5, y: 0.82, w: 1, h: 0.16, color: '#5a3dd0', radius: 0, opacity: 92, ...preset };
    state.layers.splice(Math.max(0, state.layers.findIndex(l => l.type === 'text')), 0, layer);
    if (!state.layers.includes(layer)) state.layers.push(layer);
    selected = layer.id;
    tab = 'elements';
    return layer;
  }

  function applyTemplate(name) {
    const tall = state.format === '9:16';
    if (name === 'titulo') {
      state.overlay = { kind: 'bottom', color: '#17141d', strength: 88 };
      addRect({ x: 0.165, y: tall ? 0.72 : 0.7, w: 0.1, h: 0.009, color: '#f2c94c', radius: 100, opacity: 100 });
      addText({ text: 'Título de la pieza', x: 0.5, y: tall ? 0.79 : 0.79, size: 96, align: 'left', width: 0.82, shadow: false });
      addText({ text: 'Sábado 10 h · Lugar del encuentro', x: 0.5, y: tall ? 0.87 : 0.9, size: 42, weight: 600, align: 'left', width: 0.82, color: '#ffffffdd', shadow: false });
    }
    if (name === 'cita') {
      state.overlay = { kind: 'full', color: '#17141d', strength: 55 };
      addText({ text: '“Una frase que quieras destacar.”', font: 'serif', weight: 700, size: 88, y: 0.46, width: 0.78 });
      addText({ text: '— Nombre y apellido', size: 40, weight: 600, y: tall ? 0.6 : 0.64, color: '#f2c94c', shadow: false });
    }
    if (name === 'banda') {
      addRect({ x: 0.5, y: tall ? 0.5 : 0.5, w: 1, h: tall ? 0.14 : 0.2, color: '#5a3dd0', opacity: 94 });
      addText({ text: 'ANUNCIO IMPORTANTE', font: 'heavy', weight: 900, size: tall ? 84 : 90, y: 0.5, shadow: false, upper: true, tracking: 2 });
    }
    if (name === 'historia') {
      state.overlay = { kind: 'top', color: '#17141d', strength: 70 };
      addText({ text: 'Hoy', size: 120, y: 0.14, shadow: false });
      addText({ text: 'Más info en el link', size: 40, weight: 700, y: tall ? 0.88 : 0.86, bg: '#ffffff', color: '#17141d', shadow: false });
    }
    if (name === 'precio') {
      addRect({ x: 0.78, y: 0.16, w: 0.3, h: tall ? 0.13 : 0.19, color: '#ef7d3c', radius: 100, opacity: 100 });
      addText({ text: 'GRATIS', font: 'heavy', size: 52, x: 0.78, y: 0.16, width: 0.3, shadow: false, upper: true });
    }
  }

  function addImageLayer(file) {
    const img = new Image();
    const layer = { id: nextId(), type: 'image', x: 0.2, y: 0.1, w: 0.24, opacity: 100 };
    img.onload = () => { images.set(layer.id, img); state.layers.push(layer); selected = layer.id; tab = 'elements'; commit(); renderInspector(); };
    img.onerror = () => notify('No pudimos abrir esa imagen.', 'error');
    img.src = URL.createObjectURL(file);
  }

  /* ---------- Interacción sobre el lienzo ---------- */
  function point(event) {
    const rect = canvas.getBoundingClientRect();
    const { w, h } = dims();
    return { x: (event.clientX - rect.left) * (w / rect.width), y: (event.clientY - rect.top) * (h / rect.height) };
  }

  function hit(p) {
    for (const layer of [...state.layers].reverse()) {
      const box = boxes.get(layer.id);
      if (box && p.x >= box.x && p.x <= box.x + box.w && p.y >= box.y && p.y <= box.y + box.h) return layer;
    }
    return null;
  }

  function onPointerDown(event) {
    if (exporting) return;
    const p = point(event);
    const layer = hit(p);
    canvas.setPointerCapture(event.pointerId);
    if (layer) {
      const changed = selected !== layer.id;
      selected = layer.id;
      if (changed) { tab = layer.type === 'text' ? 'text' : 'elements'; renderInspector(); }
      drag = { kind: 'layer', id: layer.id, start: p, origin: { x: layer.x, y: layer.y } };
    } else {
      if (selected) { selected = null; renderInspector(); }
      if (source) drag = { kind: 'view', start: p, origin: { x: state.view.x, y: state.view.y } };
    }
  }

  function onPointerMove(event) {
    if (!drag) {
      canvas.style.cursor = hit(point(event)) ? 'move' : source ? 'grab' : 'default';
      return;
    }
    const p = point(event);
    const { w, h } = dims();
    const dx = (p.x - drag.start.x) / w;
    const dy = (p.y - drag.start.y) / h;
    if (drag.kind === 'layer') {
      const layer = layerById(drag.id);
      let x = drag.origin.x + dx;
      let y = drag.origin.y + dy;
      guides.x = Math.abs(x - 0.5) < 0.012;
      guides.y = Math.abs(y - 0.5) < 0.012;
      if (guides.x) x = 0.5;
      if (guides.y) y = 0.5;
      layer.x = clamp(x, -0.2, 1.2);
      layer.y = clamp(y, -0.2, 1.2);
    } else {
      state.view.x = clamp(drag.origin.x + dx, -1, 1);
      state.view.y = clamp(drag.origin.y + dy, -1, 1);
    }
  }

  function onPointerUp() {
    if (!drag) return;
    drag = null;
    guides = { x: false, y: false };
    commit();
  }

  function onWheel(event) {
    if (!source || exporting) return;
    event.preventDefault();
    const layer = selected && layerById(selected);
    if (layer?.type === 'text') layer.size = clamp(Math.round(layer.size * (event.deltaY < 0 ? 1.05 : 0.95)), 16, 320);
    else if (layer?.w) layer.w = clamp(layer.w * (event.deltaY < 0 ? 1.04 : 0.96), 0.03, 1.4);
    else state.view.zoom = clamp(state.view.zoom * (event.deltaY < 0 ? 1.05 : 0.95), 1, 4);
    clearTimeout(onWheel.timer);
    onWheel.timer = setTimeout(() => { commit(); renderInspector(); }, 250);
  }

  /* ---------- Video ---------- */
  function syncVideoBar() {
    const bar = root?.querySelector('.video-bar');
    if (!bar || source?.kind !== 'video') return;
    const el = source.el;
    bar.querySelector('[data-time]').textContent = seconds(el.currentTime - state.video.start) + ' / ' + seconds(state.video.end - state.video.start);
    const scrub = bar.querySelector('[data-scrub]');
    if (document.activeElement !== scrub) scrub.value = String(el.currentTime);
    bar.querySelector('[data-play]').innerHTML = icon(el.paused ? 'play' : 'pause');
    bar.querySelector('[data-play]').setAttribute('aria-label', el.paused ? 'Reproducir' : 'Pausar');
  }

  function ensureAudio() {
    if (audio || source?.kind !== 'video') return audio;
    try {
      const context = new AudioContext();
      const node = context.createMediaElementSource(source.el);
      const destination = context.createMediaStreamDestination();
      node.connect(destination);
      node.connect(context.destination);
      audio = { context, destination };
    } catch { audio = null; }
    return audio;
  }

  /* ---------- Exportar ---------- */
  function exportImage() {
    exporting = true;
    draw();
    return new Promise(resolve => canvas.toBlob(blob => { exporting = false; resolve(blob); }, 'image/jpeg', 0.92));
  }

  async function exportVideo(progress) {
    const type = MP4_TYPES.find(candidate => window.MediaRecorder?.isTypeSupported(candidate));
    if (!type) throw new Error('Este navegador no puede exportar MP4. Usá Chrome, Edge o Safari.');
    const el = source.el;
    const { start, end, muted } = state.video;
    const stream = canvas.captureStream(30);
    if (!muted) {
      const sound = ensureAudio();
      if (sound) { await sound.context.resume(); sound.destination.stream.getAudioTracks().forEach(track => stream.addTrack(track)); }
    }
    const recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 8_000_000, audioBitsPerSecond: 160_000 });
    const chunks = [];
    recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
    exporting = true;
    el.pause();
    el.muted = muted;
    el.currentTime = start;
    await new Promise(resolve => el.addEventListener('seeked', resolve, { once: true }));
    const finished = new Promise(resolve => { recorder.onstop = resolve; });
    recorder.start(250);
    await el.play();
    await new Promise(resolve => {
      const tick = () => {
        progress(clamp((el.currentTime - start) / (end - start), 0, 1));
        if (el.currentTime >= end - 0.02 || el.ended) { resolve(); return; }
        if ('requestVideoFrameCallback' in el) el.requestVideoFrameCallback(tick); else requestAnimationFrame(tick);
      };
      tick();
    });
    el.pause();
    recorder.stop();
    await finished;
    stream.getVideoTracks().forEach(track => track.stop());
    exporting = false;
    el.muted = false;
    el.currentTime = start;
    return new Blob(chunks, { type: 'video/mp4' });
  }

  async function render(kind) {
    if (!source) { notify('Elegí una foto o un video primero.', 'error'); return null; }
    const overlay = root.querySelector('.export-overlay');
    const bar = overlay.querySelector('.progress-track span');
    const label = overlay.querySelector('[data-export-label]');
    overlay.hidden = false;
    bar.style.width = '0%';
    try {
      if (source.kind === 'image') {
        label.textContent = 'Generando la imagen…';
        const blob = await exportImage();
        bar.style.width = '100%';
        return new File([blob], (kind === 'download' ? slug(source.name) : 'estudio') + '.jpg', { type: 'image/jpeg' });
      }
      label.textContent = 'Grabando el video en tiempo real. Dejá esta pestaña abierta…';
      const blob = await exportVideo(value => {
        bar.style.width = Math.round(value * 100) + '%';
        label.textContent = 'Grabando el video… ' + Math.round(value * 100) + '%. Dejá esta pestaña abierta.';
      });
      if (blob.size > MAX_FILE) throw new Error('El video exportado supera 50 MB. Acortalo un poco.');
      return new File([blob], (kind === 'download' ? slug(source.name) : 'reel') + '.mp4', { type: 'video/mp4' });
    } catch (error) {
      exporting = false;
      notify(error.message || 'No pudimos exportar.', 'error');
      return null;
    } finally {
      overlay.hidden = true;
    }
  }

  const slug = text => String(text || 'trama').toLocaleLowerCase('es-AR').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'trama';

  /* ---------- Interfaz ---------- */
  function sourcesMarkup() {
    if (sourceTab === 'library') {
      const library = getLibrary();
      if (library === null) return '<p class="help center">Cargando fotos…</p>';
      if (!library.length) return '<p class="help center">Todavía no hay fotos en la biblioteca.</p>';
      return library.map(asset => '<button class="source" data-src-library="' + asset.id + '" title="' + safe(asset.title) + '"><img src="/library/' + asset.id + '" alt="" loading="lazy"><span>' + safe(asset.title) + '</span></button>').join('');
    }
    const pieces = getPieces();
    if (!pieces.length) return '<p class="help center">No hay piezas para editar.</p>';
    return pieces.map(piece => '<button class="source" data-src-piece="' + piece.id + '" title="' + safe(piece.title) + '">' +
      (piece.format === 'reel'
        ? '<video src="/media/' + piece.id + '/' + piece.version + '#t=0.1" muted preload="metadata" crossorigin="anonymous"></video><span class="reel-mark">' + icon('play') + '</span>'
        : '<img src="/media/' + piece.id + '/' + piece.version + '" alt="" loading="lazy">') +
      '<span>' + safe(piece.title) + ' · v' + piece.version + '</span></button>').join('');
  }

  function range(name, label, min, max, value, step = 1, attr = 'data-adjust') {
    return '<label class="slider"><span class="slider-head"><span>' + label + '</span><output>' + value + '</output></span>' +
      '<input type="range" ' + attr + '="' + name + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + value + '"></label>';
  }

  function swatches(name, current, allowEmpty = false) {
    return '<div class="swatch-row" role="group">' + (allowEmpty ? '<button class="swatch none" data-color="' + name + '" data-value="" aria-pressed="' + (!current) + '" aria-label="Sin color"></button>' : '') +
      PALETTE.map((color, index) => '<button class="swatch c' + index + '" data-color="' + name + '" data-value="' + color + '" aria-pressed="' + (current?.toLowerCase().startsWith(color)) + '" aria-label="Color ' + color + '"></button>').join('') +
      '<label class="swatch custom" aria-label="Otro color"><input type="color" data-color-input="' + name + '" value="' + ((current || '#ffffff').slice(0, 7)) + '"></label></div>';
  }

  function adjustPanel() {
    return '<div class="ins-section"><h3>Filtros</h3><div class="presets">' + Object.entries(PRESETS).map(([key, preset]) =>
      '<button class="preset' + (state.preset === key ? ' on' : '') + '" data-preset="' + key + '" aria-pressed="' + (state.preset === key) + '"><span class="preset-chip p-' + key + '"></span>' + preset.label + '</button>').join('') + '</div></div>' +
      '<div class="ins-section"><h3>Ajustes</h3>' + ADJUSTERS.map(([key, label, min, max]) => range(key, label, min, max, state.adjust[key])).join('') + '</div>' +
      '<div class="ins-section"><h3>Encuadre</h3>' + range('zoom', 'Zoom', 1, 4, state.view.zoom.toFixed(2), 0.01, 'data-view') +
      '<div class="ins-row"><button class="button sm" data-flip>' + icon('flip') + 'Espejar</button><button class="button sm ghost" data-reset-view>Centrar</button></div>' +
      '<p class="help">Arrastrá la foto sobre el lienzo para reencuadrar. Con la rueda del mouse hacés zoom.</p></div>' +
      '<div class="ins-section"><h3>Degradado para texto</h3><div class="choice compact">' +
      [['none', 'Ninguno'], ['bottom', 'Abajo'], ['top', 'Arriba'], ['full', 'Total']].map(([key, label]) =>
        '<label><input type="radio" name="overlay" value="' + key + '"' + (state.overlay.kind === key ? ' checked' : '') + '><span>' + label + '</span></label>').join('') + '</div>' +
      (state.overlay.kind !== 'none' ? swatches('overlay', state.overlay.color) + range('strength', 'Intensidad', 10, 100, state.overlay.strength, 1, 'data-overlay') : '') +
      '</div><button class="button ghost sm block" data-reset-adjust>Restablecer ajustes</button>';
  }

  function textPanel() {
    const layer = selected && layerById(selected);
    const add = '<div class="ins-section"><h3>Agregar texto</h3><div class="text-adds">' +
      '<button class="add-text t-title" data-add-text="title">Título</button><button class="add-text t-sub" data-add-text="subtitle">Subtítulo</button><button class="add-text t-body" data-add-text="body">Texto</button><button class="add-text t-tag" data-add-text="tag">Etiqueta</button></div></div>';
    if (!layer || layer.type !== 'text') return add + '<p class="help">Tocá un texto sobre el lienzo para editarlo.</p>';
    return add + '<div class="ins-section"><h3>Texto seleccionado</h3>' +
      '<label class="field"><textarea data-layer="text" rows="3" aria-label="Contenido del texto">' + safe(layer.text) + '</textarea></label>' +
      '<div class="pair tight"><label class="field"><span>Tipografía</span><select data-layer="font">' + Object.entries(FONTS).map(([key, font]) => '<option value="' + key + '"' + (layer.font === key ? ' selected' : '') + '>' + font.label + '</option>').join('') + '</select></label>' +
      '<label class="field"><span>Peso</span><select data-layer="weight">' + [[500, 'Normal'], [600, 'Semi'], [700, 'Negrita'], [900, 'Extra']].map(([value, label]) => '<option value="' + value + '"' + (Number(layer.weight) === value ? ' selected' : '') + '>' + label + '</option>').join('') + '</select></label></div>' +
      range('size', 'Tamaño', 16, 320, layer.size, 1, 'data-layer') + range('width', 'Ancho de caja', 0.2, 1, layer.width, 0.01, 'data-layer') +
      '<div class="ins-row"><div class="segmented" role="group" aria-label="Alineación">' + ['left', 'center', 'right'].map(a => '<button data-align="' + a + '" aria-pressed="' + (layer.align === a) + '" aria-label="Alinear ' + ({ left: 'a la izquierda', center: 'al centro', right: 'a la derecha' })[a] + '">' + icon('align-' + a) + '</button>').join('') + '</div>' +
      '<button class="button sm' + (layer.upper ? ' on' : '') + '" data-toggle-layer="upper" aria-pressed="' + Boolean(layer.upper) + '">AA</button>' +
      '<button class="button sm' + (layer.shadow ? ' on' : '') + '" data-toggle-layer="shadow" aria-pressed="' + Boolean(layer.shadow) + '">Sombra</button></div>' +
      '<span class="field-label">Color</span>' + swatches('text', layer.color) +
      '<span class="field-label">Fondo</span>' + swatches('bg', layer.bg, true) +
      range('opacity', 'Opacidad', 10, 100, layer.opacity, 1, 'data-layer') + layerActions() + '</div>';
  }

  function elementsPanel() {
    const layer = selected && layerById(selected);
    let props = '';
    if (layer?.type === 'rect') {
      props = '<div class="ins-section"><h3>Forma seleccionada</h3>' + swatches('rect', layer.color) +
        range('w', 'Ancho', 0.02, 1.2, layer.w, 0.01, 'data-layer') + range('h', 'Alto', 0.005, 1.2, layer.h, 0.005, 'data-layer') +
        range('radius', 'Redondeo', 0, 100, layer.radius, 1, 'data-layer') + range('opacity', 'Opacidad', 5, 100, layer.opacity, 1, 'data-layer') + layerActions() + '</div>';
    }
    if (layer?.type === 'image') {
      props = '<div class="ins-section"><h3>Imagen seleccionada</h3>' + range('w', 'Tamaño', 0.03, 1.2, layer.w, 0.01, 'data-layer') +
        range('opacity', 'Opacidad', 5, 100, layer.opacity, 1, 'data-layer') + layerActions() + '</div>';
    }
    return '<div class="ins-section"><h3>Plantillas</h3><div class="templates">' +
      [['titulo', 'Título abajo'], ['cita', 'Cita'], ['banda', 'Banda'], ['historia', 'Historia'], ['precio', 'Sello']].map(([key, label]) =>
        '<button class="template tpl-' + key + '" data-template="' + key + '"><span class="tpl-art" aria-hidden="true"><i></i><b></b></span>' + label + '</button>').join('') + '</div>' +
      '<p class="help">Base genérica. Después se reemplaza con los colores, la tipografía y el logo de la marca.</p></div>' +
      '<div class="ins-section"><h3>Formas e imágenes</h3><div class="ins-row wrap">' +
      '<button class="button sm" data-add-rect="band">' + icon('square') + 'Banda</button><button class="button sm" data-add-rect="pill">Píldora</button><button class="button sm" data-add-rect="box">Recuadro</button>' +
      '<label class="button sm">' + icon('image') + 'Logo o imagen<input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" data-add-image hidden></label></div></div>' +
      props + layersList();
  }

  function layersList() {
    if (!state.layers.length) return '';
    const label = layer => layer.type === 'text' ? '“' + safe((layer.text || '').slice(0, 26)) + '”' : layer.type === 'rect' ? 'Forma' : 'Imagen';
    return '<div class="ins-section"><h3>Capas</h3><ul class="layers">' + [...state.layers].reverse().map(layer =>
      '<li><button class="layer-item' + (layer.id === selected ? ' on' : '') + '" data-select-layer="' + layer.id + '">' + icon(layer.type === 'text' ? 'type' : layer.type === 'rect' ? 'square' : 'image') + '<span>' + label(layer) + '</span></button></li>').join('') + '</ul></div>';
  }

  function layerActions() {
    return '<div class="ins-row"><button class="button sm icon" data-layer-move="up" aria-label="Traer adelante">' + icon('arrow-up') + '</button>' +
      '<button class="button sm icon" data-layer-move="down" aria-label="Llevar atrás">' + icon('arrow-down') + '</button>' +
      '<button class="button sm" data-duplicate>Duplicar</button><button class="button sm danger" data-delete-layer>' + icon('trash') + 'Borrar</button></div>';
  }

  function videoPanel() {
    if (source?.kind !== 'video') return '<p class="help">Abrí un video para recortarlo.</p>';
    const duration = source.el.duration || 0;
    const length = state.video.end - state.video.start;
    return '<div class="ins-section"><h3>Recorte</h3>' +
      range('start', 'Inicio · ' + seconds(state.video.start), 0, duration, state.video.start.toFixed(1), 0.1, 'data-video') +
      range('end', 'Fin · ' + seconds(state.video.end), 0, duration, state.video.end.toFixed(1), 0.1, 'data-video') +
      '<p class="help">Duración final: <strong>' + seconds(length) + '</strong>' + (length > 90 ? ' · Para Reels se recomienda hasta 90 s.' : length < 3 ? ' · Instagram pide al menos 3 s.' : '') + '</p>' +
      '<div class="ins-row"><button class="button sm" data-mark="start">Inicio aquí</button><button class="button sm" data-mark="end">Fin aquí</button></div></div>' +
      '<div class="ins-section"><h3>Sonido</h3><label class="check"><input type="checkbox" data-mute' + (state.video.muted ? ' checked' : '') + '><span>Exportar sin sonido</span></label></div>' +
      '<div class="ins-section"><h3>Exportación</h3><p class="help">El video se graba en tiempo real con los filtros, textos y formas, en MP4 (H.264) a 1080 px. Un Reel de 30 s tarda unos 30 s en generarse.</p></div>';
  }

  function renderInspector() {
    if (!root) return;
    const tabs = [['adjust', 'Ajustar', 'sliders'], ['text', 'Texto', 'type'], ['elements', 'Elementos', 'square']];
    if (source?.kind === 'video') tabs.push(['video', 'Video', 'film']);
    if (!tabs.some(([key]) => key === tab)) tab = 'adjust';
    root.querySelector('.ins-tabs').innerHTML = tabs.map(([key, label, glyph]) =>
      '<button class="ins-tab" data-tab="' + key + '" aria-pressed="' + (tab === key) + '">' + icon(glyph) + '<span>' + label + '</span></button>').join('');
    const body = { adjust: adjustPanel, text: textPanel, elements: elementsPanel, video: videoPanel }[tab]();
    root.querySelector('.ins-body').innerHTML = body;
    root.querySelector('.ins-body').classList.toggle('disabled', !source && tab !== 'elements' && tab !== 'text');
    syncHistoryButtons();
  }

  function renderHeader() {
    if (!root) return;
    const piece = source?.piece;
    root.querySelector('[data-origin]').textContent = !source ? 'Elegí una foto o una pieza para empezar.'
      : piece ? 'Editando «' + piece.title + '» · al guardar se crea la versión ' + (piece.version + 1)
      : 'Editando «' + source.name + '» · se guardará como pieza nueva';
    const button = root.querySelector('[data-export]');
    button.disabled = !source;
    button.innerHTML = icon('arrow-right') + (piece ? 'Guardar como versión ' + (piece.version + 1) : 'Usar como pieza');
    root.querySelector('[data-download]').disabled = !source;
    root.querySelectorAll('[data-format]').forEach(node => node.setAttribute('aria-pressed', String(node.dataset.format === state.format)));
    root.querySelector('.stage-empty').hidden = Boolean(source);
    const bar = root.querySelector('.video-bar');
    bar.hidden = source?.kind !== 'video';
    if (source?.kind === 'video') {
      const scrub = bar.querySelector('[data-scrub]');
      scrub.min = String(state.video.start);
      scrub.max = String(state.video.end);
      scrub.step = '0.05';
      syncVideoBar();
    }
  }

  function renderSources() {
    if (!root) return;
    root.querySelectorAll('[data-src-tab]').forEach(node => node.setAttribute('aria-pressed', String(node.dataset.srcTab === sourceTab)));
    root.querySelector('[data-sources]').innerHTML = sourcesMarkup();
  }

  function mountDom() {
    if (!root?.isConnected) return;
    resizeCanvas();
    renderHeader();
    renderInspector();
    renderSources();
    if (!frame) frame = requestAnimationFrame(loop);
  }

  function markup() {
    return '<div id="studio" class="studio">' +
      '<header class="studio-bar"><div class="studio-title"><h1>Estudio</h1><p data-origin></p></div>' +
      '<div class="segmented formats" role="group" aria-label="Formato">' + Object.entries(FORMATS).map(([key, format]) =>
        '<button data-format="' + key + '" aria-pressed="false"><span class="fmt-icon f' + key.replace(':', '-') + '"></span>' + format.label + '</button>').join('') + '</div>' +
      '<div class="studio-actions"><button class="button icon ghost" data-undo aria-label="Deshacer" title="Deshacer (Ctrl+Z)">' + icon('undo') + '</button>' +
      '<button class="button icon ghost" data-redo aria-label="Rehacer" title="Rehacer (Ctrl+Shift+Z)">' + icon('redo') + '</button>' +
      '<button class="button" data-download>' + icon('download') + '<span>Descargar</span></button>' +
      '<button class="button primary" data-export></button></div></header>' +
      '<div class="studio-grid">' +
      '<aside class="studio-sources" aria-label="Material"><div class="tabs mini" role="group" aria-label="Origen">' +
      '<button class="tab" data-src-tab="library">Biblioteca</button><button class="tab" data-src-tab="pieces">Piezas</button></div>' +
      '<label class="button block upload-btn">' + icon('upload') + 'Subir foto<input type="file" accept="image/jpeg,image/png,image/webp" data-src-file hidden></label>' +
      '<div class="source-grid" data-sources></div></aside>' +
      '<section class="studio-stage" aria-label="Lienzo"><div class="stage-frame"><canvas class="studio-canvas" width="1080" height="1350" role="img" aria-label="Lienzo de edición"></canvas>' +
      '<div class="stage-empty"><span class="empty-icon">' + icon('wand') + '</span><strong>Elegí material para editar</strong><span>Una foto de la biblioteca, una pieza de foto o un archivo nuevo. Los videos se suben ya editados.</span></div></div>' +
      '<div class="video-bar" hidden><button class="button icon sm" data-play aria-label="Reproducir">' + icon('play') + '</button>' +
      '<input type="range" data-scrub aria-label="Posición del video"><span class="vtime" data-time></span></div>' +
      '<p class="stage-hint">Arrastrá para mover · rueda para zoom o tamaño · <kbd>Supr</kbd> borra la capa elegida</p></section>' +
      '<aside class="studio-inspector" aria-label="Herramientas"><div class="ins-tabs" role="group" aria-label="Herramientas"></div><div class="ins-body"></div></aside>' +
      '</div><div class="export-overlay" hidden role="status"><div class="export-card"><span class="spinner"></span><p data-export-label></p><div class="progress-track"><span></span></div></div></div></div>';
  }

  /* ---------- Eventos ---------- */
  function bind() {
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });

    root.addEventListener('click', async event => {
      const button = event.target.closest('button');
      if (!button || exporting) return;
      const d = button.dataset;
      if (d.format) { state.format = d.format; resizeCanvas(); commit(); renderHeader(); return; }
      if (d.tab) { tab = d.tab; renderInspector(); return; }
      if (d.srcTab) { sourceTab = d.srcTab; if (sourceTab === 'library' && getLibrary() === null) loadLibrary().then(renderSources); renderSources(); return; }
      if (d.srcLibrary) { const asset = getLibrary().find(item => item.id === d.srcLibrary); await loadSource({ url: '/library/' + asset.id, kind: 'image', name: asset.title }).catch(error => notify(error.message, 'error')); return; }
      if (d.srcPiece) { const piece = getPieces().find(item => item.id === d.srcPiece); await openPiece(piece).catch(error => notify(error.message, 'error')); return; }
      if (button.hasAttribute('data-undo')) { undo(); return; }
      if (button.hasAttribute('data-redo')) { redo(); return; }
      if (d.preset) {
        state.preset = d.preset;
        state.adjust = { ...ADJUST_DEFAULT, ...PRESETS[d.preset].adjust };
        commit(); renderInspector(); return;
      }
      if (button.hasAttribute('data-reset-adjust')) { state.adjust = { ...ADJUST_DEFAULT }; state.preset = 'original'; state.overlay.kind = 'none'; commit(); renderInspector(); return; }
      if (button.hasAttribute('data-flip')) { state.view.flip = !state.view.flip; commit(); return; }
      if (button.hasAttribute('data-reset-view')) { state.view = { zoom: 1, x: 0, y: 0, flip: state.view.flip }; commit(); renderInspector(); return; }
      if (d.addText) {
        const presets = {
          title: { text: 'Título', size: 110, weight: 700 },
          subtitle: { text: 'Subtítulo de la pieza', size: 54, weight: 600, y: 0.6 },
          body: { text: 'Texto complementario para contar algo más.', size: 40, weight: 500, y: 0.66, width: 0.74 },
          tag: { text: 'NUEVO', size: 34, weight: 700, y: 0.2, bg: '#f2c94c', color: '#17141d', shadow: false, upper: true, tracking: 2 }
        };
        addText(presets[d.addText]); commit(); renderInspector(); return;
      }
      if (d.addRect) {
        const presets = { band: {}, pill: { w: 0.5, h: 0.07, y: 0.5, radius: 100, color: '#f2c94c', opacity: 100 }, box: { w: 0.84, h: 0.5, y: 0.5, radius: 8, color: '#17141d', opacity: 55 } };
        addRect(presets[d.addRect]); commit(); renderInspector(); return;
      }
      if (d.template) { applyTemplate(d.template); commit(); renderInspector(); return; }
      if (d.selectLayer) { selected = d.selectLayer; tab = layerById(selected).type === 'text' ? 'text' : 'elements'; renderInspector(); return; }
      if (d.color !== undefined && d.value !== undefined) { setColor(d.color, d.value); return; }
      if (d.align) { layerById(selected).align = d.align; commit(); renderInspector(); return; }
      if (d.toggleLayer) { const layer = layerById(selected); layer[d.toggleLayer] = !layer[d.toggleLayer]; commit(); renderInspector(); return; }
      if (d.layerMove) { moveLayer(d.layerMove); return; }
      if (button.hasAttribute('data-duplicate')) {
        const copy = { ...layerById(selected), id: nextId() };
        copy.x += 0.03; copy.y += 0.03;
        if (copy.type === 'image') images.set(copy.id, images.get(selected));
        state.layers.push(copy); selected = copy.id; commit(); renderInspector(); return;
      }
      if (button.hasAttribute('data-delete-layer')) { deleteSelected(); return; }
      if (d.mark && source?.kind === 'video') {
        const t = source.el.currentTime;
        if (d.mark === 'start') state.video.start = Math.min(t, state.video.end - 0.5);
        else state.video.end = Math.max(t, state.video.start + 0.5);
        commit(); renderInspector(); renderHeader(); return;
      }
      if (button.hasAttribute('data-play') && source?.kind === 'video') {
        const el = source.el;
        if (el.paused) {
          ensureAudio()?.context.resume();
          if (el.currentTime < state.video.start || el.currentTime >= state.video.end - 0.05) el.currentTime = state.video.start;
          el.play();
        } else el.pause();
        setTimeout(syncVideoBar, 50);
        return;
      }
      if (button.hasAttribute('data-download')) {
        const file = await render('download');
        if (!file) return;
        const link = document.createElement('a');
        link.href = URL.createObjectURL(file);
        link.download = file.name;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 4000);
        return;
      }
      if (button.hasAttribute('data-export')) {
        if (source?.kind === 'video') source.el.pause();
        const file = await render('piece');
        if (file) handoff(file, source.piece, source.name);
      }
    });

    root.addEventListener('input', event => {
      const input = event.target;
      const value = Number(input.value);
      const output = input.closest('.slider')?.querySelector('output');
      if (output) output.textContent = input.step && Number(input.step) < 1 ? value.toFixed(2) : String(value);
      if (input.dataset.adjust) { state.adjust[input.dataset.adjust] = value; state.preset = ''; return; }
      if (input.dataset.view) { state.view.zoom = value; return; }
      if (input.dataset.overlay) { state.overlay.strength = value; return; }
      if (input.dataset.colorInput) { setColor(input.dataset.colorInput, input.value, false); return; }
      if (input.dataset.layer) {
        const layer = layerById(selected);
        if (!layer) return;
        layer[input.dataset.layer] = input.type === 'range' ? value : input.dataset.layer === 'weight' ? Number(input.value) : input.value;
        return;
      }
      if (input.dataset.video && source?.kind === 'video') {
        const key = input.dataset.video;
        if (key === 'start') state.video.start = Math.min(value, state.video.end - 0.5);
        else state.video.end = Math.max(value, state.video.start + 0.5);
        source.el.currentTime = key === 'start' ? state.video.start : state.video.end;
        const head = input.closest('.slider').querySelector('.slider-head span');
        head.textContent = (key === 'start' ? 'Inicio · ' : 'Fin · ') + seconds(state.video[key]);
        return;
      }
      if (input.hasAttribute('data-scrub') && source?.kind === 'video') { source.el.currentTime = value; syncVideoBar(); }
    });

    root.addEventListener('change', async event => {
      const input = event.target;
      if (input.name === 'overlay') { state.overlay.kind = input.value; commit(); renderInspector(); return; }
      if (input.hasAttribute('data-mute')) { state.video.muted = input.checked; commit(); return; }
      if (input.hasAttribute('data-src-file')) {
        const file = input.files[0];
        input.value = '';
        if (!file) return;
        const kind = file.type.startsWith('image/') ? 'image' : '';
        if (!kind) { notify('El Estudio edita fotos. Los videos se suben ya editados desde Contenido.', 'error'); return; }
        await loadSource({ url: URL.createObjectURL(file), kind, name: file.name.replace(/\.[^.]+$/, ''), revoke: true }).catch(error => notify(error.message, 'error'));
        return;
      }
      if (input.hasAttribute('data-add-image')) { const file = input.files[0]; input.value = ''; if (file) addImageLayer(file); return; }
      if (input.dataset.video) { renderInspector(); renderHeader(); }
      if (input.dataset.layer === 'text') renderLayersOnly();
      commit();
    });
  }

  function renderLayersOnly() {
    if (tab === 'elements') renderInspector();
  }

  function setColor(target, value, rerender = true) {
    if (target === 'overlay') state.overlay.color = value || '#17141d';
    else {
      const layer = layerById(selected);
      if (!layer) return;
      if (target === 'text') layer.color = value;
      if (target === 'bg') layer.bg = value;
      if (target === 'rect') layer.color = value;
    }
    if (rerender) { commit(); renderInspector(); }
  }

  function moveLayer(direction) {
    const index = state.layers.findIndex(layer => layer.id === selected);
    const target = direction === 'up' ? index + 1 : index - 1;
    if (index < 0 || target < 0 || target >= state.layers.length) return;
    [state.layers[index], state.layers[target]] = [state.layers[target], state.layers[index]];
    commit(); renderInspector();
  }

  function deleteSelected() {
    if (!selected) return;
    state.layers = state.layers.filter(layer => layer.id !== selected);
    images.delete(selected);
    selected = null;
    commit(); renderInspector();
  }

  function onKey(event) {
    if (!root?.isConnected || exporting || document.querySelector('dialog[open]')) return;
    const typing = event.target.closest('input, textarea, select');
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z' && !typing) { event.preventDefault(); event.shiftKey ? redo() : undo(); return; }
    if (typing) return;
    const layer = selected && layerById(selected);
    if ((event.key === 'Delete' || event.key === 'Backspace') && layer) { event.preventDefault(); deleteSelected(); return; }
    if (layer && event.key.startsWith('Arrow')) {
      event.preventDefault();
      const step = event.shiftKey ? 0.02 : 0.004;
      if (event.key === 'ArrowLeft') layer.x -= step;
      if (event.key === 'ArrowRight') layer.x += step;
      if (event.key === 'ArrowUp') layer.y -= step;
      if (event.key === 'ArrowDown') layer.y += step;
      clearTimeout(onKey.timer);
      onKey.timer = setTimeout(commit, 300);
    }
    if (event.key === ' ' && source?.kind === 'video') { event.preventDefault(); root.querySelector('[data-play]').click(); }
  }
  document.addEventListener('keydown', onKey);

  return {
    mount(node) {
      node.innerHTML = markup();
      root = node.querySelector('#studio');
      canvas = root.querySelector('canvas');
      ctx = canvas.getContext('2d');
      bind();
      if (getLibrary() === null) loadLibrary().then(renderSources);
      document.fonts?.load('700 80px Manrope').catch(() => {});
      frame = 0;
      mountDom();
    },
    isMounted: () => Boolean(root?.isConnected),
    refreshSources: () => renderSources(),
    open: piece => openPiece(piece),
    openAsset: asset => loadSource({ url: '/library/' + asset.id, kind: 'image', name: asset.title }),
    dirty: () => Boolean(source) && past.length > 0
  };
}
