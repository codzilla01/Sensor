/**
 * Shared API handlers — used by both server.js (local/self-host) and
 * the Vercel serverless functions in /api.
 *
 * handleApi({ method, pathname, body, authHeader, ip }) -> { status, json }
 */
'use strict';

const auth = require('./auth');
const store = require('./store');

// naive login rate limiter: 15 attempts per minute per key
const loginAttempts = new Map();
function loginAllowed(key) {
    const now = Date.now();
    const list = (loginAttempts.get(key) || []).filter((t) => now - t < 60000);
    if (list.length >= 15) {
        loginAttempts.set(key, list);
        return false;
    }
    list.push(now);
    loginAttempts.set(key, list);
    return true;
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
        img: String(body.img || '').slice(0, 400000),
        name: normalizeBi(body.name),
        tagline: normalizeBi(body.tagline),
        desc: normalizeBi(body.desc),
        specs
    };
}

function publicSettings(db) {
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

function buildI18n(db) {
    const out = {
        ar: Object.assign({}, (db.i18n && db.i18n.ar) || {}),
        en: Object.assign({}, (db.i18n && db.i18n.en) || {})
    };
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

function publicContent(db) {
    return {
        settings: publicSettings(db),
        i18n: buildI18n(db),
        categories: db.categories || [],
        products: (db.products || []).filter((p) => p.active !== false),
        testimonials: db.testimonials || []
    };
}

function ok(status, json) {
    return { status, json };
}

function fail(e) {
    const status = e.code === 'READ_ONLY' ? 503 : 500;
    return { status, json: { error: e.message || 'server error', code: e.code || 'ERROR' } };
}

function authed(authHeader, db) {
    const token = (authHeader || '').startsWith('Bearer ') ? authHeader.slice(7) : '';
    return auth.verifyToken(db, token);
}

async function handleApi({ method, pathname, body, query, authHeader, ip }) {
    try {
        const db = await store.ensureDb();
        body = body || {};
        query = query || {};

        // توحيد الراوتنج: يدعم /api/admin/product?id=X والشكل القديم /api/admin/products/X
        const ACTION_ALIAS = {
            '/api/admin/product': '/api/admin/products',
            '/api/admin/category': '/api/admin/categories',
            '/api/admin/message': '/api/admin/messages'
        };
        if (ACTION_ALIAS[pathname]) pathname = ACTION_ALIAS[pathname];
        const qid = query.id != null ? String(query.id) : '';
        if (qid && (pathname === '/api/admin/products' || pathname === '/api/admin/categories' || pathname === '/api/admin/messages')) {
            pathname = pathname + '/' + encodeURIComponent(qid);
        }

        // مسارات مدمجة (دالة Vercel واحدة لكل مجموعة)
        if (pathname === '/api/messages' && qid && (method === 'PUT' || method === 'DELETE')) {
            pathname = '/api/admin/messages/' + encodeURIComponent(qid);
        }
        if (pathname === '/api/admin/state' && query.export) pathname = '/api/admin/export';
        if (pathname === '/api/admin/content' && query.section === 'testimonials') pathname = '/api/admin/testimonials';
        if (pathname === '/api/admin/settings' && query.action) pathname = '/api/admin/' + String(query.action);

        // ---- public ----
        if (method === 'GET' && pathname === '/api/content') {
            return ok(200, publicContent(db));
        }

        if (method === 'POST' && pathname === '/api/login') {
            if (!loginAllowed(ip || 'unknown')) return ok(429, { error: 'too many attempts' });
            if (!auth.verifyPassword(db, body.password)) return ok(401, { error: 'wrong password' });
            db.auth = db.auth || {};
            if (!db.auth.totpSecret) {
                if (!db.auth.totpPendingSecret) {
                    db.auth.totpPendingSecret = auth.makeTotpSecret();
                    await store.saveDb(db);
                }
                if (!body.code) return ok(200, { setupRequired: true, otpauthUri: auth.totpUri(db.auth.totpPendingSecret) });
                if (!auth.verifyTotp(db.auth.totpPendingSecret, body.code)) return ok(401, { error: 'wrong verification code' });
                db.auth.totpSecret = db.auth.totpPendingSecret;
                delete db.auth.totpPendingSecret;
                await store.saveDb(db);
            } else if (!auth.verifyTotp(db.auth.totpSecret, body.code)) {
                return ok(401, { error: 'wrong verification code' });
            }
            if (db.auth && db.auth.algorithm !== 'scrypt') {
                auth.setPassword(db, String(body.password));
                await store.saveDb(db);
            }
            return ok(200, { token: auth.makeToken(db), expiresAt: Date.now() + auth.TOKEN_TTL_MS });
        }

        if (method === 'POST' && pathname === '/api/messages') {
            const name = String(body.name || '').trim();
            const phone = String(body.phone || '').trim();
            const message = String(body.message || '').trim();
            if (!name || !phone || !message) return ok(400, { error: 'name, phone and message are required' });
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
            await store.saveDb(db);
            return ok(201, { ok: true, id: msg.id });
        }

        // ---- admin (auth required) ----
        if (pathname.startsWith('/api/admin/')) {
            if (!authed(authHeader, db)) return ok(401, { error: 'unauthorized' });

            if (method === 'GET' && pathname === '/api/admin/state') {
                return ok(200, {
                    settings: publicSettings(db),
                    i18n: { ar: (db.i18n && db.i18n.ar) || {}, en: (db.i18n && db.i18n.en) || {} },
                    categories: db.categories || [],
                    products: db.products || [],
                    testimonials: db.testimonials || [],
                    messages: db.messages || [],
                    storage: store.kvConfig() ? 'kv' : (store.fileMode() ? 'file' : 'readonly')
                });
            }

            // export full backup
            if (method === 'GET' && pathname === '/api/admin/export') {
                return ok(200, {
                    exportedAt: new Date().toISOString(),
                    settings: db.settings || {},
                    i18n: db.i18n || { ar: {}, en: {} },
                    categories: db.categories || [],
                    products: db.products || [],
                    testimonials: db.testimonials || [],
                    messages: db.messages || []
                });
            }

            // import full backup
            if (method === 'POST' && pathname === '/api/admin/import') {
                ['settings', 'i18n', 'categories', 'products', 'testimonials', 'messages'].forEach((k) => {
                    if (body[k] !== undefined) db[k] = body[k];
                });
                await store.saveDb(db);
                return ok(200, { ok: true });
            }

            // ---- products CRUD ----
            if (pathname === '/api/admin/products' && method === 'POST') {
                if (!body.id || !body.name) return ok(400, { error: 'id and name are required' });
                if ((db.products || []).some((p) => p.id === body.id)) return ok(409, { error: 'product id already exists' });
                const product = normalizeProduct(body);
                db.products = db.products || [];
                db.products.push(product);
                await store.saveDb(db);
                return ok(201, { ok: true, product });
            }

            const prodMatch = /^\/api\/admin\/products\/(.+)$/.exec(pathname);
            if (prodMatch) {
                const id = decodeURIComponent(prodMatch[1]);
                const idx = (db.products || []).findIndex((p) => p.id === id);
                if (idx === -1) return ok(404, { error: 'product not found' });
                if (method === 'PUT') {
                    db.products[idx] = normalizeProduct(Object.assign({}, db.products[idx], body, { id }));
                    await store.saveDb(db);
                    return ok(200, { ok: true, product: db.products[idx] });
                }
                if (method === 'DELETE') {
                    db.products.splice(idx, 1);
                    await store.saveDb(db);
                    return ok(200, { ok: true });
                }
            }

            // ---- categories CRUD ----
            if (pathname === '/api/admin/categories' && method === 'POST') {
                const id = String(body.id || '').trim().toLowerCase().replace(/[^a-z0-9-]/g, '-');
                if (!id) return ok(400, { error: 'id is required' });
                if ((db.categories || []).some((c) => c.id === id)) return ok(409, { error: 'category id already exists' });
                const cat = { id, label: normalizeBi(body.label) };
                db.categories = db.categories || [];
                db.categories.push(cat);
                await store.saveDb(db);
                return ok(201, { ok: true, category: cat });
            }

            const catMatch = /^\/api\/admin\/categories\/(.+)$/.exec(pathname);
            if (catMatch) {
                const id = decodeURIComponent(catMatch[1]);
                const idx = (db.categories || []).findIndex((c) => c.id === id);
                if (idx === -1) return ok(404, { error: 'category not found' });
                if (method === 'PUT') {
                    db.categories[idx] = { id, label: normalizeBi(body.label || db.categories[idx].label) };
                    await store.saveDb(db);
                    return ok(200, { ok: true, category: db.categories[idx] });
                }
                if (method === 'DELETE') {
                    const used = (db.products || []).filter((p) => p.cat === id).length;
                    if (used > 0) return ok(409, { error: 'category is used by ' + used + ' product(s)' });
                    db.categories.splice(idx, 1);
                    await store.saveDb(db);
                    return ok(200, { ok: true });
                }
            }

            // ---- content (i18n overrides) ----
            if (pathname === '/api/admin/content' && method === 'PUT') {
                db.i18n = db.i18n || { ar: {}, en: {} };
                ['ar', 'en'].forEach((lang) => {
                    if (body.i18n && body.i18n[lang] && typeof body.i18n[lang] === 'object') {
                        Object.assign(db.i18n[lang], body.i18n[lang]);
                    }
                });
                await store.saveDb(db);
                return ok(200, { ok: true, i18n: db.i18n });
            }

            // ---- testimonials ----
            if (pathname === '/api/admin/testimonials' && method === 'PUT') {
                if (!Array.isArray(body.testimonials)) return ok(400, { error: 'testimonials array required' });
                db.testimonials = body.testimonials.map((t, i) => ({
                    id: t.id || 't' + Date.now() + i,
                    name: String(t.name || '').slice(0, 120),
                    role: normalizeBi(t.role),
                    text: normalizeBi(t.text),
                    stars: Math.min(5, Math.max(0, Number(t.stars) || 5))
                }));
                await store.saveDb(db);
                return ok(200, { ok: true, testimonials: db.testimonials });
            }

            // ---- messages ----
            const msgMatch = /^\/api\/admin\/messages\/(.+)$/.exec(pathname);
            if (msgMatch) {
                const id = decodeURIComponent(msgMatch[1]);
                const idx = (db.messages || []).findIndex((m) => m.id === id);
                if (idx === -1) return ok(404, { error: 'message not found' });
                if (method === 'PUT') {
                    if (body.status) db.messages[idx].status = body.status === 'read' ? 'read' : 'new';
                    await store.saveDb(db);
                    return ok(200, { ok: true, message: db.messages[idx] });
                }
                if (method === 'DELETE') {
                    db.messages.splice(idx, 1);
                    await store.saveDb(db);
                    return ok(200, { ok: true });
                }
            }

            // ---- settings ----
            if (pathname === '/api/admin/settings' && method === 'PUT') {
                db.settings = db.settings || {};
                ['whatsapp', 'phone', 'email', 'facebook'].forEach((k) => {
                    if (typeof body[k] === 'string') db.settings[k] = body[k].trim().slice(0, 200);
                });
                if (typeof body.addressAr === 'string') db.settings.addressAr = body.addressAr.trim().slice(0, 300);
                if (typeof body.addressEn === 'string') db.settings.addressEn = body.addressEn.trim().slice(0, 300);
                await store.saveDb(db);
                return ok(200, { ok: true, settings: publicSettings(db) });
            }

            // ---- change password ----
            if (pathname === '/api/admin/password' && method === 'POST') {
                if (!auth.verifyPassword(db, body.current)) return ok(400, { error: 'current password is wrong' });
                const next = String(body.next || '');
                if (next.length < 12) return ok(400, { error: 'new password must be at least 12 characters' });
                auth.setPassword(db, next);
                await store.saveDb(db);
                return ok(200, { ok: true });
            }

            // ---- upload ----
            if (pathname === '/api/admin/upload' && method === 'POST') {
                try {
                    const url = store.saveUpload(body.filename, body.dataUrl);
                    return ok(201, { ok: true, url });
                } catch (e) {
                    return ok(400, { error: e.message });
                }
            }

            return ok(404, { error: 'unknown admin endpoint' });
        }

        return ok(404, { error: 'unknown endpoint' });
    } catch (e) {
        return fail(e);
    }
}

// Serialize local read-modify-write operations within this Node process.
// Distributed KV deployments still require transactional storage.
let localQueue = Promise.resolve();
function dispatchApi(request) {
    if (!store.fileMode() || store.kvConfig()) return handleApi(request);
    const result = localQueue.then(() => handleApi(request));
    localQueue = result.then(() => undefined, () => undefined);
    return result;
}

module.exports = { handleApi: dispatchApi, normalizeBi, normalizeProduct, publicContent };
