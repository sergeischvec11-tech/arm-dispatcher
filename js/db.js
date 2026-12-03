/* Слой доступа к данным: SQLite (sql.js / WebAssembly) + сохранение в localStorage */
window.DB = (function () {
  'use strict';

  var SQL = null;
  var db = null;
  var STORAGE_KEY = 'arm_dispatcher_db_v1';

  var SCHEMA = [
    "PRAGMA foreign_keys = ON;",
    "CREATE TABLE clients (",
    "  id INTEGER PRIMARY KEY AUTOINCREMENT,",
    "  name TEXT NOT NULL,",
    "  contact_person TEXT,",
    "  phone TEXT,",
    "  address TEXT",
    ");",
    "CREATE TABLE drivers (",
    "  id INTEGER PRIMARY KEY AUTOINCREMENT,",
    "  full_name TEXT NOT NULL,",
    "  phone TEXT,",
    "  license_no TEXT,",
    "  license_category TEXT,",
    "  experience_years INTEGER NOT NULL DEFAULT 0,",
    "  status TEXT NOT NULL DEFAULT 'available'",
    "    CHECK (status IN ('available','on_trip','vacation','sick'))",
    ");",
    "CREATE TABLE vehicles (",
    "  id INTEGER PRIMARY KEY AUTOINCREMENT,",
    "  plate_no TEXT NOT NULL UNIQUE,",
    "  brand TEXT NOT NULL,",
    "  model TEXT,",
    "  capacity_kg INTEGER NOT NULL CHECK (capacity_kg > 0),",
    "  body_type TEXT,",
    "  status TEXT NOT NULL DEFAULT 'available'",
    "    CHECK (status IN ('available','on_trip','repair'))",
    ");",
    "CREATE TABLE requests (",
    "  id INTEGER PRIMARY KEY AUTOINCREMENT,",
    "  number TEXT NOT NULL UNIQUE,",
    "  created_at TEXT NOT NULL,",
    "  client_id INTEGER NOT NULL REFERENCES clients(id),",
    "  pickup_address TEXT NOT NULL,",
    "  delivery_address TEXT NOT NULL,",
    "  cargo_name TEXT NOT NULL,",
    "  weight_kg INTEGER NOT NULL CHECK (weight_kg > 0),",
    "  desired_date TEXT NOT NULL,",
    "  status TEXT NOT NULL DEFAULT 'new'",
    "    CHECK (status IN ('new','planned','in_progress','done','cancelled')),",
    "  comment TEXT",
    ");",
    "CREATE TABLE trips (",
    "  id INTEGER PRIMARY KEY AUTOINCREMENT,",
    "  number TEXT NOT NULL UNIQUE,",
    "  request_id INTEGER NOT NULL REFERENCES requests(id),",
    "  driver_id INTEGER NOT NULL REFERENCES drivers(id),",
    "  vehicle_id INTEGER NOT NULL REFERENCES vehicles(id),",
    "  planned_start TEXT NOT NULL,",
    "  planned_end TEXT NOT NULL,",
    "  actual_start TEXT,",
    "  actual_end TEXT,",
    "  distance_km INTEGER NOT NULL DEFAULT 0,",
    "  cost_rub REAL NOT NULL DEFAULT 0,",
    "  status TEXT NOT NULL DEFAULT 'planned'",
    "    CHECK (status IN ('planned','in_progress','done','cancelled'))",
    ");",
    "CREATE TABLE trip_status_history (",
    "  id INTEGER PRIMARY KEY AUTOINCREMENT,",
    "  trip_id INTEGER NOT NULL REFERENCES trips(id) ON DELETE CASCADE,",
    "  status TEXT NOT NULL,",
    "  changed_at TEXT NOT NULL,",
    "  comment TEXT",
    ");",
    "CREATE INDEX idx_requests_status ON requests(status);",
    "CREATE INDEX idx_trips_planned_start ON trips(planned_start);",
    "CREATE INDEX idx_trips_driver ON trips(driver_id);",
    "CREATE INDEX idx_trips_vehicle ON trips(vehicle_id);"
  ].join('\n');

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function dateStr(offsetDays) {
    var d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + (offsetDays || 0));
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function dateTimeStr(offsetDays, time) {
    return dateStr(offsetDays) + ' ' + (time || '09:00');
  }

  function todayStr() { return dateStr(0); }

  function toBytes(base64) {
    var bin = atob(base64);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  function toBase64(bytes) {
    var chunk = 0x8000;
    var parts = [];
    for (var i = 0; i < bytes.length; i += chunk) {
      parts.push(String.fromCharCode.apply(null, bytes.subarray(i, i + chunk)));
    }
    return btoa(parts.join(''));
  }

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, toBase64(db.export()));
    } catch (e) {
      console.warn('Не удалось сохранить базу локально:', e);
    }
  }

  function q(sql, params) {
    var stmt = db.prepare(sql);
    var rows = [];
    try {
      if (params && params.length) stmt.bind(params);
      while (stmt.step()) rows.push(stmt.getAsObject());
    } finally {
      stmt.free();
    }
    return rows;
  }

  function one(sql, params) {
    var rows = q(sql, params);
    return rows.length ? rows[0] : null;
  }

  function run(sql, params) {
    db.run(sql, params || []);
    persist();
  }

  function lastId() {
    return db.exec('SELECT last_insert_rowid() AS id')[0].values[0][0];
  }

  function insert(table, data) {
    var keys = Object.keys(data);
    var cols = keys.join(', ');
    var marks = keys.map(function () { return '?'; }).join(', ');
    var values = keys.map(function (k) { return data[k]; });
    run('INSERT INTO ' + table + ' (' + cols + ') VALUES (' + marks + ')', values);
    return lastId();
  }

  function seed() {
    var clients = [
      ['ООО «СтройТорг»', 'Ковалёв Игорь', '+7 (495) 120-45-67', 'Москва, ул. Складская, 12'],
      ['АО «Молокозавод № 1»', 'Орлова Марина', '+7 (495) 331-22-10', 'Мытищи, ул. Заводская, 4'],
      ['ООО «ТехноСнаб»', 'Белов Артём', '+7 (499) 770-18-32', 'Москва, пр-т Мира, 101'],
      ['ИП Кузнецов А. В.', 'Кузнецов Андрей', '+7 (903) 555-77-12', 'Москва, ул. Ленина, 25'],
      ['ООО «АгроПродукт»', 'Соколова Елена', '+7 (496) 612-33-45', 'Коломна, ул. Полевая, 8']
    ];
    clients.forEach(function (c) {
      db.run('INSERT INTO clients (name, contact_person, phone, address) VALUES (?,?,?,?)', c);
    });

    var drivers = [
      ['Иванов Сергей Петрович', '+7 (916) 214-55-01', '50 12 345678', 'B, C', 14, 'available'],
      ['Смирнов Алексей Викторович', '+7 (925) 380-77-14', '50 14 778899', 'B, C, E', 9, 'on_trip'],
      ['Кузнецов Дмитрий Андреевич', '+7 (903) 611-20-45', '77 16 112233', 'B, C', 6, 'available'],
      ['Попов Николай Ильич', '+7 (985) 402-19-88', '50 09 445566', 'C, E', 18, 'on_trip'],
      ['Васильев Андрей Сергеевич', '+7 (926) 733-05-62', '77 18 990011', 'B, C', 4, 'available'],
      ['Морозов Илья Олегович', '+7 (909) 128-44-30', '50 15 223344', 'B, C, E', 11, 'vacation']
    ];
    drivers.forEach(function (d) {
      db.run('INSERT INTO drivers (full_name, phone, license_no, license_category, experience_years, status) VALUES (?,?,?,?,?,?)', d);
    });

    var vehicles = [
      ['А123ВС 77', 'ГАЗ', 'Газель Next', 1500, 'тент', 'available'],
      ['В456ЕК 77', 'КАМАЗ', '4308', 5000, 'борт', 'on_trip'],
      ['Е789МН 50', 'MAN', 'TGL 12.180', 7500, 'тент', 'available'],
      ['К321РС 77', 'Ford', 'Transit', 1200, 'изотермический', 'available'],
      ['М654ТУ 99', 'Volvo', 'FH 460', 20000, 'тент', 'on_trip'],
      ['Н987УХ 77', 'ГАЗ', 'Газель NN', 1500, 'борт', 'repair']
    ];
    vehicles.forEach(function (v) {
      db.run('INSERT INTO vehicles (plate_no, brand, model, capacity_kg, body_type, status) VALUES (?,?,?,?,?,?)', v);
    });

    var year = new Date().getFullYear();
    var requests = [
      // client, pickup, delivery, cargo, weight, desiredDate, status, comment, createdOffset
      [1, 'Москва, ул. Складская, 12', 'Москва, ул. Автозаводская, 18', 'Кирпич керамический', 4200, 0, 'planned', 'Разгрузка с 09:00 до 12:00', -2],
      [2, 'Мытищи, ул. Заводская, 4', 'Москва, Ленинградский пр-т, 74', 'Молочная продукция', 1800, 0, 'in_progress', 'Температурный режим +2…+6 °C', -1],
      [3, 'Москва, пр-т Мира, 101', 'Химки, ул. Победы, 6', 'Электроинструмент', 650, -1, 'done', '', -3],
      [5, 'Коломна, ул. Полевая, 8', 'Москва, ул. Дмитровская, 41', 'Комбикорм', 9000, 1, 'planned', 'Пропуск на территорию заказан', -1],
      [4, 'Москва, ул. Ленина, 25', 'Одинцово, Можайское ш., 12', 'Мебель офисная', 1200, 1, 'new', 'Нужен грузчик', 0],
      [1, 'Москва, ул. Складская, 12', 'Подольск, ул. Кирова, 30', 'Стройматериалы', 3500, 1, 'planned', '', -1],
      [2, 'Мытищи, ул. Заводская, 4', 'Москва, ул. Складочная, 1', 'Молоко пастеризованное', 2200, 0, 'in_progress', 'Изотермический кузов', -2],
      [3, 'Москва, пр-т Мира, 101', 'Мытищи, ул. Трудовая, 5', 'Бытовая техника', 800, -1, 'done', '', -4],
      [5, 'Коломна, ул. Полевая, 8', 'Воскресенск, ул. Заводская, 2', 'Зерно пшеницы', 12000, -2, 'done', '', -5],
      [4, 'Москва, ул. Ленина, 25', 'Люберцы, Октябрьский пр-т, 40', 'Автозапчасти', 500, 2, 'new', '', 0],
      [1, 'Москва, ул. Автозаводская, 18', 'Балашиха, ш. Энтузиастов, 15', 'Тара возвратная', 700, 2, 'cancelled', 'Клиент перенёс отгрузку', -1],
      [4, 'Химки, ул. Победы, 6', 'Москва, ул. Свободы, 35', 'Мебель', 1500, 3, 'new', '', 0]
    ];
    requests.forEach(function (r, i) {
      db.run(
        'INSERT INTO requests (number, created_at, client_id, pickup_address, delivery_address, cargo_name, weight_kg, desired_date, status, comment) VALUES (?,?,?,?,?,?,?,?,?,?)',
        ['З-' + year + '-' + String(i + 1).padStart(4, '0'), dateStr(r[8]) + ' 09:' + pad(10 + i),
          r[0], r[1], r[2], r[3], r[4], dateStr(r[5]), r[6], r[7]]
      );
    });

    var trips = [
      // req, driver, vehicle, startOffset, startTime, endOffset, endTime, status, distance, cost
      [1, 1, 1, 0, '09:00', 0, '13:00', 'planned', 35, 8500],
      [2, 2, 2, 0, '08:00', 0, '12:00', 'in_progress', 28, 7200],
      [3, 3, 3, -1, '10:00', -1, '15:00', 'done', 42, 9800],
      [7, 4, 5, 0, '07:30', 0, '11:30', 'in_progress', 25, 6100],
      [4, 1, 1, 1, '08:00', 1, '16:00', 'planned', 110, 18500],
      [6, 5, 3, 1, '09:00', 1, '14:00', 'planned', 48, 10200],
      [9, 4, 5, -2, '06:00', -2, '14:00', 'done', 95, 16400],
      [8, 3, 4, -1, '12:00', -1, '17:00', 'done', 33, 7600]
    ];
    trips.forEach(function (t, i) {
      db.run(
        'INSERT INTO trips (number, request_id, driver_id, vehicle_id, planned_start, planned_end, actual_start, actual_end, distance_km, cost_rub, status) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
        ['Р-' + year + '-' + String(i + 1).padStart(4, '0'), t[0], t[1], t[2],
          dateTimeStr(t[3], t[4]), dateTimeStr(t[5], t[6]),
          t[7] === 'planned' ? null : dateTimeStr(t[3], t[4]),
          t[7] === 'done' ? dateTimeStr(t[5], t[6]) : null,
          t[8], t[9], t[7]]
      );
    });

    db.run("INSERT INTO trip_status_history (trip_id, status, changed_at, comment) VALUES (1,'planned',?,'Рейс запланирован'), (2,'planned',?,'Рейс запланирован'), (2,'in_progress',?,'Водитель вышел на линию'), (3,'planned',?,'Рейс запланирован'), (3,'done',?,'Рейс завершён'), (4,'planned',?,'Рейс запланирован'), (4,'in_progress',?,'Водитель вышел на линию'), (5,'planned',?,'Рейс запланирован'), (6,'planned',?,'Рейс запланирован'), (7,'done',?,'Рейс завершён'), (8,'done',?,'Рейс завершён')",
      [dateTimeStr(0, '08:00'), dateTimeStr(0, '07:40'), dateTimeStr(0, '08:05'),
        dateTimeStr(-1, '09:30'), dateTimeStr(-1, '14:40'), dateTimeStr(0, '07:00'),
        dateTimeStr(0, '07:35'), dateTimeStr(1, '10:00'), dateTimeStr(1, '10:00'),
        dateTimeStr(-2, '13:50'), dateTimeStr(-1, '16:50')]);
  }

  async function init() {
    var bin = Uint8Array.from(atob(window.SQL_WASM_BASE64), function (c) { return c.charCodeAt(0); });
    SQL = await initSqlJs({ wasmBinary: bin });
    var saved = null;
    try { saved = localStorage.getItem(STORAGE_KEY); } catch (e) { saved = null; }
    if (saved) {
      db = new SQL.Database(toBytes(saved));
      db.run('PRAGMA foreign_keys = ON;');
    } else {
      db = new SQL.Database();
      db.run(SCHEMA);
      seed();
      persist();
    }
  }

  function reset() {
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
    location.reload();
  }

  function download() {
    var bytes = db.export();
    var blob = new Blob([bytes], { type: 'application/x-sqlite3' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'arm_dispatcher.sqlite';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }

  return {
    init: init,
    q: q,
    one: one,
    run: run,
    insert: insert,
    persist: persist,
    reset: reset,
    download: download,
    dateStr: dateStr,
    dateTimeStr: dateTimeStr,
    todayStr: todayStr
  };
})();
