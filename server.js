const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const multer = require('multer');

const app = express();
const port = 3000;

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'public/img/')
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + '-' + file.originalname)
    }
});
const upload = multer({ storage: storage });
const db = new sqlite3.Database('./database.db', (err) => {
    if (err) {
        console.error('Database connection error:', err.message);
    } else {
        console.log('Connected to the SQLite database.');
        initDb();
    }
});

function initDb() {
    db.serialize(() => {
        db.run(`CREATE TABLE IF NOT EXISTS projects (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            type TEXT NOT NULL,
            image TEXT NOT NULL,
            price TEXT
        )`);

        db.run(`CREATE TABLE IF NOT EXISTS services (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            price TEXT NOT NULL,
            type TEXT NOT NULL,
            img TEXT NOT NULL,
            desc TEXT
        )`);

        db.get('SELECT COUNT(*) as count FROM projects', (err, row) => {
            if (row && row.count === 0) {
                const stmt = db.prepare('INSERT INTO projects (title, type, image, price) VALUES (?, ?, ?, ?)');
                const products = [
                    ['Брус сосна 150x150x6000 мм', 'material', 'brys.webp', '1 850 ₽'],
                    ['Дрель-шуруповёрт Bosch GSR 180-LI', 'tool', 'drel.jpg', '7 490 ₽'],
                    ['Штукатурка гипсовая Knauf Rotband 30 кг', 'mix', 'shtuk.jpg', '520 ₽'],
                    ['Саморезы по дереву 4.2x75 мм (200 шт)', 'fastener', 'samorez.webp', '340 ₽'],
                    ['Краска Dulux Bindo 7 матовая 9 л', 'paint', 'kraska.webp', '4 200 ₽'],
                    ['Смеситель Grohe BauEdge 23 328 000', 'plumbing', 'smestitel.jpg', '5 890 ₽'],
                    ['Циркулярная пила Makita HS7601', 'tool', 'smest.webp', '9 750 ₽'],
                    ['Перфоратор DeWalt D25133K SDS-plus', 'tool', 'perfor.webp', '8 300 ₽'],
                    ['Цемент М500 Holcim 50 кг', 'mix', 'port.jpg', '610 ₽'],
                    ['Лист ОСП-3 2440x1220x9 мм', 'material', 'plita.jpg', '1 120 ₽'],
                    ['Анкерный болт М10x100 (50 шт)', 'fastener', 'ank.webp', '780 ₽'],
                    ['Лак паркетный Tikkurila Unica Super 2.7 л', 'paint', 'lak.jpg', '3 450 ₽']
                ];
                for (const p of products) {
                    stmt.run(p);
                }
                stmt.finalize();
                console.log('Construction projects seeded.');
            }
        });
        
        db.get('SELECT COUNT(*) as count FROM services', (err, row) => {
            if (row && row.count === 0) {
                const stmt = db.prepare('INSERT INTO services (title, price, type, img, desc) VALUES (?, ?, ?, ?, ?)');
                const servicesData = [
                    ['Доставка', '2 500 ₽', 'manipulator', 'dostavka.avif', 'Оперативная доставка тяжеловесных и крупногабаритных грузов.'],
                    ['Распил материалов', '1 500 ₽', 'saw', 'raspil.webp', 'Профессиональный распил древесины, листовых материалов.']
                ];
                for(const s of servicesData) { stmt.run(s); }
                stmt.finalize();
                console.log('Construction services seeded.');
            }
        });

        db.run(`CREATE TABLE IF NOT EXISTS orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_email TEXT NOT NULL,
            user_name TEXT,
            items_json TEXT NOT NULL,
            total INTEGER NOT NULL,
            address TEXT,
            status TEXT NOT NULL DEFAULT 'Новый',
            created_at TEXT NOT NULL
        )`);

        db.run(`CREATE TABLE IF NOT EXISTS reviews (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            text TEXT NOT NULL,
            date TEXT NOT NULL,
            rating INTEGER NOT NULL DEFAULT 5
        )`);

        db.run('ALTER TABLE reviews ADD COLUMN rating INTEGER NOT NULL DEFAULT 5', (e) => {
            if (e && !String(e.message).toLowerCase().includes('duplicate')) {
                console.warn('reviews.rating migration:', e.message);
            }
            db.get('SELECT COUNT(*) as count FROM reviews', (err2, row) => {
                if (row && row.count === 0) {
                    const stmt = db.prepare('INSERT INTO reviews (name, text, date, rating) VALUES (?, ?, ?, ?)');
                    const seedReviews = [
                        ['ООО "Монолит-Строй"', 'Отличный поставщик. Заказываем пиломатериалы крупным оптом для наших объектов. Всегда точная геометрия, влажность соответствует заявленной. Отдельное спасибо за пунктуальность доставки.', '12.03.2026', 5],
                        ['Михаил С. (Частный мастер)', 'Брал перфоратор и расходники. Цены адекватные, ассортимент радует. Единственный минус - иногда менеджеры долго перезванивают в сезон, но товар всегда качественный.', '05.04.2026', 5],
                        ['ИП Власов А.В.', 'Сотрудничаем более 2 лет. Строй Мир — это гарантия того, что ремонт не встанет из-за отсутствия смесей или профилей. Рекомендуем.', '28.02.2026', 5]
                    ];
                    for (const r of seedReviews) stmt.run(r);
                    stmt.finalize();
                    console.log('Reviews seeded.');
                }
            });
        });

        db.run(`CREATE TABLE IF NOT EXISTS settings (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
        )`);

        db.run(`CREATE TABLE IF NOT EXISTS scrap_records (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_email TEXT NOT NULL,
            metal_type TEXT NOT NULL,
            kg REAL NOT NULL,
            price_per_kg REAL NOT NULL,
            total REAL NOT NULL,
            created_at TEXT NOT NULL
        )`);

        db.get("SELECT COUNT(*) as c FROM settings WHERE key IN ('metal_black','metal_colored')", (err, row) => {
            if (row && row.c < 2) {
                db.serialize(() => {
                    db.run("INSERT OR IGNORE INTO settings (key, value) VALUES ('metal_black', '15')");
                    db.run("INSERT OR IGNORE INTO settings (key, value) VALUES ('metal_colored', '45')");
                });
            }
        });
    });
}

app.use(express.static('public'));
app.use(express.json());

app.get('/api/projects', (req, res) => {
    db.all('SELECT * FROM projects', [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

app.post('/api/projects', upload.single('imageFile'), (req, res) => {
    const { title, type, price } = req.body;
    const image = req.file ? req.file.filename : 'placeholder.png';
    db.run('INSERT INTO projects (title, type, image, price) VALUES (?, ?, ?, ?)', [title, type, image, price], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ id: this.lastID, title, type, image, price });
    });
});

app.delete('/api/projects/:id', (req, res) => {
    db.run('DELETE FROM projects WHERE id = ?', req.params.id, function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ deleted: this.changes });
    });
});

app.get('/api/services', (req, res) => {
    db.all('SELECT * FROM services', [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

app.get('/api/services/:id', (req, res) => {
    db.get('SELECT * FROM services WHERE id = ?', req.params.id, (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        if (!row) return res.status(404).json({ error: 'Not found' });
        res.json(row);
    });
});

app.post('/api/services', upload.single('imageFile'), (req, res) => {
    const { title, price, type, desc } = req.body;
    const img = req.file ? req.file.filename : 'placeholder.png';
    db.run('INSERT INTO services (title, price, type, img, desc) VALUES (?, ?, ?, ?, ?)', [title, price, type, img, desc], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ id: this.lastID, title, price, type, img, desc });
    });
});

app.delete('/api/services/:id', (req, res) => {
    db.run('DELETE FROM services WHERE id = ?', req.params.id, function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ deleted: this.changes });
    });
});

function getSetting(key, fallback, cb) {
    db.get('SELECT value FROM settings WHERE key = ?', [key], (err, row) => {
        if (err) return cb(err, fallback);
        cb(null, row ? row.value : fallback);
    });
}

app.get('/api/metal-prices', (req, res) => {
    getSetting('metal_black', '15', (e1, black) => {
        if (e1) return res.status(500).json({ error: e1.message });
        getSetting('metal_colored', '45', (e2, colored) => {
            if (e2) return res.status(500).json({ error: e2.message });
            res.json({ black: parseFloat(black) || 15, colored: parseFloat(colored) || 45 });
        });
    });
});

app.put('/api/metal-prices', (req, res) => {
    const { black, colored } = req.body || {};
    const b = parseFloat(black);
    const c = parseFloat(colored);
    if (isNaN(b) || isNaN(c) || b < 0 || c < 0) {
        return res.status(400).json({ error: 'Нужны неотрицательные числа black и colored' });
    }
    db.serialize(() => {
        db.run("INSERT OR REPLACE INTO settings (key, value) VALUES ('metal_black', ?)", [String(b)]);
        db.run("INSERT OR REPLACE INTO settings (key, value) VALUES ('metal_colored', ?)", [String(c)], function(err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ black: b, colored: c });
        });
    });
});

app.get('/api/scrap-records', (req, res) => {
    const email = (req.query.email || '').trim();
    if (!email) return res.status(400).json({ error: 'email required' });
    db.all(
        'SELECT id, metal_type, kg, price_per_kg, total, created_at FROM scrap_records WHERE user_email = ? ORDER BY id DESC',
        [email],
        (err, rows) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json(rows);
        }
    );
});

app.post('/api/scrap-records', (req, res) => {
    const { user_email, metal_type, kg, price_per_kg, total } = req.body || {};
    if (!user_email || !metal_type || kg == null || price_per_kg == null || total == null) {
        return res.status(400).json({ error: 'Неполные данные' });
    }
    const created = new Date().toISOString();
    db.run(
        'INSERT INTO scrap_records (user_email, metal_type, kg, price_per_kg, total, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        [String(user_email).trim(), String(metal_type), Number(kg), Number(price_per_kg), Number(total), created],
        function(err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ id: this.lastID, created_at: created });
        }
    );
});

app.post('/api/orders', (req, res) => {
    const { user_email, user_name, items, total, address, status } = req.body || {};
    if (!user_email || !items || total == null) {
        return res.status(400).json({ error: 'Нужны user_email, items, total' });
    }
    const created = new Date().toISOString();
    const st = status && String(status).trim() ? String(status).trim() : 'Новый';
    const itemsJson = typeof items === 'string' ? items : JSON.stringify(items);
    db.run(
        'INSERT INTO orders (user_email, user_name, items_json, total, address, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [String(user_email).trim(), user_name || '', itemsJson, parseInt(total, 10) || 0, address || '', st, created],
        function(err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({
                id: this.lastID,
                user_email,
                user_name,
                items: JSON.parse(itemsJson),
                total: parseInt(total, 10) || 0,
                address: address || '',
                status: st,
                created_at: created
            });
        }
    );
});

app.get('/api/orders', (req, res) => {
    const email = (req.query.email || '').trim();
    if (email) {
        db.all(
            'SELECT * FROM orders WHERE user_email = ? ORDER BY id DESC',
            [email],
            (err, rows) => {
                if (err) return res.status(500).json({ error: err.message });
                const out = rows.map(r => ({
                    ...r,
                    items: JSON.parse(r.items_json || '[]')
                }));
                res.json(out);
            }
        );
    } else {
        db.all('SELECT * FROM orders ORDER BY id DESC', [], (err, rows) => {
            if (err) return res.status(500).json({ error: err.message });
            const out = rows.map(r => ({
                ...r,
                items: JSON.parse(r.items_json || '[]')
            }));
            res.json(out);
        });
    }
});

app.patch('/api/orders/:id', (req, res) => {
    const { status } = req.body || {};
    if (!status) return res.status(400).json({ error: 'status required' });
    db.run('UPDATE orders SET status = ? WHERE id = ?', [String(status), req.params.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        if (this.changes === 0) return res.status(404).json({ error: 'Not found' });
        res.json({ ok: true, id: req.params.id, status });
    });
});

app.delete('/api/orders/:id', (req, res) => {
    db.run('DELETE FROM orders WHERE id = ?', req.params.id, function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ deleted: this.changes });
    });
});

app.get('/api/stats/monthly-sales', (req, res) => {
    db.all(
        `SELECT strftime('%Y-%m', created_at) AS ym,
                SUM(total) AS revenue,
                COUNT(*) AS cnt
         FROM orders
         WHERE status != 'Отменён'
         GROUP BY ym
         ORDER BY ym ASC`,
        [],
        (err, rows) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json(rows || []);
        }
    );
});

app.get('/api/reviews', (req, res) => {
    db.all('SELECT * FROM reviews ORDER BY id DESC', [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

function clampRating(v) {
    const n = parseInt(String(v), 10);
    if (isNaN(n)) return 5;
    return Math.min(5, Math.max(1, n));
}

app.post('/api/reviews', (req, res) => {
    const { name, text, date, rating } = req.body || {};
    if (!name || !text) return res.status(400).json({ error: 'name and text required' });
    const d = date || new Date().toLocaleDateString('ru-RU');
    const r = clampRating(rating);
    db.run('INSERT INTO reviews (name, text, date, rating) VALUES (?, ?, ?, ?)', [String(name).trim(), String(text).trim(), d, r], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ id: this.lastID, name, text, date: d, rating: r });
    });
});

app.put('/api/reviews/:id', (req, res) => {
    const { name, text, date, rating } = req.body || {};
    if (!name || !text) return res.status(400).json({ error: 'name and text required' });
    const r = clampRating(rating);
    const d = date != null && String(date).trim() !== '' ? String(date) : null;
    if (d) {
        db.run('UPDATE reviews SET name = ?, text = ?, date = ?, rating = ? WHERE id = ?', [name, text, d, r, req.params.id], function(err) {
            if (err) return res.status(500).json({ error: err.message });
            if (this.changes === 0) return res.status(404).json({ error: 'Not found' });
            res.json({ ok: true });
        });
    } else {
        db.run('UPDATE reviews SET name = ?, text = ?, rating = ? WHERE id = ?', [name, text, r, req.params.id], function(err) {
            if (err) return res.status(500).json({ error: err.message });
            if (this.changes === 0) return res.status(404).json({ error: 'Not found' });
            res.json({ ok: true });
        });
    }
});

app.delete('/api/reviews/:id', (req, res) => {
    db.run('DELETE FROM reviews WHERE id = ?', req.params.id, function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ deleted: this.changes });
    });
});

app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
});
