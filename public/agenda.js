const zone = 'America/Argentina/Buenos_Aires';
const localDay = new Intl.DateTimeFormat('sv-SE', { timeZone: zone, dateStyle: 'short' });
const longDay = new Intl.DateTimeFormat('es-AR', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' });
const dayMonth = new Intl.DateTimeFormat('es-AR', { timeZone: 'UTC', day: 'numeric', month: 'short' });
const dayMonthYear = new Intl.DateTimeFormat('es-AR', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' });
const monthShort = new Intl.DateTimeFormat('es-AR', { timeZone: 'UTC', month: 'short' });
const clock = new Intl.DateTimeFormat('es-AR', { timeZone: zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const dayId = date => date.toISOString().slice(0, 10);
const asDate = value => new Date(value + 'T00:00:00Z');
const addDays = (value, amount) => new Date(asDate(value).getTime() + amount * 86400000);
const today = () => localDay.format(new Date());

/**
 * Agenda de 30 días. Conserva el estado (inicio y día elegido) entre renders.
 * helpers: { icon, safe, thumb, tag, dueChip, canCancel }
 * canCancel = vista del CM (cancela programaciones); sin él, vista de solo lectura (Cliente).
 */
const formatName = { foto: 'Foto', reel: 'Reel', historia: 'Historia' };
export function createAgenda({ icon, safe, thumb, tag, dueChip, canCancel }) {
  let start = today();
  let selected = start;

  function markup(pieces, loaded) {
    const through = dayId(addDays(start, 29));
    const firstDate = asDate(start);
    const lastDate = asDate(through);
    const range = firstDate.getUTCFullYear() === lastDate.getUTCFullYear() ? dayMonth : dayMonthYear;
    const days = new Map(Array.from({ length: 30 }, (_, index) => [dayId(addDays(start, index)), []]));
    const dues = new Map([...days.keys()].map(day => [day, []]));
    for (const item of pieces) {
      if (item.status === 'scheduled' && item.scheduled) days.get(localDay.format(new Date(item.scheduled)))?.push(item);
      else if (item.due) dues.get(item.due)?.push(item);
    }
    for (const entries of days.values()) entries.sort((a, b) => a.scheduled.localeCompare(b.scheduled));
    const before = (firstDate.getUTCDay() + 6) % 7;
    const after = (7 - (before + days.size) % 7) % 7;
    const blank = '<span class="day-blank" aria-hidden="true"></span>';
    const now = today();
    const inRange = [...days.values()].reduce((total, list) => total + list.length, 0) + [...dues.values()].reduce((total, list) => total + list.length, 0);
    const selectedItems = days.get(selected) || [];
    const selectedDues = dues.get(selected) || [];
    const ready = pieces.filter(item => item.status === 'approved');
    const upcoming = pieces.filter(item => item.status !== 'scheduled' && item.due).sort((a, b) => a.due.localeCompare(b.due));
    const undated = pieces.filter(item => item.status !== 'scheduled' && !item.due).length;

    const grid = [...days].map(([day, entries], index) => {
      const date = asDate(day);
      const pending = dues.get(day);
      const count = entries.length + pending.length;
      const label = longDay.format(date) + ', ' + (count === 0 ? 'sin piezas' : count === 1 ? '1 pieza' : count + ' piezas');
      const events = [...entries.map(item => '<span class="event"><b>' + clock.format(new Date(item.scheduled)) + '</b> ' + safe(item.title) + '</span>'),
        ...pending.map(item => '<span class="event due-event st-' + item.status + '"><i></i>' + safe(item.title) + '</span>')];
      const weekend = [0, 6].includes(date.getUTCDay());
      const showMonth = index === 0 || date.getUTCDate() === 1;
      return '<button class="day' + (count ? ' has-items' : '') + (weekend ? ' weekend' : '') + '" data-day="' + day + '" aria-pressed="' + (selected === day) +
        '" aria-label="' + label + '"' + (now === day ? ' aria-current="date"' : '') + '>' +
        '<span class="day-top"><span class="day-num">' + date.getUTCDate() + '</span>' + (showMonth ? '<span class="day-month">' + monthShort.format(date).replace('.', '') + '</span>' : '') + '</span>' +
        events.slice(0, 2).join('') +
        (count > 2 ? '<span class="event-more">+' + (count - 2) + ' más</span>' : '') +
        (count ? '<span class="day-dots" aria-hidden="true">' + '<span></span>'.repeat(Math.min(count, 3)) + '</span>' : '') +
        '</button>';
    }).join('');

    const slots = !loaded
      ? '<p class="side-empty">Cargando agenda…</p>'
      : selectedItems.length || selectedDues.length
        ? selectedItems.map(item => '<div class="slot"><span class="slot-time">' + clock.format(new Date(item.scheduled)) + '</span>' + thumb(item) +
          '<span><strong>' + safe(item.title) + '</strong><span class="help">' + formatName[item.format] + ' · v' + item.version + ' · Programada</span></span>' +
          '<span class="slot-actions"><button class="button sm" data-piece="' + item.id + '">Abrir</button>' +
          (canCancel ? '<button class="button sm danger" data-unschedule="' + item.id + '">Cancelar programación</button>' : '') + '</span></div>').join('') +
          selectedDues.map(item => '<div class="slot"><span class="slot-time due-label">Entrega</span>' + thumb(item) +
          '<span><strong>' + safe(item.title) + '</strong><span class="help">' + formatName[item.format] + ' · v' + item.version + '</span>' + tag(item) + '</span>' +
          '<span class="slot-actions"><button class="button sm" data-piece="' + item.id + '">Abrir</button></span></div>').join('')
        : '<p class="side-empty">No hay piezas para este día.</p>';

    const upcomingList = upcoming.length
      ? upcoming.slice(0, 12).map(item => '<button class="ready" data-piece="' + item.id + '">' + thumb(item) + '<span><strong>' + safe(item.title) +
        '</strong>' + dueChip(item) + '</span>' + tag(item) + '</button>').join('')
      : '<p class="side-empty">No hay contenido en camino con fecha.</p>';

    const readyList = ready.length
      ? ready.map(item => '<button class="ready" data-piece="' + item.id + '">' + thumb(item) + '<span><strong>' + safe(item.title) +
        '</strong><small>Aprobada · v' + item.version + '</small></span>' + icon('chevron') + '</button>').join('')
      : '<p class="side-empty">No hay piezas aprobadas esperando fecha.</p>';

    return '<div class="agenda-layout"><div class="agenda-card">' +
      '<div class="agenda-bar"><div><h2>' + range.format(firstDate) + ' – ' + dayMonthYear.format(lastDate) + '</h2>' +
      '<p>' + icon('clock') + 'Hora de Buenos Aires (GMT−3) · ' + (inRange === 1 ? '1 pieza' : inRange + ' piezas') + ' en este período</p>' +
      '<p class="agenda-legend"><span><i class="lg-pub"></i>Programada</span><span><i class="lg-due"></i>Fecha de entrega</span></p></div>' +
      '<div class="agenda-controls"><button class="button icon sm prev" data-agenda="previous" aria-label="30 días anteriores">' + icon('chevron') + '</button>' +
      '<button class="button sm" data-agenda="today"' + (start === now ? ' aria-disabled="true"' : '') + '>Hoy</button>' +
      '<button class="button icon sm" data-agenda="next" aria-label="30 días siguientes">' + icon('chevron') + '</button></div></div>' +
      '<div class="weekdays" aria-hidden="true">' + ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map(day => '<span>' + day + '</span>').join('') + '</div>' +
      '<div class="days">' + blank.repeat(before) + grid + blank.repeat(after) + '</div></div>' +
      '<aside class="agenda-side">' +
      '<section class="side-card" aria-live="polite"><header><h2>' + longDay.format(asDate(selected)) + '</h2><p>' +
      (selected === now ? 'Hoy · ' : '') + (selectedItems.length === 1 ? '1 publicación' : selectedItems.length + ' publicaciones') + (selectedDues.length ? ' · ' + (selectedDues.length === 1 ? '1 entrega' : selectedDues.length + ' entregas') : '') + '</p></header>' + slots + '</section>' +
      (canCancel
        ? '<section class="side-card"><header><h2>Listas para programar</h2><p>Aprobadas por el Cliente, sin publicación programada.</p></header>' + readyList + '</section>'
        : '<section class="side-card"><header><h2>Contenido en camino</h2><p>Ordenado por fecha prevista' + (undated ? ' · ' + undated + ' sin fecha' : '') + '.</p></header>' + upcomingList + '</section>') +
      '</aside></div>';
  }

  function mount(node, pieces, loaded) {
    node.innerHTML = markup(pieces, loaded);
    node.onclick = event => {
      const button = event.target.closest('button');
      if (!button) return;
      if (button.dataset.day) {
        selected = button.dataset.day;
        mount(node, pieces, loaded);
        node.querySelector('[data-day="' + selected + '"]').focus();
      }
      const action = button.dataset.agenda;
      if (action) {
        start = action === 'today' ? today() : dayId(addDays(start, action === 'previous' ? -30 : 30));
        selected = start;
        mount(node, pieces, loaded);
        node.querySelector('[data-agenda="' + action + '"]').focus();
      }
    };
  }

  return { mount };
}
