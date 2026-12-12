/**
 * Sensor Store — server + REST API + admin backend
 * Zero-dependency Node.js server (Node >= 18)
 *
 * - Serves the static site (index.html) and the admin dashboard (admin.html)
 * - JSON API for products / categories / content / testimonials / messages / settings
 * - Token auth for /api/admin/* routes
 * - Image uploads to ./uploads
 * - Data persisted to ./data/db.json (seeded from ./data/seed.json on first run)
 */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');
const DB_PATH = path.join(DATA_DIR, 'db.json');
const SEED_PATH = path.join(DATA_DIR, 'seed.json');
const UPLOADS_DIR = path.join(ROOT, 'uploads');
const PORT = Number(process.env.PORT) || 3000;
const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days
const MAX_BODY = 25 * 1024 * 1024; // 25 MB (uploads)

// ---------------------------------------------------------------- utilities

function sha256(text) {
    return crypto.createHash('sha256').update(text).digest('hex');
}

function hashPassword(password, salt) {
    return sha256(salt + '::' + password);
}

function json(res, code, obj) {
    const body = JSON.stringify(obj);
    res.writeHead(code, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store'
    });
    res.end(body);
}

function readBody(req, limit = MAX_BODY) {
    return new Promise((resolve, reject) => {
        let size = 0;
        const chunks = [];
        req.on('data', (chunk) => {
            size += chunk.length;
            if (size > limit) {
                reject(new Error('payload too large'));
                req.destroy();
                return;
            }
            chunks.push(chunk);
        });
        req.on('end', () => resolve(Buffer.concat(chunks)));
        req.on('error', reject);
    });
}

async function readJson(req) {
    const buf = await readBody(req);
    if (!buf.length) return {};
    try {
        return JSON.parse(buf.toString('utf-8'));
    } catch (e) {
        throw new Error('invalid JSON body');
    }
}

// ---------------------------------------------------------------- database

function loadDb() {
    if (!fs.existsSync(DB_PATH)) {
        if (!fs.existsSync(SEED_PATH)) {
            console.error('Missing data/seed.json — cannot start.');
            process.exit(1);
        }
        const seed = JSON.parse(fs.readFileSync(SEED_PATH, 'utf-8'));
        const salt = crypto.randomBytes(16).toString('hex');
        const db = Object.assign({}, seed, {
            auth: {
                salt,
                passwordHash: hashPassword(process.env.ADMIN_PASSWORD || 'sensor2026', salt),
                secret: crypto.randomBytes(32).toString('hex')
            },
            messages: [],
            updatedAt: new Date().toISOString()
        });
        saveDb(db);
        console.log('>> First run: database seeded from data/seed.json');
        console.log('>> Admin login password: ' + (process.env.ADMIN_PASSWORD || 'sensor2026') + '  (change it in Dashboard > Settings)');
        return db;
    }
    return JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
}

function saveDb(db) {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    db.updatedAt = new Date().toISOString();
    const tmp = DB_PATH + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
    fs.renameSync(tmp, DB_PATH);
}

const db = loadDb();

// ---------------------------------------------------------------- auth

function makeToken() {
    const exp = Date.now() + TOKEN_TTL_MS;
    const sig = crypto.createHmac('sha256', db.auth.secret).update(String(exp)).digest('hex');
    return exp + '.' + sig;
}

function verifyToken(token) {
    if (!token || typeof token !== 'string') return false;
    const parts = token.split('.');
    if (parts.length !== 2) return false;
    const exp = Number(parts[0]);
    if (!exp || Date.now() > exp) return false;
    const sig = crypto.createHmac('sha256', db.auth.secret).update(String(exp)).digest('hex');
    try {
        return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(parts[1]));
    } catch (e) {
        return false;
    }
}

function getAuth(req) {
    const header = req.headers['authorization'] || '';
    return header.startsWith('Bearer ') ? header.slice(7) : '';
}

function requireAuth(req, res) {
    if (verifyToken(getAuth(req))) return true;
    json(res, 401, { error: 'unauthorized' });
    return false;
}

// naive login rate limiter: 15 attempts per minute per IP
const loginAttempts = new Map();
function loginAllowed(ip) {
    const now = Date.now();
    const list = (loginAttempts.get(ip) || []).filter((t) => now - t < 60000);
    if (list.length >= 15) {
        loginAttempts.set(ip, list);
        return false;
    }
    list.push(now);
    loginAttempts.set(ip, list);
    return true;
}

// ---------------------------------------------------------------- public projection

function publicSettings() {
    const s = db.settings || {};
    return {
        whatsapp: s.whatsapp || '',
        phone: s.phone || '',
        email: s.email || '',
        facebook: s.facebook || '',
        addressAr: s.addressAr || '',
        addressEn: s.addressEn || ''
    };
}

function buildI18n() {
    const out = { ar: Object.assign({}, (db.i18n && db.i18n.ar) || {}), en: Object.assign({}, (db.i18n && db.i18n.en) || {}) };
    const s = db.settings || {};
    if (s.phone) {
        out.ar.contact_phone = s.phone;
        out.en.contact_phone = s.phone.startsWith('+') ? s.phone : '+2' + s.phone.replace(/^0/, '0');
        out.ar.contact_whatsapp = s.phone;
        out.en.contact_whatsapp = out.en.contact_phone;
        out.ar.nav_phone = '<i class="fas fa-phone-alt"></i> ' + s.phone;
        out.en.nav_phone = '<i class="fas fa-phone-alt"></i> ' + s.phone;
    }
    if (s.email) {
        out.ar.contact_email = s.email;
        out.en.contact_email = s.email;
    }
    if (s.addressAr) out.ar.contact_address = s.addressAr;
    if (s.addressEn) out.en.contact_address = s.addressEn;
    return out;
}

function publicContent() {
    return {
        settings: publicSettings(),
        i18n: buildI18n(),
        categories: db.categories || [],
        products: (db.products || []).filter((p) => p.active !== false),
        testimonials: db.testimonials || []
    };
}

// ---------------------------------------------------------------- uploads

function saveUpload(filename, dataUrl) {
    const m = /^data:image\/(png|jpe?g|webp|gif);base64,(.+)$/i.exec(dataUrl || '');
    if (!m) throw new Error('invalid image data');
    const ext = m[1].toLowerCase().replace('jpeg', 'jpg');
    const safe = String(filename || 'image').replace(/[^a-zA-Z0-9._-]/g, '_').slice(-40);
    const name = Date.now() + '-' + safe.replace(/\.[a-zA-Z0-9]+$/, '') + '.' + ext;
    const buf = Buffer.from(m[2], 'base64');
    if (buf.length > 15 * 1024 * 1024) throw new Error('image too large');
    if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    fs.writeFileSync(path.join(UPLOADS_DIR, name), buf);
    return '/uploads/' + name;
}

// ---------------------------------------------------------------- static files

const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
    '.svg': 'image/svg+xml', '.webp': 'image/webp', '.gif': 'image/gif',
    '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8'
};

const BLOCKED_SEGMENTS = new Set(['data', 'node_modules', '.git']);
const BLOCKED_FILES = new Set(['server.js', 'package.json', 'package-lock.json', 'seed.json']);

function serveStatic(req, res, urlPath) {
    let rel = decodeURIComponent(urlPath.split('?')[0]);
    if (rel === '/') rel = '/index.html';
    const norm = path.normalize(rel).replace(/^(\.\.[/\\])+/, '');
    const full = path.join(ROOT, norm);
    if (!full.startsWith(ROOT)) return notFound(res);

    const segments = norm.split(/[/\\]/).filter(Boolean);
    for (const seg of segments) {
        if (BLOCKED_SEGMENTS.has(seg) || seg.startsWith('.')) {
            return forbidden(res);
        }
    }
    const base = segments[segments.length - 1] || '';
    if (BLOCKED_FILES.has(base)) return forbidden(res);

    if (!fs.existsSync(full) || !fs.statSync(full).isFile()) return notFound(res);
    const ext = path.extname(full).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    fs.createReadStream(full).pipe(res);
}

function notFound(res) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
}

function forbidden(res) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
}

// ---------------------------------------------------------------- api router

async function handleApi(req, res, pathname) {
    const method = req.method;
    const ip = req.socket.remoteAddress || 'unknown';

    // ---- public ----
    if (method === 'GET' && pathname === '/api/content') {
        return json(res, 200, publicContent());
    }

    if (method === 'POST' && pathname === '/api/login') {
        if (!loginAllowed(ip)) return json(res, 429, { error: 'too many attempts' });
        const body = await readJson(req);
        const ok = body.password && hashPassword(String(body.password), db.auth.salt) === db.auth.passwordHash;
        if (!ok) return json(res, 401, { error: 'wrong password' });
        return json(res, 200, { token: makeToken(), expiresAt: Date.now() + TOKEN_TTL_MS });
    }

    if (method === 'POST' && pathname === '/api/messages') {
        const body = await readJson(req);
        const name = String(body.name || '').trim();
        const phone = String(body.phone || '').trim();
        const message = String(body.message || '').trim();
        if (!name || !phone || !message) return json(res, 400, { error: 'name, phone and message are required' });
        const msg = {
            id: 'm' + Date.now() + Math.floor(Math.random() * 1000),
            name: name.slice(0, 120),
            phone: phone.slice(0, 40),
            service: String(body.service || '').slice(0, 120),
            message: message.slice(0, 2000),
            product: String(body.product || '').slice(0, 200),
            source: String(body.source || 'form').slice(0, 40),
            status: 'new',
            createdAt: new Date().toISOString()
        };
        db.messages = db.messages || [];
        db.messages.unshift(msg);
        saveDb(db);
        return json(res, 201, { ok: true, id: msg.id });
    }

    // ---- admin (auth required) ----
    if (pathname.startsWith('/api/admin/')) {
        if (!requireAuth(req, res)) return;

        if (method === 'GET' && pathname === '/api/admin/state') {
            const s = db.settings || {};
            return json(res, 200, {
                settings: Object.assign(publicSettings(), {}),
                settingsFull: { email: s.email || '', facebook: s.facebook || '' },
                i18n: { ar: (db.i18n && db.i18n.ar) || {}, en: (db.i18n && db.i18n.en) || {} },
                categories: db.categories || [],
                products: db.products || [],
                testimonials: db.testimonials || [],
                messages: db.messages || []
            });
        }

        // ---- products CRUD ----
        if (pathname === '/api/admin/products' && method === 'POST') {
            const body = await readJson(req);
            if (!body.id || !body.name) return json(res, 400, { error: 'id and name are required' });
            if ((db.products || []).some((p) => p.id === body.id)) return json(res, 409, { error: 'product id already exists' });
            const product = normalizeProduct(body);
            db.products = db.products || [];
            db.products.push(product);
            saveDb(db);
            return json(res, 201, { ok: true, product });
        }

        const prodMatch = /^\/api\/admin\/products\/(.+)$/.exec(pathname);
        if (prodMatch) {
            const id = decodeURIComponent(prodMatch[1]);
            const idx = (db.products || []).findIndex((p) => p.id === id);
            if (idx === -1) return json(res, 404, { error: 'product not found' });
            if (method === 'PUT') {
                const body = await readJson(req);
                db.products[idx] = normalizeProduct(Object.assign({}, db.products[idx], body, { id }));
                saveDb(db);
                return json(res, 200, { ok: true, product: db.products[idx] });
            }
            if (method === 'DELETE') {
                db.products.splice(idx, 1);
                saveDb(db);
                return json(res, 200, { ok: true });
            }
        }

        // ---- categories CRUD ----
        if (pathname === '/api/admin/categories' && method === 'POST') {
            const body = await readJson(req);
            const id = String(body.id || '').trim().toLowerCase().replace(/[^a-z0-9-]/g, '-');
            if (!id) return json(res, 400, { error: 'id is required' });
            if ((db.categories || []).some((c) => c.id === id)) return json(res, 409, { error: 'category id already exists' });
            const cat = { id, label: normalizeBi(body.label) };
            db.categories = db.categories || [];
            db.categories.push(cat);
            saveDb(db);
            return json(res, 201, { ok: true, category: cat });
        }

        const catMatch = /^\/api\/admin\/categories\/(.+)$/.exec(pathname);
        if (catMatch) {
            const id = decodeURIComponent(catMatch[1]);
            const idx = (db.categories || []).findIndex((c) => c.id === id);
            if (idx === -1) return json(res, 404, { error: 'category not found' });
            if (method === 'PUT') {
                const body = await readJson(req);
                db.categories[idx] = { id, label: normalizeBi(body.label || db.categories[idx].label) };
                saveDb(db);
                return json(res, 200, { ok: true, category: db.categories[idx] });
            }
            if (method === 'DELETE') {
                const used = (db.products || []).filter((p) => p.cat === id).length;
                if (used > 0) return json(res, 409, { error: 'category is used by ' + used + ' product(s)' });
                db.categories.splice(idx, 1);
                saveDb(db);
                return json(res, 200, { ok: true });
            }
        }

        // ---- content (i18n overrides) ----
        if (pathname === '/api/admin/content' && method === 'PUT') {
            const body = await readJson(req);
            db.i18n = db.i18n || { ar: {}, en: {} };
            ['ar', 'en'].forEach((lang) => {
                if (body.i18n && body.i18n[lang] && typeof body.i18n[lang] === 'object') {
                    Object.assign(db.i18n[lang], body.i18n[lang]);
                }
            });
            saveDb(db);
            return json(res, 200, { ok: true, i18n: db.i18n });
        }

        // ---- testimonials ----
        if (pathname === '/api/admin/testimonials' && method === 'PUT') {
            const body = await readJson(req);
            if (!Array.isArray(body.testimonials)) return json(res, 400, { error: 'testimonials array required' });
            db.testimonials = body.testimonials.map((t, i) => ({
                id: t.id || 't' + Date.now() + i,
                name: String(t.name || '').slice(0, 120),
                role: normalizeBi(t.role),
                text: normalizeBi(t.text),
                stars: Math.min(5, Math.max(0, Number(t.stars) || 5))
            }));
            saveDb(db);
            return json(res, 200, { ok: true, testimonials: db.testimonials });
        }

        // ---- messages ----
        const msgMatch = /^\/api\/admin\/messages\/(.+)$/.exec(pathname);
        if (msgMatch) {
            const id = decodeURIComponent(msgMatch[1]);
            const idx = (db.messages || []).findIndex((m) => m.id === id);
            if (idx === -1) return json(res, 404, { error: 'message not found' });
            if (method === 'PUT') {
                const body = await readJson(req);
                if (body.status) db.messages[idx].status = body.status === 'read' ? 'read' : 'new';
                saveDb(db);
                return json(res, 200, { ok: true, message: db.messages[idx] });
            }
            if (method === 'DELETE') {
                db.messages.splice(idx, 1);
                saveDb(db);
                return json(res, 200, { ok: true });
            }
        }

        // ---- settings ----
        if (pathname === '/api/admin/settings' && method === 'PUT') {
            const body = await readJson(req);
            db.settings = db.settings || {};
            ['whatsapp', 'phone', 'email', 'facebook'].forEach((k) => {
                if (typeof body[k] === 'string') db.settings[k] = body[k].trim().slice(0, 200);
            });
            if (typeof body.addressAr === 'string') db.settings.addressAr = body.addressAr.trim().slice(0, 300);
            if (typeof body.addressEn === 'string') db.settings.addressEn = body.addressEn.trim().slice(0, 300);
            saveDb(db);
            return json(res, 200, { ok: true, settings: publicSettings() });
        }

        // ---- change password ----
        if (pathname === '/api/admin/password' && method === 'POST') {
            const body = await readJson(req);
            if (hashPassword(String(body.current || ''), db.auth.salt) !== db.auth.passwordHash) {
                return json(res, 400, { error: 'current password is wrong' });
            }
            const next = String(body.next || '');
            if (next.length < 6) return json(res, 400, { error: 'new password must be at least 6 characters' });
            db.auth.salt = crypto.randomBytes(16).toString('hex');
            db.auth.passwordHash = hashPassword(next, db.auth.salt);
            saveDb(db);
            return json(res, 200, { ok: true });
        }

        // ---- upload ----
        if (pathname === '/api/admin/upload' && method === 'POST') {
            const body = await readJson(req);
            try {
                const url = saveUpload(body.filename, body.dataUrl);
                return json(res, 201, { ok: true, url });
            } catch (e) {
                return json(res, 400, { error: e.message });
            }
        }

        return json(res, 404, { error: 'unknown admin endpoint' });
    }

    return json(res, 404, { error: 'unknown endpoint' });
}

function normalizeBi(v) {
    if (typeof v === 'string') return { ar: v, en: v };
    if (v && typeof v === 'object') {
        return { ar: String(v.ar != null ? v.ar : ''), en: String(v.en != null ? v.en : '') };
    }
    return { ar: '', en: '' };
}

function normalizeProduct(body) {
    const specs = {};
    if (body.specs && typeof body.specs === 'object') {
        for (const k of Object.keys(body.specs)) {
            const key = k.replace(/[^a-z0-9_]/gi, '').slice(0, 24);
            if (!key) continue;
            const v = body.specs[k];
            if (v && typeof v === 'object') specs[key] = normalizeBi(v);
            else if (v != null && String(v).trim() !== '') specs[key] = String(v).slice(0, 120);
        }
    }
    return {
        id: String(body.id).trim().slice(0, 40),
        cat: String(body.cat || '').slice(0, 40),
        rank: Number(body.rank) || 999,
        isNew: !!body.isNew,
        featured: !!body.featured,
        active: body.active !== false,
        sectors: Array.isArray(body.sectors) ? body.sectors.map((s) => String(s).slice(0, 30)).slice(0, 10) : [],
        img: String(body.img || '').slice(0, 500),
        name: normalizeBi(body.name),
        tagline: normalizeBi(body.tagline),
        desc: normalizeBi(body.desc),
        specs
    };
}

// ---------------------------------------------------------------- server

const server = http.createServer(async (req, res) => {
    const url = req.url || '/';
    const pathname = url.split('?')[0];

    try {
        if (pathname.startsWith('/api/')) {
            return await handleApi(req, res, pathname);
        }
        if (req.method !== 'GET' && req.method !== 'HEAD') {
            res.writeHead(405, { 'Content-Type': 'text/plain' });
            return res.end('Method not allowed');
        }
        return serveStatic(req, res, pathname);
    } catch (e) {
        console.error('Request error:', e.message);
        if (!res.headersSent) json(res, 500, { error: e.message || 'server error' });
    }
});

server.listen(PORT, '0.0.0.0', () => {
    console.log('🚪 Sensor store server running on http://0.0.0.0:' + PORT);
    console.log('   Public site : http://localhost:' + PORT + '/');
    console.log('   Admin panel : http://localhost:' + PORT + '/admin.html');
});
