/* Интерфейс АРМ диспетчера */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  var ICONS = {
    plus: '<path d="M12 5v14M5 12h14"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/>',
    play: '<path d="M8 5l11 7-11 7z"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    x: '<path d="M18 6L6 18M6 6l12 12"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    truck: '<path d="M3 7h11v9H3z"/><path d="M14 10h3.5L21 13v3h-7z"/><circle cx="7" cy="17" r="1.8"/><circle cx="17" cy="17" r="1.8"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 20c0-3.3 2.5-5.5 5.5-5.5s5.5 2.2 5.5 5.5"/><path d="M16 5.5a3 3 0 0 1 0 5.8M17.5 14.8c1.9.5 3.2 2.2 3.2 4.2"/>',
    file: '<path d="M8 3h8l4 4v14H4V3z"/><path d="M8 12h8M8 16h6"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 21h16"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-2.6-6.4"/><path d="M21 3v6h-6"/>',
    alert: '<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9L2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    box: '<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8M12 13v8"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M7 3v6h9V3M7 21v-7h10v7"/>'
  };

  function icon(name, cls) {
    return '<svg class="' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[name] || '') + '</svg>';
  }

  var REQ_STATUS = {
    new: { label: 'Новый', cls: 'st-new' },
    planned: { label: 'Запланирован', cls: 'st-planned' },
    in_progress: { label: 'В работе', cls: 'st-in_progress' },
    done: { label: 'Выполнен', cls: 'st-done' },
    cancelled: { label: 'Отменён', cls: 'st-cancelled' }
  };
  var TRIP_STATUS = {
    planned: { label: 'Запланирован', cls: 'st-planned' },
    in_progress: { label: 'В пути', cls: 'st-in_progress' },
    done: { label: 'Завершён', cls: 'st-done' },
    cancelled: { label: 'Отменён', cls: 'st-cancelled' }
  };
  var DRIVER_STATUS = {
    available: { label: 'Свободен', cls: 'st-available' },
    on_trip: { label: 'В рейсе', cls: 'st-on_trip' },
    vacation: { label: 'Отпуск', cls: 'st-vacation' },
    sick: { label: 'Больничный', cls: 'st-sick' }
  };
  var VEHICLE_STATUS = {
    available: { label: 'Свободен', cls: 'st-available' },
    on_trip: { label: 'В рейсе', cls: 'st-on_trip' },
    repair: { label: 'В ремонте', cls: 'st-repair' }
  };

  var TITLES = {
    dashboard: 'Панель управления',
    requests: 'Заявки на перевозку',
    trips: 'Рейсы',
    drivers: 'Водители',
    vehicles: 'Транспорт',
    reports: 'Отчёты и аналитика'
  };

  var state = {
    view: 'dashboard',
    report: { from: DB.dateStr(-30), to: DB.todayStr() }
  };

  function badge(map, value) {
    var s = map[value] || { label: value, cls: '' };
    return '<span class="status ' + s.cls + '">' + esc(s.label) + '</span>';
  }

  function fmtDate(value) {
    if (!value) return '—';
    var d = String(value).slice(0, 10).split('-');
    return d.length === 3 ? d[2] + '.' + d[1] + '.' + d[0] : value;
  }

  function fmtDateTime(value) {
    if (!value) return '—';
    var s = String(value).replace('T', ' ');
    var d = s.slice(0, 10).split('-');
    return d.length === 3 ? d[2] + '.' + d[1] + '.' + d[0] + ', ' + s.slice(11, 16) : s;
  }

  function fmtTime(value) {
    return value ? String(value).replace('T', ' ').slice(11, 16) : '—';
  }

  function fmtMoney(value) {
    return Number(value || 0).toLocaleString('ru-RU') + ' ₽';
  }

  function fmtKg(value) {
    return Number(value || 0).toLocaleString('ru-RU') + ' кг';
  }

  function initials(name) {
    var p = String(name || '').trim().split(/\s+/);
    return ((p[0] || '')[0] || '') + ((p[1] || '')[0] || '');
  }

  function toInputDateTime(value) {
    return String(value || '').replace(' ', 'T').slice(0, 16);
  }

  function nowStr() {
    var d = new Date();
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  function todayLabel() {
    return new Date().toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }

  function toast(message, type) {
    var root = $('#toast-root');
    var el = document.createElement('div');
    el.className = 'toast ' + (type === 'error' ? 'err' : 'ok');
    el.innerHTML = icon(type === 'error' ? 'alert' : 'check') + '<div>' + esc(message) + '</div>';
    root.appendChild(el);
    setTimeout(function () { el.remove(); }, 4200);
  }

  /* ---------------- Modal ---------------- */

  function closeModal() {
    $('#modal-root').innerHTML = '';
    document.body.style.overflow = '';
  }

  function openModal(opts) {
    var root = $('#modal-root');
    root.innerHTML =
      '<div class="modal-overlay" data-overlay>' +
        '<div class="modal ' + (opts.wide ? 'wide' : '') + '" role="dialog" aria-modal="true">' +
          '<div class="modal-head">' +
            '<div><h3>' + esc(opts.title) + '</h3>' + (opts.subtitle ? '<p>' + esc(opts.subtitle) + '</p>' : '') + '</div>' +
            '<button type="button" class="modal-close" data-close aria-label="Закрыть">' + icon('x') + '</button>' +
          '</div>' +
          '<form id="modal-form" novalidate>' +
            '<div class="modal-body">' + (opts.note ? '<div class="form-note">' + opts.note + '</div>' : '') + opts.body + '<div class="form-error" id="form-error"></div></div>' +
            '<div class="modal-foot">' +
              '<button type="button" class="btn ghost" data-close>Отмена</button>' +
              '<button type="submit" class="btn primary">' + icon('save') + esc(opts.submitText || 'Сохранить') + '</button>' +
            '</div>' +
          '</form>' +
        '</div>' +
      '</div>';

    document.body.style.overflow = 'hidden';
    $$('[data-close]', root).forEach(function (b) { b.addEventListener('click', closeModal); });
    root.querySelector('[data-overlay]').addEventListener('mousedown', function (e) {
      if (e.target === e.currentTarget) closeModal();
    });

    var form = $('#modal-form');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = {};
      new FormData(form).forEach(function (v, k) { data[k] = typeof v === 'string' ? v.trim() : v; });
      try {
        opts.onSubmit(data);
      } catch (err) {
        showFormError(err.message || String(err));
      }
    });

    var first = form.querySelector('input:not([type=hidden]), select, textarea');
    if (first) setTimeout(function () { first.focus(); }, 30);
  }

  function showFormError(msg) {
    var el = $('#form-error');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
  }

  function field(label, name, html, opts) {
    opts = opts || {};
    return '<div class="field ' + (opts.full ? 'full' : '') + '">' +
      '<label for="f-' + name + '">' + esc(label) + (opts.required ? ' <span class="req">*</span>' : '') + '</label>' +
      html +
      (opts.hint ? '<div class="hint">' + esc(opts.hint) + '</div>' : '') +
      '</div>';
  }

  function input(name, value, attrs) {
    return '<input class="input" id="f-' + name + '" name="' + name + '" value="' + esc(value == null ? '' : value) + '" ' + (attrs || '') + '>';
  }

  function select(name, options, selected) {
    return '<select class="select" id="f-' + name + '" name="' + name + '">' + options.map(function (o) {
      return '<option value="' + esc(o.value) + '"' + (String(o.value) === String(selected) ? ' selected' : '') + '>' + esc(o.label) + '</option>';
    }).join('') + '</select>';
  }

  /* ---------------- Navigation ---------------- */

  function navigate(view) {
    state.view = view;
    $$('.nav-item').forEach(function (el) { el.classList.toggle('active', el.dataset.nav === view); });
    $('#crumb').textContent = TITLES[view] || '';
    var renderers = {
      dashboard: renderDashboard,
      requests: renderRequests,
      trips: renderTrips,
      drivers: renderDrivers,
      vehicles: renderVehicles,
      reports: renderReports
    };
    $('#view').innerHTML = (renderers[view] || renderDashboard)();
    afterRender(view);
    window.scrollTo(0, 0);
    refreshNavCounts();
  }

  function refreshNavCounts() {
    var active = DB.one("SELECT COUNT(*) AS c FROM requests WHERE status IN ('new','planned','in_progress')");
    var today = DB.one("SELECT COUNT(*) AS c FROM trips WHERE date(planned_start)=date('now','localtime') AND status IN ('planned','in_progress')");
    var a = $('#nav-requests'); if (a) a.textContent = active.c;
    var t = $('#nav-trips'); if (t) t.textContent = today.c;
  }

  function emptyState(text, sub) {
    return '<div class="empty">' + icon('file') + '<b>' + esc(text) + '</b>' + (sub ? '<div>' + esc(sub) + '</div>' : '') + '</div>';
  }

  function pageHead(title, subtitle, actions) {
    return '<div class="page-head"><div><h1>' + esc(title) + '</h1><p>' + esc(subtitle) + '</p></div><div class="page-actions">' + (actions || '') + '</div></div>';
  }

  /* ---------------- Dashboard ---------------- */

  function renderDashboard() {
    var inWork = DB.one("SELECT COUNT(*) AS c FROM requests WHERE status IN ('new','planned','in_progress')").c;
    var allReq = DB.one('SELECT COUNT(*) AS c FROM requests').c;
    var todayTrips = DB.one("SELECT COUNT(*) AS c FROM trips WHERE date(planned_start)=date('now','localtime') AND status IN ('planned','in_progress')").c;
    var onLine = DB.one("SELECT COUNT(*) AS c FROM trips WHERE status='in_progress'").c;
    var freeVehicles = DB.one("SELECT COUNT(*) AS c FROM vehicles WHERE status='available'").c;
    var allVehicles = DB.one('SELECT COUNT(*) AS c FROM vehicles').c;
    var driversOnLine = DB.one("SELECT COUNT(*) AS c FROM drivers WHERE status='on_trip'").c;
    var allDrivers = DB.one('SELECT COUNT(*) AS c FROM drivers').c;

    var upcoming = DB.q(
      "SELECT t.*, r.number AS req_number, r.pickup_address, r.delivery_address, c.name AS client_name, " +
      "d.full_name AS driver_name, v.plate_no FROM trips t " +
      "JOIN requests r ON r.id=t.request_id JOIN clients c ON c.id=r.client_id " +
      "JOIN drivers d ON d.id=t.driver_id JOIN vehicles v ON v.id=t.vehicle_id " +
      "WHERE t.status IN ('planned','in_progress') ORDER BY t.planned_start LIMIT 6"
    );

    var statusCounts = DB.q("SELECT status, COUNT(*) AS c FROM requests GROUP BY status");
    var statusMap = {};
    statusCounts.forEach(function (r) { statusMap[r.status] = r.c; });
    var maxStatus = Math.max.apply(null, [1].concat(statusCounts.map(function (r) { return r.c; })));

    var load = DB.q(
      "SELECT d.id, d.full_name, COUNT(t.id) AS trips, COALESCE(SUM(t.distance_km),0) AS km " +
      "FROM drivers d LEFT JOIN trips t ON t.driver_id=d.id AND t.status!='cancelled' " +
      "GROUP BY d.id ORDER BY trips DESC, d.full_name LIMIT 5"
    );
    var maxLoad = Math.max.apply(null, [1].concat(load.map(function (r) { return r.trips; })));

    var freeList = DB.q("SELECT * FROM vehicles WHERE status='available' ORDER BY brand, model LIMIT 5");
    var unplanned = DB.q(
      "SELECT r.*, c.name AS client_name FROM requests r JOIN clients c ON c.id=r.client_id " +
      "WHERE r.status IN ('new','planned') AND NOT EXISTS (SELECT 1 FROM trips t WHERE t.request_id=r.id AND t.status!='cancelled') " +
      "ORDER BY r.desired_date LIMIT 5"
    );

    var kpi = function (label, value, hint, iconName, bg) {
      return '<div class="kpi"><div class="kpi-top"><div class="kpi-label">' + label + '</div>' +
        '<div class="kpi-icon ' + bg + '">' + icon(iconName) + '</div></div>' +
        '<div class="kpi-value">' + value + '</div><div class="kpi-hint">' + hint + '</div></div>';
    };

    var rows = upcoming.map(function (t) {
      return '<tr>' +
        '<td><div class="cell-main mono">' + esc(t.number) + '</div><div class="cell-sub">' + esc(t.req_number) + '</div></td>' +
        '<td><div class="cell-main">' + esc(t.client_name) + '</div><div class="cell-sub">' + esc(t.pickup_address) + ' → ' + esc(t.delivery_address) + '</div></td>' +
        '<td>' + esc(t.driver_name) + '<div class="cell-sub">' + esc(t.plate_no) + '</div></td>' +
        '<td class="mono">' + fmtDate(t.planned_start) + '<div class="cell-sub">' + fmtTime(t.planned_start) + '–' + fmtTime(t.planned_end) + '</div></td>' +
        '<td>' + badge(TRIP_STATUS, t.status) + '</td>' +
      '</tr>';
    }).join('');

    var bars = Object.keys(REQ_STATUS).map(function (key) {
      var c = statusMap[key] || 0;
      var pct = Math.round(c / maxStatus * 100);
      var color = { new: '#2563eb', planned: '#f59e0b', in_progress: '#8b5cf6', done: '#10b981', cancelled: '#ef4444' }[key];
      return '<div class="bar-row"><div class="bar-label">' + REQ_STATUS[key].label + '</div>' +
        '<div class="bar-track"><div class="bar-fill" style="width:' + pct + '%;background:' + color + '"></div></div>' +
        '<div class="bar-val">' + c + '</div></div>';
    }).join('');

    var loadHtml = load.map(function (d) {
      var pct = Math.max(6, Math.round(d.trips / maxLoad * 100));
      return '<div class="load-item"><div class="load-avatar">' + esc(initials(d.full_name)) + '</div>' +
        '<div class="load-body"><div class="load-name">' + esc(d.full_name) + '</div>' +
        '<div class="load-sub">' + d.trips + ' рейс(ов) · ' + Number(d.km).toLocaleString('ru-RU') + ' км</div>' +
        '<div class="load-bar"><i style="width:' + pct + '%"></i></div></div></div>';
    }).join('');

    var freeRows = freeList.map(function (v) {
      return '<tr><td><div class="cell-main mono">' + esc(v.plate_no) + '</div><div class="cell-sub">' + esc(v.brand + ' ' + (v.model || '')) + '</div></td>' +
        '<td class="mono">' + fmtKg(v.capacity_kg) + '</td><td>' + esc(v.body_type || '—') + '</td><td>' + badge(VEHICLE_STATUS, v.status) + '</td></tr>';
    }).join('');

    var unplannedRows = unplanned.map(function (r) {
      return '<tr><td><div class="cell-main mono">' + esc(r.number) + '</div><div class="cell-sub">' + fmtDate(r.desired_date) + '</div></td>' +
        '<td><div class="cell-main">' + esc(r.client_name) + '</div><div class="cell-sub">' + esc(r.pickup_address) + ' → ' + esc(r.delivery_address) + '</div></td>' +
        '<td>' + badge(REQ_STATUS, r.status) + '</td></tr>';
    }).join('');

    return pageHead('Панель диспетчера', 'Оперативная сводка на ' + todayLabel(),
        '<button class="btn" data-nav="reports">' + icon('chart') + 'Отчёты</button>' +
        '<button class="btn primary" data-action="new-request">' + icon('plus') + 'Новая заявка</button>') +
      '<div class="kpi-grid">' +
        kpi('Заявки в работе', inWork, 'Всего заявок: ' + allReq, 'file', 'bg-blue') +
        kpi('Рейсы на сегодня', todayTrips, '<b>' + onLine + '</b> экипажа в пути', 'truck', 'bg-amber') +
        kpi('Свободные ТС', freeVehicles, 'Из ' + allVehicles + ' единиц автопарка', 'box', 'bg-purple') +
        kpi('Водители на линии', driversOnLine, 'Из ' + allDrivers + ' водителей', 'users', 'bg-green') +
      '</div>' +
      '<div class="grid-main">' +
        '<section class="card">' +
          '<div class="card-head"><div><h2>Ближайшие рейсы</h2><div class="sub">Запланированные и выполняемые перевозки</div></div><a class="link" data-nav="trips">Все рейсы →</a></div>' +
          '<div class="table-wrap"><table><thead><tr><th>Рейс</th><th>Клиент / маршрут</th><th>Водитель</th><th>Дата</th><th>Статус</th></tr></thead>' +
          '<tbody>' + (rows || '<tr><td colspan="5">' + emptyState('Рейсов пока нет') + '</td></tr>') + '</tbody></table></div>' +
        '</section>' +
        '<div style="display:flex;flex-direction:column;gap:18px">' +
          '<section class="card"><div class="card-head"><div><h2>Заявки по статусам</h2><div class="sub">Текущее распределение</div></div></div><div class="bars">' + bars + '</div></section>' +
          '<section class="card"><div class="card-head"><div><h2>Загрузка водителей</h2><div class="sub">Количество рейсов</div></div><a class="link" data-nav="drivers">Справочник →</a></div><div class="load-list">' + (loadHtml || '') + '</div></section>' +
        '</div>' +
      '</div>' +
      '<div class="grid-2" style="margin-top:18px">' +
        '<section class="card"><div class="card-head"><div><h2>Свободный транспорт</h2><div class="sub">Готов к назначению</div></div><a class="link" data-nav="vehicles">Весь автопарк →</a></div>' +
          '<div class="table-wrap"><table><thead><tr><th>Госномер</th><th>Грузоподъёмность</th><th>Кузов</th><th>Статус</th></tr></thead><tbody>' + (freeRows || '<tr><td colspan="4">' + emptyState('Нет свободных машин') + '</td></tr>') + '</tbody></table></div></section>' +
        '<section class="card"><div class="card-head"><div><h2>Заявки без рейса</h2><div class="sub">Требуют назначения</div></div><a class="link" data-nav="requests">Все заявки →</a></div>' +
          '<div class="table-wrap"><table><thead><tr><th>Заявка</th><th>Клиент / маршрут</th><th>Статус</th></tr></thead><tbody>' + (unplannedRows || '<tr><td colspan="3">' + emptyState('Все заявки распределены') + '</td></tr>') + '</tbody></table></div></section>' +
      '</div>';
  }

  /* ---------------- Requests ---------------- */

  function requestFilters() {
    return {
      q: ($('#req-search') || {}).value || '',
      status: ($('#req-status') || {}).value || 'all'
    };
  }

  function requestRows() {
    var f = requestFilters();
    var where = " WHERE 1=1";
    var params = [];
    if (f.q) {
      where += " AND (r.number LIKE ? OR c.name LIKE ? OR r.pickup_address LIKE ? OR r.delivery_address LIKE ? OR r.cargo_name LIKE ?)";
      var like = '%' + f.q + '%';
      params.push(like, like, like, like, like);
    }
    if (f.status !== 'all') { where += ' AND r.status=?'; params.push(f.status); }
    return DB.q(
      "SELECT r.*, c.name AS client_name FROM requests r JOIN clients c ON c.id=r.client_id" + where +
      " ORDER BY CASE r.status WHEN 'in_progress' THEN 0 WHEN 'new' THEN 1 WHEN 'planned' THEN 2 WHEN 'done' THEN 3 ELSE 4 END, r.desired_date, r.id DESC",
      params
    );
  }

  function renderRequests() {
    var rows = requestRows();
    var total = DB.one('SELECT COUNT(*) AS c FROM requests').c;
    var body = rows.map(requestRowHtml).join('');
    return pageHead('Заявки на перевозку', 'Приём, обработка и контроль заявок клиентов',
        '<button class="btn primary" data-action="new-request">' + icon('plus') + 'Новая заявка</button>') +
      '<section class="card">' +
        '<div class="toolbar">' +
          '<div class="search">' + icon('search') + '<input class="input" id="req-search" placeholder="Поиск по номеру, клиенту, адресу, грузу…" value="' + esc(requestFilters().q) + '"></div>' +
          '<select class="select" id="req-status">' +
            '<option value="all">Все статусы</option>' +
            Object.keys(REQ_STATUS).map(function (k) { return '<option value="' + k + '"' + (requestFilters().status === k ? ' selected' : '') + '>' + REQ_STATUS[k].label + '</option>'; }).join('') +
          '</select>' +
          '<div class="toolbar-meta" id="req-meta">Показано <b>' + rows.length + '</b> из ' + total + '</div>' +
        '</div>' +
        '<div class="table-wrap"><table><thead><tr><th>№ / дата</th><th>Клиент</th><th>Маршрут</th><th>Груз</th><th>Желаемая дата</th><th>Статус</th><th class="t-right">Действия</th></tr></thead>' +
        '<tbody id="req-tbody">' + (body || '<tr><td colspan="7">' + emptyState('Заявки не найдены', 'Измените условия поиска или добавьте новую заявку') + '</td></tr>') + '</tbody></table></div>' +
      '</section>';
  }

  function requestRowHtml(r) {
    var canTrip = r.status === 'new' || r.status === 'planned';
    return '<tr>' +
      '<td><div class="cell-main mono">' + esc(r.number) + '</div><div class="cell-sub">' + fmtDate(r.created_at) + '</div></td>' +
      '<td><div class="cell-main">' + esc(r.client_name) + '</div><div class="cell-sub">' + esc(r.comment || '') + '</div></td>' +
      '<td><div class="route"><div class="route-line"><i class="dot"></i>' + esc(r.pickup_address) + '</div><div class="route-line"><i class="dot end"></i>' + esc(r.delivery_address) + '</div></div></td>' +
      '<td><div class="cell-main">' + esc(r.cargo_name) + '</div><div class="cell-sub">' + fmtKg(r.weight_kg) + '</div></td>' +
      '<td class="mono">' + fmtDate(r.desired_date) + '</td>' +
      '<td>' + badge(REQ_STATUS, r.status) + '</td>' +
      '<td><div class="actions-cell">' +
        (canTrip ? '<button class="icon-btn go" title="Создать рейс" data-action="new-trip" data-request="' + r.id + '">' + icon('truck') + '</button>' : '') +
        '<button class="icon-btn" title="Редактировать" data-action="edit-request" data-id="' + r.id + '">' + icon('edit') + '</button>' +
        '<button class="icon-btn danger" title="Удалить" data-action="delete-request" data-id="' + r.id + '">' + icon('trash') + '</button>' +
      '</div></td>' +
    '</tr>';
  }

  function updateRequestTable() {
    var rows = requestRows();
    var total = DB.one('SELECT COUNT(*) AS c FROM requests').c;
    $('#req-tbody').innerHTML = rows.map(requestRowHtml).join('') || '<tr><td colspan="7">' + emptyState('Заявки не найдены', 'Измените условия поиска') + '</td></tr>';
    $('#req-meta').innerHTML = 'Показано <b>' + rows.length + '</b> из ' + total;
  }

  function requestModal(id) {
    var r = id ? DB.one('SELECT * FROM requests WHERE id=?', [id]) : null;
    var clients = DB.q('SELECT * FROM clients ORDER BY name');
    var clientOpts = clients.map(function (c) { return { value: c.id, label: c.name }; });
    var statusOpts = Object.keys(REQ_STATUS).map(function (k) { return { value: k, label: REQ_STATUS[k].label }; });
    var body =
      '<div class="form-grid">' +
        field('Клиент', 'client_id', select('client_id', clientOpts, r ? r.client_id : ''), { required: true }) +
        field('Желаемая дата', 'desired_date', input('desired_date', r ? r.desired_date : DB.todayStr(), 'type="date"'), { required: true }) +
        field('Адрес погрузки', 'pickup_address', input('pickup_address', r ? r.pickup_address : '', 'placeholder="Город, улица, дом"'), { required: true, full: true }) +
        field('Адрес разгрузки', 'delivery_address', input('delivery_address', r ? r.delivery_address : '', 'placeholder="Город, улица, дом"'), { required: true, full: true }) +
        field('Наименование груза', 'cargo_name', input('cargo_name', r ? r.cargo_name : ''), { required: true }) +
        field('Вес груза, кг', 'weight_kg', input('weight_kg', r ? r.weight_kg : '', 'type="number" min="1" step="1"'), { required: true }) +
        field('Статус', 'status', select('status', statusOpts, r ? r.status : 'new')) +
        field('Комментарий', 'comment', '<textarea class="input" id="f-comment" name="comment" rows="2" placeholder="Особые условия перевозки">' + esc(r ? r.comment : '') + '</textarea>', { full: true }) +
      '</div>';

    openModal({
      title: r ? 'Редактирование заявки' : 'Новая заявка на перевозку',
      subtitle: r ? r.number : 'Номер будет присвоен автоматически',
      body: body,
      submitText: r ? 'Сохранить изменения' : 'Создать заявку',
      onSubmit: function (d) {
        if (!d.client_id) throw new Error('Выберите клиента.');
        if (!d.pickup_address) throw new Error('Укажите адрес погрузки.');
        if (!d.delivery_address) throw new Error('Укажите адрес разгрузки.');
        if (!d.cargo_name) throw new Error('Укажите наименование груза.');
        var weight = parseInt(d.weight_kg, 10);
        if (!weight || weight <= 0) throw new Error('Вес груза должен быть положительным числом.');
        if (!d.desired_date) throw new Error('Укажите желаемую дату перевозки.');

        if (r) {
          DB.run('UPDATE requests SET client_id=?, pickup_address=?, delivery_address=?, cargo_name=?, weight_kg=?, desired_date=?, status=?, comment=? WHERE id=?',
            [d.client_id, d.pickup_address, d.delivery_address, d.cargo_name, weight, d.desired_date, d.status, d.comment, r.id]);
          toast('Заявка ' + r.number + ' обновлена');
        } else {
          var year = new Date().getFullYear();
          var last = DB.one('SELECT number FROM requests ORDER BY id DESC LIMIT 1');
          var n = last ? parseInt(last.number.slice(-4), 10) + 1 : 1;
          var number = 'З-' + year + '-' + String(n).padStart(4, '0');
          DB.insert('requests', {
            number: number, created_at: nowStr(), client_id: d.client_id,
            pickup_address: d.pickup_address, delivery_address: d.delivery_address,
            cargo_name: d.cargo_name, weight_kg: weight, desired_date: d.desired_date,
            status: d.status || 'new', comment: d.comment
          });
          toast('Создана заявка ' + number);
        }
        closeModal();
        navigate(state.view);
      }
    });
  }

  /* ---------------- Trips ---------------- */

  function tripFilters() {
    return {
      q: ($('#trip-search') || {}).value || '',
      status: ($('#trip-status') || {}).value || 'all'
    };
  }

  function tripRows() {
    var f = tripFilters();
    var where = ' WHERE 1=1';
    var params = [];
    if (f.q) {
      where += ' AND (t.number LIKE ? OR r.number LIKE ? OR d.full_name LIKE ? OR v.plate_no LIKE ? OR c.name LIKE ?)';
      var like = '%' + f.q + '%';
      params.push(like, like, like, like, like);
    }
    if (f.status !== 'all') { where += ' AND t.status=?'; params.push(f.status); }
    return DB.q(
      "SELECT t.*, r.number AS req_number, c.name AS client_name, r.pickup_address, r.delivery_address, " +
      "d.full_name AS driver_name, v.plate_no, v.brand, v.model FROM trips t " +
      "JOIN requests r ON r.id=t.request_id JOIN clients c ON c.id=r.client_id " +
      "JOIN drivers d ON d.id=t.driver_id JOIN vehicles v ON v.id=t.vehicle_id" + where +
      " ORDER BY CASE t.status WHEN 'in_progress' THEN 0 WHEN 'planned' THEN 1 WHEN 'done' THEN 2 ELSE 3 END, t.planned_start DESC",
      params
    );
  }

  function renderTrips() {
    var rows = tripRows();
    var total = DB.one('SELECT COUNT(*) AS c FROM trips').c;
    return pageHead('Рейсы', 'Назначение экипажей, контроль выполнения и статусов',
        '<button class="btn primary" data-action="new-trip">' + icon('plus') + 'Новый рейс</button>') +
      '<section class="card">' +
        '<div class="toolbar">' +
          '<div class="search">' + icon('search') + '<input class="input" id="trip-search" placeholder="Поиск по номеру, водителю, машине, клиенту…" value="' + esc(tripFilters().q) + '"></div>' +
          '<select class="select" id="trip-status"><option value="all">Все статусы</option>' +
            Object.keys(TRIP_STATUS).map(function (k) { return '<option value="' + k + '"' + (tripFilters().status === k ? ' selected' : '') + '>' + TRIP_STATUS[k].label + '</option>'; }).join('') +
          '</select>' +
          '<div class="toolbar-meta" id="trip-meta">Показано <b>' + rows.length + '</b> из ' + total + '</div>' +
        '</div>' +
        '<div class="table-wrap"><table><thead><tr><th>Рейс / заявка</th><th>Маршрут</th><th>Водитель</th><th>Транспорт</th><th>Плановое время</th><th>Статус</th><th class="t-right">Действия</th></tr></thead>' +
        '<tbody id="trip-tbody">' + (rows.map(tripRowHtml).join('') || '<tr><td colspan="7">' + emptyState('Рейсы не найдены') + '</td></tr>') + '</tbody></table></div>' +
      '</section>';
  }

  function tripRowHtml(t) {
    var actions = '';
    if (t.status === 'planned') actions += '<button class="icon-btn go" title="Начать рейс" data-action="start-trip" data-id="' + t.id + '">' + icon('play') + '</button>';
    if (t.status === 'in_progress') actions += '<button class="icon-btn go" title="Завершить рейс" data-action="done-trip" data-id="' + t.id + '">' + icon('check') + '</button>';
    if (t.status === 'planned' || t.status === 'in_progress') actions += '<button class="icon-btn danger" title="Отменить рейс" data-action="cancel-trip" data-id="' + t.id + '">' + icon('x') + '</button>';
    actions += '<button class="icon-btn" title="Редактировать" data-action="edit-trip" data-id="' + t.id + '">' + icon('edit') + '</button>';
    actions += '<button class="icon-btn danger" title="Удалить" data-action="delete-trip" data-id="' + t.id + '">' + icon('trash') + '</button>';

    return '<tr>' +
      '<td><div class="cell-main mono">' + esc(t.number) + '</div><div class="cell-sub">' + esc(t.req_number) + '</div></td>' +
      '<td><div class="cell-main">' + esc(t.client_name) + '</div><div class="cell-sub">' + esc(t.pickup_address) + ' → ' + esc(t.delivery_address) + '</div></td>' +
      '<td>' + esc(t.driver_name) + '</td>' +
      '<td><div class="cell-main mono">' + esc(t.plate_no) + '</div><div class="cell-sub">' + esc(t.brand + ' ' + (t.model || '')) + '</div></td>' +
      '<td class="mono">' + fmtDate(t.planned_start) + '<div class="cell-sub">' + fmtTime(t.planned_start) + '–' + fmtTime(t.planned_end) + '</div></td>' +
      '<td>' + badge(TRIP_STATUS, t.status) + '</td>' +
      '<td><div class="actions-cell">' + actions + '</div></td>' +
    '</tr>';
  }

  function updateTripTable() {
    var rows = tripRows();
    var total = DB.one('SELECT COUNT(*) AS c FROM trips').c;
    $('#trip-tbody').innerHTML = rows.map(tripRowHtml).join('') || '<tr><td colspan="7">' + emptyState('Рейсы не найдены') + '</td></tr>';
    $('#trip-meta').innerHTML = 'Показано <b>' + rows.length + '</b> из ' + total;
  }

  function tripModal(id, presetRequestId) {
    var t = id ? DB.one('SELECT * FROM trips WHERE id=?', [id]) : null;
    var requests = DB.q('SELECT r.*, c.name AS client_name FROM requests r JOIN clients c ON c.id=r.client_id ORDER BY r.id DESC');
    var drivers = DB.q('SELECT * FROM drivers ORDER BY full_name');
    var vehicles = DB.q('SELECT * FROM vehicles ORDER BY brand, model');
    var reqOpts = requests.filter(function (r) {
      return !t || r.id === t.request_id || r.status === 'new' || r.status === 'planned';
    }).map(function (r) {
      return { value: r.id, label: r.number + ' — ' + r.client_name + ': ' + r.pickup_address + ' → ' + r.delivery_address };
    });
    var driverOpts = drivers.map(function (d) {
      return { value: d.id, label: d.full_name + ' (' + DRIVER_STATUS[d.status].label + ')' };
    });
    var vehicleOpts = vehicles.map(function (v) {
      return { value: v.id, label: v.plate_no + ' — ' + v.brand + ' ' + (v.model || '') + ' (' + VEHICLE_STATUS[v.status].label + ')' };
    });
    var statusOpts = Object.keys(TRIP_STATUS).map(function (k) { return { value: k, label: TRIP_STATUS[k].label }; });

    var selectedRequest = t ? t.request_id : (presetRequestId || (reqOpts[0] || {}).value || '');
    var preset = presetRequestId ? DB.one('SELECT * FROM requests WHERE id=?', [presetRequestId]) : null;
    var start = t ? toInputDateTime(t.planned_start) : (preset ? preset.desired_date + 'T09:00' : DB.todayStr() + 'T09:00');
    var end = t ? toInputDateTime(t.planned_end) : (preset ? preset.desired_date + 'T13:00' : DB.todayStr() + 'T13:00');

    var body =
      '<div class="form-grid">' +
        field('Заявка', 'request_id', select('request_id', reqOpts, selectedRequest), { required: true, full: true }) +
        field('Водитель', 'driver_id', select('driver_id', driverOpts, t ? t.driver_id : ''), { required: true }) +
        field('Транспорт', 'vehicle_id', select('vehicle_id', vehicleOpts, t ? t.vehicle_id : ''), { required: true }) +
        field('Начало рейса', 'planned_start', input('planned_start', start, 'type="datetime-local"'), { required: true }) +
        field('Окончание рейса', 'planned_end', input('planned_end', end, 'type="datetime-local"'), { required: true }) +
        field('Пробег, км', 'distance_km', input('distance_km', t ? t.distance_km : 0, 'type="number" min="0" step="1"')) +
        field('Стоимость, ₽', 'cost_rub', input('cost_rub', t ? t.cost_rub : 0, 'type="number" min="0" step="50"')) +
        field('Статус', 'status', select('status', statusOpts, t ? t.status : 'planned'), { full: true }) +
      '</div>' +
      '<div class="form-note" style="margin-top:14px">' + icon('info') + ' При сохранении проверяется занятость водителя и автомобиля на выбранный интервал.</div>';

    openModal({
      title: t ? 'Редактирование рейса' : 'Назначение рейса',
      subtitle: t ? t.number : 'Подбор свободного экипажа и транспорта',
      wide: true,
      body: body,
      submitText: t ? 'Сохранить' : 'Назначить рейс',
      onSubmit: function (d) {
        if (!d.request_id) throw new Error('Выберите заявку.');
        if (!d.driver_id || !d.vehicle_id) throw new Error('Выберите водителя и транспорт.');
        if (!d.planned_start || !d.planned_end) throw new Error('Укажите плановое время рейса.');
        if (d.planned_end <= d.planned_start) throw new Error('Окончание рейса должно быть позже начала.');

        var conflict = DB.one(
          "SELECT t.number FROM trips t WHERE t.status!='cancelled' AND t.id!=? AND (t.driver_id=? OR t.vehicle_id=?) AND t.planned_start<? AND t.planned_end>? LIMIT 1",
          [t ? t.id : 0, d.driver_id, d.vehicle_id, d.planned_end.replace('T', ' '), d.planned_start.replace('T', ' ')]
        );
        if (conflict) throw new Error('Водитель или автомобиль уже заняты в рейсе ' + conflict.number + ' на это время.');

        var startStr = d.planned_start.replace('T', ' ');
        var endStr = d.planned_end.replace('T', ' ');

        if (t) {
          DB.run('UPDATE trips SET request_id=?, driver_id=?, vehicle_id=?, planned_start=?, planned_end=?, distance_km=?, cost_rub=?, status=? WHERE id=?',
            [d.request_id, d.driver_id, d.vehicle_id, startStr, endStr, parseInt(d.distance_km || 0, 10), parseFloat(d.cost_rub || 0), d.status, t.id]);
          if (t.status !== d.status) {
            DB.insert('trip_status_history', { trip_id: t.id, status: d.status, changed_at: nowStr(), comment: 'Статус изменён диспетчером' });
          }
          toast('Рейс ' + t.number + ' обновлён');
        } else {
          var year = new Date().getFullYear();
          var last = DB.one('SELECT number FROM trips ORDER BY id DESC LIMIT 1');
          var n = last ? parseInt(last.number.slice(-4), 10) + 1 : 1;
          var number = 'Р-' + year + '-' + String(n).padStart(4, '0');
          var tripId = DB.insert('trips', {
            number: number, request_id: d.request_id, driver_id: d.driver_id, vehicle_id: d.vehicle_id,
            planned_start: startStr, planned_end: endStr, distance_km: parseInt(d.distance_km || 0, 10),
            cost_rub: parseFloat(d.cost_rub || 0), status: d.status || 'planned'
          });
          DB.insert('trip_status_history', { trip_id: tripId, status: d.status || 'planned', changed_at: nowStr(), comment: 'Рейс создан диспетчером' });
          var req = DB.one('SELECT * FROM requests WHERE id=?', [d.request_id]);
          if (req && (req.status === 'new' || req.status === 'planned')) {
            DB.run("UPDATE requests SET status='planned' WHERE id=?", [d.request_id]);
          }
          toast('Назначен рейс ' + number);
        }
        closeModal();
        navigate(state.view);
      }
    });
  }

  function setTripStatus(id, status, comment) {
    var t = DB.one('SELECT * FROM trips WHERE id=?', [id]);
    if (!t) return;
    var fields = 'status=?';
    var params = [status];
    if (status === 'in_progress') { fields += ', actual_start=?'; params.push(nowStr()); }
    if (status === 'done') { fields += ', actual_end=?'; params.push(nowStr()); }
    params.push(id);
    DB.run('UPDATE trips SET ' + fields + ' WHERE id=?', params);
    DB.insert('trip_status_history', { trip_id: id, status: status, changed_at: nowStr(), comment: comment });

    if (status === 'in_progress') {
      DB.run("UPDATE drivers SET status='on_trip' WHERE id=?", [t.driver_id]);
      DB.run("UPDATE vehicles SET status='on_trip' WHERE id=?", [t.vehicle_id]);
      DB.run("UPDATE requests SET status='in_progress' WHERE id=?", [t.request_id]);
    }
    if (status === 'done' || status === 'cancelled') {
      var busyDriver = DB.one("SELECT COUNT(*) AS c FROM trips WHERE driver_id=? AND status='in_progress' AND id!=?", [t.driver_id, id]).c;
      var busyVehicle = DB.one("SELECT COUNT(*) AS c FROM trips WHERE vehicle_id=? AND status='in_progress' AND id!=?", [t.vehicle_id, id]).c;
      if (!busyDriver) DB.run("UPDATE drivers SET status='available' WHERE id=?", [t.driver_id]);
      if (!busyVehicle) DB.run("UPDATE vehicles SET status='available' WHERE id=?", [t.vehicle_id]);
      if (status === 'done') DB.run("UPDATE requests SET status='done' WHERE id=?", [t.request_id]);
      else DB.run("UPDATE requests SET status='planned' WHERE id=?", [t.request_id]);
    }
    toast(status === 'in_progress' ? 'Рейс переведён в статус «В пути»' : status === 'done' ? 'Рейс завершён' : 'Рейс отменён');
    navigate(state.view);
  }

  /* ---------------- Drivers ---------------- */

  function driverRows() {
    var q = ($('#driver-search') || {}).value || '';
    var status = ($('#driver-status') || {}).value || 'all';
    var sql = 'SELECT * FROM drivers WHERE 1=1';
    var params = [];
    if (q) { sql += ' AND (full_name LIKE ? OR phone LIKE ? OR license_no LIKE ?)'; var like = '%' + q + '%'; params.push(like, like, like); }
    if (status !== 'all') { sql += ' AND status=?'; params.push(status); }
    sql += ' ORDER BY full_name';
    return DB.q(sql, params);
  }

  function renderDrivers() {
    var rows = driverRows();
    var total = DB.one('SELECT COUNT(*) AS c FROM drivers').c;
    var body = rows.map(function (d) {
      return '<tr>' +
        '<td><div style="display:flex;align-items:center;gap:10px"><div class="load-avatar">' + esc(initials(d.full_name)) + '</div><div><div class="cell-main">' + esc(d.full_name) + '</div><div class="cell-sub">' + esc(d.phone || '') + '</div></div></div></td>' +
        '<td class="mono">' + esc(d.license_no || '—') + '<div class="cell-sub">категории ' + esc(d.license_category || '—') + '</div></td>' +
        '<td class="mono">' + d.experience_years + ' лет</td>' +
        '<td>' + badge(DRIVER_STATUS, d.status) + '</td>' +
        '<td><div class="actions-cell">' +
          '<button class="icon-btn" title="Редактировать" data-action="edit-driver" data-id="' + d.id + '">' + icon('edit') + '</button>' +
          '<button class="icon-btn danger" title="Удалить" data-action="delete-driver" data-id="' + d.id + '">' + icon('trash') + '</button>' +
        '</div></td></tr>';
    }).join('');
    return pageHead('Водители', 'Учёт водительского состава и доступности экипажей',
        '<button class="btn primary" data-action="new-driver">' + icon('plus') + 'Добавить водителя</button>') +
      '<section class="card"><div class="toolbar">' +
        '<div class="search">' + icon('search') + '<input class="input" id="driver-search" placeholder="Поиск по ФИО, телефону, удостоверению…" value="' + esc(($('#driver-search') || {}).value || '') + '"></div>' +
        '<select class="select" id="driver-status"><option value="all">Все статусы</option>' +
          Object.keys(DRIVER_STATUS).map(function (k) { return '<option value="' + k + '">' + DRIVER_STATUS[k].label + '</option>'; }).join('') +
        '</select><div class="toolbar-meta" id="driver-meta">Показано <b>' + rows.length + '</b> из ' + total + '</div></div>' +
        '<div class="table-wrap"><table><thead><tr><th>Водитель</th><th>Удостоверение</th><th>Стаж</th><th>Статус</th><th class="t-right">Действия</th></tr></thead>' +
        '<tbody id="driver-tbody">' + (body || '<tr><td colspan="5">' + emptyState('Водители не найдены') + '</td></tr>') + '</tbody></table></div></section>';
  }

  function updateDriverTable() {
    var rows = driverRows();
    var total = DB.one('SELECT COUNT(*) AS c FROM drivers').c;
    $('#driver-tbody').innerHTML = rows.map(function (d) {
      return '<tr><td><div style="display:flex;align-items:center;gap:10px"><div class="load-avatar">' + esc(initials(d.full_name)) + '</div><div><div class="cell-main">' + esc(d.full_name) + '</div><div class="cell-sub">' + esc(d.phone || '') + '</div></div></div></td>' +
        '<td class="mono">' + esc(d.license_no || '—') + '<div class="cell-sub">категории ' + esc(d.license_category || '—') + '</div></td>' +
        '<td class="mono">' + d.experience_years + ' лет</td><td>' + badge(DRIVER_STATUS, d.status) + '</td>' +
        '<td><div class="actions-cell"><button class="icon-btn" data-action="edit-driver" data-id="' + d.id + '">' + icon('edit') + '</button><button class="icon-btn danger" data-action="delete-driver" data-id="' + d.id + '">' + icon('trash') + '</button></div></td></tr>';
    }).join('') || '<tr><td colspan="5">' + emptyState('Водители не найдены') + '</td></tr>';
    $('#driver-meta').innerHTML = 'Показано <b>' + rows.length + '</b> из ' + total;
  }

  function driverModal(id) {
    var d = id ? DB.one('SELECT * FROM drivers WHERE id=?', [id]) : null;
    var statusOpts = Object.keys(DRIVER_STATUS).map(function (k) { return { value: k, label: DRIVER_STATUS[k].label }; });
    var body = '<div class="form-grid">' +
      field('ФИО водителя', 'full_name', input('full_name', d ? d.full_name : '', 'placeholder="Иванов Иван Иванович"'), { required: true, full: true }) +
      field('Телефон', 'phone', input('phone', d ? d.phone : '', 'placeholder="+7 (___) ___-__-__"')) +
      field('Стаж, лет', 'experience_years', input('experience_years', d ? d.experience_years : 0, 'type="number" min="0" max="60"')) +
      field('Водительское удостоверение', 'license_no', input('license_no', d ? d.license_no : '', 'placeholder="50 12 345678"')) +
      field('Категории', 'license_category', input('license_category', d ? d.license_category : 'B, C', 'placeholder="B, C, E"')) +
      field('Статус', 'status', select('status', statusOpts, d ? d.status : 'available'), { full: true }) +
    '</div>';
    openModal({
      title: d ? 'Редактирование водителя' : 'Новый водитель',
      subtitle: 'Справочник водительского состава',
      body: body,
      submitText: d ? 'Сохранить' : 'Добавить',
      onSubmit: function (data) {
        if (!data.full_name) throw new Error('Укажите ФИО водителя.');
        var exp = parseInt(data.experience_years || 0, 10);
        if (exp < 0 || exp > 60) throw new Error('Проверьте стаж водителя.');
        if (d) {
          DB.run('UPDATE drivers SET full_name=?, phone=?, experience_years=?, license_no=?, license_category=?, status=? WHERE id=?',
            [data.full_name, data.phone, exp, data.license_no, data.license_category, data.status, d.id]);
          toast('Данные водителя обновлены');
        } else {
          DB.insert('drivers', { full_name: data.full_name, phone: data.phone, experience_years: exp, license_no: data.license_no, license_category: data.license_category, status: data.status });
          toast('Водитель добавлен');
        }
        closeModal();
        navigate(state.view);
      }
    });
  }

  /* ---------------- Vehicles ---------------- */

  function vehicleRows() {
    var q = ($('#vehicle-search') || {}).value || '';
    var status = ($('#vehicle-status') || {}).value || 'all';
    var sql = 'SELECT * FROM vehicles WHERE 1=1';
    var params = [];
    if (q) { sql += ' AND (plate_no LIKE ? OR brand LIKE ? OR model LIKE ?)'; var like = '%' + q + '%'; params.push(like, like, like); }
    if (status !== 'all') { sql += ' AND status=?'; params.push(status); }
    sql += ' ORDER BY brand, model';
    return DB.q(sql, params);
  }

  function vehicleRowHtml(v) {
    return '<tr>' +
      '<td><div style="display:flex;align-items:center;gap:10px"><div class="kpi-icon bg-slate" style="width:32px;height:32px;border-radius:8px">' + icon('truck') + '</div><div><div class="cell-main mono">' + esc(v.plate_no) + '</div><div class="cell-sub">' + esc(v.body_type || '') + '</div></div></div></td>' +
      '<td><div class="cell-main">' + esc(v.brand) + '</div><div class="cell-sub">' + esc(v.model || '') + '</div></td>' +
      '<td class="mono">' + fmtKg(v.capacity_kg) + '</td>' +
      '<td>' + badge(VEHICLE_STATUS, v.status) + '</td>' +
      '<td><div class="actions-cell"><button class="icon-btn" data-action="edit-vehicle" data-id="' + v.id + '">' + icon('edit') + '</button><button class="icon-btn danger" data-action="delete-vehicle" data-id="' + v.id + '">' + icon('trash') + '</button></div></td></tr>';
  }

  function renderVehicles() {
    var rows = vehicleRows();
    var total = DB.one('SELECT COUNT(*) AS c FROM vehicles').c;
    return pageHead('Транспорт', 'Автопарк, грузоподъёмность и техническое состояние',
        '<button class="btn primary" data-action="new-vehicle">' + icon('plus') + 'Добавить транспорт</button>') +
      '<section class="card"><div class="toolbar">' +
        '<div class="search">' + icon('search') + '<input class="input" id="vehicle-search" placeholder="Поиск по госномеру, марке, модели…" value="' + esc(($('#vehicle-search') || {}).value || '') + '"></div>' +
        '<select class="select" id="vehicle-status"><option value="all">Все статусы</option>' +
          Object.keys(VEHICLE_STATUS).map(function (k) { return '<option value="' + k + '">' + VEHICLE_STATUS[k].label + '</option>'; }).join('') +
        '</select><div class="toolbar-meta" id="vehicle-meta">Показано <b>' + rows.length + '</b> из ' + total + '</div></div>' +
        '<div class="table-wrap"><table><thead><tr><th>Госномер</th><th>Марка и модель</th><th>Грузоподъёмность</th><th>Статус</th><th class="t-right">Действия</th></tr></thead>' +
        '<tbody id="vehicle-tbody">' + (rows.map(vehicleRowHtml).join('') || '<tr><td colspan="5">' + emptyState('Транспорт не найден') + '</td></tr>') + '</tbody></table></div></section>';
  }

  function updateVehicleTable() {
    var rows = vehicleRows();
    var total = DB.one('SELECT COUNT(*) AS c FROM vehicles').c;
    $('#vehicle-tbody').innerHTML = rows.map(vehicleRowHtml).join('') || '<tr><td colspan="5">' + emptyState('Транспорт не найден') + '</td></tr>';
    $('#vehicle-meta').innerHTML = 'Показано <b>' + rows.length + '</b> из ' + total;
  }

  function vehicleModal(id) {
    var v = id ? DB.one('SELECT * FROM vehicles WHERE id=?', [id]) : null;
    var statusOpts = Object.keys(VEHICLE_STATUS).map(function (k) { return { value: k, label: VEHICLE_STATUS[k].label }; });
    var body = '<div class="form-grid">' +
      field('Государственный номер', 'plate_no', input('plate_no', v ? v.plate_no : '', 'placeholder="А123ВС 77"'), { required: true }) +
      field('Марка', 'brand', input('brand', v ? v.brand : '', 'placeholder="ГАЗ"'), { required: true }) +
      field('Модель', 'model', input('model', v ? v.model : '', 'placeholder="Газель Next"')) +
      field('Грузоподъёмность, кг', 'capacity_kg', input('capacity_kg', v ? v.capacity_kg : '', 'type="number" min="1" step="10"'), { required: true }) +
      field('Тип кузова', 'body_type', input('body_type', v ? v.body_type : '', 'placeholder="тент, борт, изотермический"')) +
      field('Статус', 'status', select('status', statusOpts, v ? v.status : 'available')) +
    '</div>';
    openModal({
      title: v ? 'Редактирование транспорта' : 'Новая единица транспорта',
      subtitle: 'Справочник автопарка',
      body: body,
      submitText: v ? 'Сохранить' : 'Добавить',
      onSubmit: function (data) {
        if (!data.plate_no) throw new Error('Укажите государственный номер.');
        if (!data.brand) throw new Error('Укажите марку транспорта.');
        var cap = parseInt(data.capacity_kg, 10);
        if (!cap || cap <= 0) throw new Error('Грузоподъёмность должна быть положительным числом.');
        try {
          if (v) {
            DB.run('UPDATE vehicles SET plate_no=?, brand=?, model=?, capacity_kg=?, body_type=?, status=? WHERE id=?',
              [data.plate_no.toUpperCase(), data.brand, data.model, cap, data.body_type, data.status, v.id]);
            toast('Данные транспорта обновлены');
          } else {
            DB.insert('vehicles', { plate_no: data.plate_no.toUpperCase(), brand: data.brand, model: data.model, capacity_kg: cap, body_type: data.body_type, status: data.status });
            toast('Транспорт добавлен в автопарк');
          }
        } catch (e) {
          throw new Error('Не удалось сохранить: возможно, такой госномер уже существует.');
        }
        closeModal();
        navigate(state.view);
      }
    });
  }

  /* ---------------- Reports ---------------- */

  function reportData() {
    var from = ($('#rep-from') || {}).value || state.report.from;
    var to = ($('#rep-to') || {}).value || state.report.to;
    var rows = DB.q(
      "SELECT t.*, r.number AS req_number, c.name AS client_name, d.full_name AS driver_name, v.plate_no " +
      "FROM trips t JOIN requests r ON r.id=t.request_id JOIN clients c ON c.id=r.client_id " +
      "JOIN drivers d ON d.id=t.driver_id JOIN vehicles v ON v.id=t.vehicle_id " +
      "WHERE date(t.planned_start) BETWEEN ? AND ? ORDER BY t.planned_start",
      [from, to]
    );
    return { from: from, to: to, rows: rows };
  }

  function renderReports() {
    var d = reportData();
    var rows = d.rows;
    var done = rows.filter(function (r) { return r.status === 'done'; });
    var distance = rows.reduce(function (s, r) { return s + Number(r.distance_km || 0); }, 0);
    var cost = rows.reduce(function (s, r) { return s + Number(r.cost_rub || 0); }, 0);
    var byStatus = Object.keys(TRIP_STATUS).map(function (k) {
      return { key: k, label: TRIP_STATUS[k].label, count: rows.filter(function (r) { return r.status === k; }).length };
    });
    var byDriver = {};
    rows.forEach(function (r) {
      if (!byDriver[r.driver_id]) byDriver[r.driver_id] = { name: r.driver_name, trips: 0, km: 0, cost: 0 };
      byDriver[r.driver_id].trips++;
      byDriver[r.driver_id].km += Number(r.distance_km || 0);
      byDriver[r.driver_id].cost += Number(r.cost_rub || 0);
    });
    var drivers = Object.keys(byDriver).map(function (k) { return byDriver[k]; }).sort(function (a, b) { return b.trips - a.trips; });
    var maxTrips = Math.max.apply(null, [1].concat(drivers.map(function (x) { return x.trips; })));

    var statusRows = byStatus.map(function (s) {
      var pct = rows.length ? Math.round(s.count / rows.length * 100) : 0;
      return '<tr><td>' + badge(TRIP_STATUS, s.key) + '</td><td class="mono">' + s.count + '</td>' +
        '<td><div class="progress-cell"><div class="track"><i style="width:' + pct + '%"></i></div><span>' + pct + '%</span></div></td></tr>';
    }).join('');

    var driverRows = drivers.map(function (x) {
      var pct = Math.round(x.trips / maxTrips * 100);
      return '<tr><td><div class="cell-main">' + esc(x.name) + '</div></td><td class="mono">' + x.trips + '</td>' +
        '<td><div class="progress-cell"><div class="track"><i style="width:' + pct + '%"></i></div><span>' + Number(x.km).toLocaleString('ru-RU') + ' км</span></div></td>' +
        '<td class="mono">' + fmtMoney(x.cost) + '</td></tr>';
    }).join('');

    var byVehicle = {};
    rows.forEach(function (r) {
      if (!byVehicle[r.vehicle_id]) byVehicle[r.vehicle_id] = { plate: r.plate_no, trips: 0, km: 0 };
      byVehicle[r.vehicle_id].trips++;
      byVehicle[r.vehicle_id].km += Number(r.distance_km || 0);
    });
    var vehicles = Object.keys(byVehicle).map(function (k) { return byVehicle[k]; }).sort(function (a, b) { return b.trips - a.trips; });
    var vehicleRows = vehicles.map(function (x) {
      return '<tr><td class="mono cell-main">' + esc(x.plate) + '</td><td class="mono">' + x.trips + '</td><td class="mono">' + Number(x.km).toLocaleString('ru-RU') + ' км</td></tr>';
    }).join('');

    return pageHead('Отчёты и аналитика', 'Сводные показатели работы автопарка за период',
        '<button class="btn" data-action="download-db">' + icon('download') + 'Резервная копия БД</button>' +
        '<button class="btn primary" data-action="export-csv">' + icon('download') + 'Экспорт CSV</button>') +
      '<section class="card" style="margin-bottom:18px"><div class="toolbar">' +
        '<div style="display:flex;align-items:center;gap:8px"><span class="small-muted">Период с</span><input class="input" id="rep-from" type="date" value="' + esc(d.from) + '" style="width:160px"><span class="small-muted">по</span><input class="input" id="rep-to" type="date" value="' + esc(d.to) + '" style="width:160px"></div>' +
        '<button class="btn sm" data-action="report-preset" data-days="7">7 дней</button>' +
        '<button class="btn sm" data-action="report-preset" data-days="30">30 дней</button>' +
        '<div class="toolbar-meta">Рейсов в выборке: <b>' + rows.length + '</b></div>' +
      '</div></section>' +
      '<div class="report-cards">' +
        '<div class="card report-card"><div class="lbl">Всего рейсов</div><div class="val">' + rows.length + '</div><div class="sub">за выбранный период</div></div>' +
        '<div class="card report-card"><div class="lbl">Выполнено</div><div class="val">' + done.length + '</div><div class="sub">' + (rows.length ? Math.round(done.length / rows.length * 100) : 0) + '% от общего числа</div></div>' +
        '<div class="card report-card"><div class="lbl">Пробег</div><div class="val">' + Number(distance).toLocaleString('ru-RU') + ' км</div><div class="sub">суммарный пробег рейсов</div></div>' +
        '<div class="card report-card"><div class="lbl">Стоимость перевозок</div><div class="val">' + fmtMoney(cost) + '</div><div class="sub">по данным рейсов</div></div>' +
      '</div>' +
      '<div class="grid-2">' +
        '<section class="card report-section"><div class="card-head"><div><h2>Распределение по статусам</h2><div class="sub">Все рейсы периода</div></div></div>' +
          '<div class="table-wrap"><table><thead><tr><th>Статус</th><th>Количество</th><th>Доля</th></tr></thead><tbody>' + (statusRows || '<tr><td colspan="3">' + emptyState('Нет данных') + '</td></tr>') + '</tbody></table></div></section>' +
        '<section class="card report-section"><div class="card-head"><div><h2>Работа водителей</h2><div class="sub">Рейсы, пробег и стоимость</div></div></div>' +
          '<div class="table-wrap"><table><thead><tr><th>Водитель</th><th>Рейсов</th><th>Пробег</th><th>Стоимость</th></tr></thead><tbody>' + (driverRows || '<tr><td colspan="4">' + emptyState('Нет данных') + '</td></tr>') + '</tbody></table></div></section>' +
      '</div>' +
      '<section class="card" style="margin-top:18px"><div class="card-head"><div><h2>Использование транспорта</h2><div class="sub">Количество рейсов и пробег по каждой единице</div></div></div>' +
        '<div class="table-wrap"><table><thead><tr><th>Госномер</th><th>Рейсов</th><th>Пробег</th></tr></thead><tbody>' + (vehicleRows || '<tr><td colspan="3">' + emptyState('Нет данных') + '</td></tr>') + '</tbody></table></div></section>' +
      '<div class="small-muted" style="margin-top:14px;text-align:right">Демо-данные: <a href="#" data-action="reset-db" style="color:#64748b">сбросить базу</a></div>';
  }

  function exportCsv() {
    var d = reportData();
    var head = ['Номер рейса', 'Дата', 'Заявка', 'Клиент', 'Маршрут', 'Водитель', 'Транспорт', 'Статус', 'Пробег, км', 'Стоимость, руб.'];
    var lines = d.rows.map(function (r) {
      return [r.number, fmtDate(r.planned_start), r.req_number, r.client_name,
        r.pickup_address + ' — ' + r.delivery_address, r.driver_name, r.plate_no,
        TRIP_STATUS[r.status].label, r.distance_km, r.cost_rub]
        .map(function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }).join(';');
    });
    var csv = '\uFEFF' + head.join(';') + '\r\n' + lines.join('\r\n');
    var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'reports_' + d.from + '_' + d.to + '.csv';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    toast('Отчёт выгружен в CSV (' + d.rows.length + ' рейсов)');
  }

  /* ---------------- Actions ---------------- */

  function handleAction(action, el) {
    var id = el.dataset.id ? parseInt(el.dataset.id, 10) : null;
    switch (action) {
      case 'new-request': requestModal(null); break;
      case 'edit-request': requestModal(id); break;
      case 'delete-request': {
        var trips = DB.one('SELECT COUNT(*) AS c FROM trips WHERE request_id=?', [id]).c;
        if (trips) { toast('Нельзя удалить заявку: по ней уже созданы рейсы.', 'error'); break; }
        if (!confirm('Удалить заявку?')) break;
        DB.run('DELETE FROM requests WHERE id=?', [id]);
        toast('Заявка удалена');
        navigate(state.view);
        break;
      }
      case 'new-trip': tripModal(null, el.dataset.request ? parseInt(el.dataset.request, 10) : null); break;
      case 'edit-trip': tripModal(id); break;
      case 'start-trip': setTripStatus(id, 'in_progress', 'Рейс начат'); break;
      case 'done-trip': setTripStatus(id, 'done', 'Рейс завершён'); break;
      case 'cancel-trip':
        if (!confirm('Отменить рейс?')) break;
        setTripStatus(id, 'cancelled', 'Рейс отменён диспетчером');
        break;
      case 'delete-trip': {
        if (!confirm('Удалить рейс без возможности восстановления?')) break;
        var t = DB.one('SELECT * FROM trips WHERE id=?', [id]);
        DB.run('DELETE FROM trips WHERE id=?', [id]);
        if (t && t.status === 'in_progress') {
          DB.run("UPDATE drivers SET status='available' WHERE id=? AND status='on_trip'", [t.driver_id]);
          DB.run("UPDATE vehicles SET status='available' WHERE id=? AND status='on_trip'", [t.vehicle_id]);
        }
        if (t) {
          var left = DB.one('SELECT COUNT(*) AS c FROM trips WHERE request_id=?', [t.request_id]).c;
          if (!left) DB.run("UPDATE requests SET status='planned' WHERE id=? AND status!='cancelled'", [t.request_id]);
        }
        toast('Рейс удалён');
        navigate(state.view);
        break;
      }
      case 'new-driver': driverModal(null); break;
      case 'edit-driver': driverModal(id); break;
      case 'delete-driver': {
        var dc = DB.one('SELECT COUNT(*) AS c FROM trips WHERE driver_id=?', [id]).c;
        if (dc) { toast('Нельзя удалить водителя: за ним закреплены рейсы.', 'error'); break; }
        if (!confirm('Удалить водителя?')) break;
        DB.run('DELETE FROM drivers WHERE id=?', [id]);
        toast('Водитель удалён');
        navigate(state.view);
        break;
      }
      case 'new-vehicle': vehicleModal(null); break;
      case 'edit-vehicle': vehicleModal(id); break;
      case 'delete-vehicle': {
        var vc = DB.one('SELECT COUNT(*) AS c FROM trips WHERE vehicle_id=?', [id]).c;
        if (vc) { toast('Нельзя удалить транспорт: за ним закреплены рейсы.', 'error'); break; }
        if (!confirm('Удалить единицу транспорта?')) break;
        DB.run('DELETE FROM vehicles WHERE id=?', [id]);
        toast('Транспорт удалён');
        navigate(state.view);
        break;
      }
      case 'export-csv': exportCsv(); break;
      case 'download-db': DB.download(); toast('Резервная копия базы сохранена'); break;
      case 'report-preset': {
        var days = parseInt(el.dataset.days, 10);
        state.report.from = DB.dateStr(-days);
        state.report.to = DB.todayStr();
        navigate('reports');
        break;
      }
      case 'reset-db':
        if (confirm('Сбросить базу и восстановить демонстрационные данные?')) DB.reset();
        break;
      default: break;
    }
  }

  function afterRender(view) {
    if (view === 'requests') {
      var s = $('#req-search'), st = $('#req-status');
      if (s) s.addEventListener('input', updateRequestTable);
      if (st) st.addEventListener('change', updateRequestTable);
    }
    if (view === 'trips') {
      var ts = $('#trip-search'), tst = $('#trip-status');
      if (ts) ts.addEventListener('input', updateTripTable);
      if (tst) tst.addEventListener('change', updateTripTable);
    }
    if (view === 'drivers') {
      var ds = $('#driver-search'), dst = $('#driver-status');
      if (ds) ds.addEventListener('input', updateDriverTable);
      if (dst) dst.addEventListener('change', updateDriverTable);
    }
    if (view === 'vehicles') {
      var vs = $('#vehicle-search'), vst = $('#vehicle-status');
      if (vs) vs.addEventListener('input', updateVehicleTable);
      if (vst) vst.addEventListener('change', updateVehicleTable);
    }
    if (view === 'reports') {
      var f = $('#rep-from'), t = $('#rep-to');
      if (f) { f.addEventListener('change', function () { navigate('reports'); }); }
      if (t) { t.addEventListener('change', function () { navigate('reports'); }); }
    }
  }

  document.addEventListener('click', function (e) {
    var nav = e.target.closest('[data-nav]');
    if (nav) { e.preventDefault(); navigate(nav.dataset.nav); return; }
    var act = e.target.closest('[data-action]');
    if (act) { e.preventDefault(); handleAction(act.dataset.action, act); }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && $('#modal-root').innerHTML) closeModal();
  });

  async function init() {
    try {
      await DB.init();
    } catch (err) {
      $('#view').innerHTML = '<div class="card card-pad"><div class="empty">' + icon('alert') + '<b>Не удалось загрузить базу данных</b><div>' + esc(err.message) + '</div></div></div>';
      return;
    }
    var tl = $('#today-label');
    if (tl) tl.textContent = todayLabel();

    var params = new URLSearchParams(location.search);
    var startView = params.get('view');
    navigate(TITLES[startView] ? startView : 'dashboard');

    if (params.get('modal') === 'request') setTimeout(function () { requestModal(null); }, 250);
    if (params.get('modal') === 'trip') setTimeout(function () { tripModal(null); }, 250);
    if (params.get('modal') === 'driver') setTimeout(function () { driverModal(null); }, 250);

    if (params.has('metrics')) {
      setTimeout(function () {
        var el = document.querySelector('.app');
        document.title = JSON.stringify({
          w: innerWidth, h: innerHeight,
          scrollW: document.documentElement.scrollWidth,
          scrollH: document.documentElement.scrollHeight,
          appW: el.getBoundingClientRect().width,
          kpi: getComputedStyle(document.querySelector('.kpi-grid')).gridTemplateColumns,
          main: getComputedStyle(document.querySelector('.grid-main')).gridTemplateColumns
        });
      }, 400);
    }
  }

  window.ArmApp = {
    navigate: navigate,
    toast: toast,
    state: state
  };

  init();
})();
