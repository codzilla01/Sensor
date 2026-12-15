/* ------------------------------------------------------------------
   admin-local.js — وضع localStorage للوحة التحكم
   يعمل تلقائياً عند غياب الـ API (النشر الثابت على Vercel):
   يكتشف انقطاع /api/content ثم يوجّه كل نداءات /api/* إلى تخزين المتصفح
   مع بذر البيانات من /data/seed.json. في بيئة السيرفر (node server.js)
   يكتشف الـ API ويعمل الملف شفافاً تماماً (بدون أي تدخل).
------------------------------------------------------------------ */
(function () {
    'use strict';
    if (typeof window === 'undefined' || !window.fetch) return;

    const _fetch = window.fetch.bind(window);
    const DB_KEY = 'sensor-local-db';
    const PW_KEY = 'sensor-local-pw';
    const TOKEN = 'sensor-local-token';
    const DEFAULT_PW = 'sensor2026';

    let mode = 'unknown'; // 'server' | 'local'
    let db = null;

    /* ---------------- helpers ---------------- */
    function json(status, data) {
        return { ok: status < 400, status: status, json: async function () { return data; } };
    }
    function save() {
        try { localStorage.setItem(DB_KEY, JSON.stringify(db)); } catch (e) { /* quota */ }
    }
    async function ensureDb() {
        if (db) return;
        try {
            const saved = localStorage.getItem(DB_KEY);
            if (saved) { db = JSON.parse(saved); return; }
        } catch (e) { /* corrupted */ }
        try {
            const res = await _fetch('/data/seed.json');
            db = await res.json();
        } catch (e) {
            db = { version: 1, settings: {}, i18n: { ar: {}, en: {} }, categories: [], products: [], testimonials: [], messages: [] };
        }
        db.messages = db.messages || [];
        save();
    }
    function authed(opts) {
        const h = (opts && opts.headers) || {};
        const a = h['Authorization'] || h['authorization'] || '';
        return a === 'Bearer ' + TOKEN;
    }
    function publicSettings() {
        const s = db.settings || {};
        return {
            whatsapp: s.whatsapp || '', phone: s.phone || '', email: s.email || '',
            facebook: s.facebook || '', addressAr: s.addressAr || '', addressEn: s.addressEn || ''
        };
    }
    function find(list, id) { for (let i = 0; i < list.length; i++) if (list[i].id === id) return i; return -1; }

    /* ---------------- router ---------------- */
    async function handle(u, opts) {
        await ensureDb();
        const method = (opts.method || 'GET').toUpperCase();
        const url = new URL(u, 'http://local');
        const path = url.pathname;
        const qid = url.searchParams.get('id') || '';
        let body = {};
        try { body = opts.body ? JSON.parse(opts.body) : {}; } catch (e) { /* empty */ }

        // public content
        if (method === 'GET' && path === '/api/content') {
            return json(200, {
                settings: publicSettings(),
                i18n: db.i18n || { ar: {}, en: {} },
                categories: db.categories || [],
                products: (db.products || []).filter((p) => p.active !== false),
                testimonials: db.testimonials || []
            });
        }

        // login
        if (method === 'POST' && path === '/api/login') {
            const pw = localStorage.getItem(PW_KEY) || DEFAULT_PW;
            if (String(body.password || '') !== pw) return json(401, { error: 'wrong password' });
            return json(200, { token: TOKEN, expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000 });
        }

        // public message (same-browser inbox)
        if (method === 'POST' && path === '/api/messages') {
            const name = String(body.name || '').trim(), phone = String(body.phone || '').trim(), message = String(body.message || '').trim();
            if (!name || !phone || !message) return json(400, { error: 'name, phone and message are required' });
            db.messages.unshift({
                id: 'm' + Date.now() + Math.floor(Math.random() * 1000),
                name: name.slice(0, 120), phone: phone.slice(0, 40),
                service: String(body.service || '').slice(0, 120), message: message.slice(0, 2000),
                product: String(body.product || '').slice(0, 200), source: String(body.source || 'form').slice(0, 40),
                status: 'new', createdAt: new Date().toISOString()
            });
            save();
            return json(201, { ok: true, id: db.messages[0].id });
        }

        // ---- admin (auth required) ----
        const isAdmin = path.indexOf('/api/admin/') === 0;
        const isMsgOp = path === '/api/messages' && qid && (method === 'PUT' || method === 'DELETE');
        if (isAdmin || isMsgOp) {
            if (!authed(opts)) return json(401, { error: 'unauthorized' });

            // state / export
            if (method === 'GET' && path === '/api/admin/state') {
                if (url.searchParams.get('export')) {
                    return json(200, {
                        exportedAt: new Date().toISOString(), settings: db.settings || {}, i18n: db.i18n || { ar: {}, en: {} },
                        categories: db.categories || [], products: db.products || [],
                        testimonials: db.testimonials || [], messages: db.messages || []
                    });
                }
                return json(200, {
                    settings: publicSettings(), i18n: db.i18n || { ar: {}, en: {} },
                    categories: db.categories || [], products: db.products || [],
                    testimonials: db.testimonials || [], messages: db.messages || [], storage: 'local'
                });
            }

            // import
            if (method === 'POST' && path === '/api/admin/settings' && url.searchParams.get('action') === 'import') {
                ['settings', 'i18n', 'categories', 'products', 'testimonials', 'messages'].forEach(function (k) {
                    if (body[k] !== undefined) db[k] = body[k];
                });
                save();
                return json(200, { ok: true });
            }

            // password change
            if (method === 'POST' && path === '/api/admin/settings' && url.searchParams.get('action') === 'password') {
                const cur = localStorage.getItem(PW_KEY) || DEFAULT_PW;
                if (String(body.current || '') !== cur) return json(400, { error: 'wrong current password' });
                if (!body.next || String(body.next).length < 6) return json(400, { error: 'weak password' });
                localStorage.setItem(PW_KEY, String(body.next));
                return json(200, { ok: true });
            }

            // upload → data URL مضمّن
            if (method === 'POST' && path === '/api/admin/settings' && url.searchParams.get('action') === 'upload') {
                if (!body.dataUrl) return json(400, { error: 'missing dataUrl' });
                return json(201, { ok: true, url: String(body.dataUrl) });
            }

            // settings update
            if (method === 'PUT' && path === '/api/admin/settings') {
                db.settings = Object.assign({}, db.settings || {}, body);
                save();
                return json(200, { ok: true });
            }

            // content / testimonials
            if (method === 'PUT' && path === '/api/admin/content') {
                if (url.searchParams.get('section') === 'testimonials') {
                    db.testimonials = body.testimonials || [];
                } else if (body.i18n !== undefined) {
                    db.i18n = body.i18n;
                } else {
                    ['settings', 'categories', 'products', 'testimonials'].forEach(function (k) {
                        if (body[k] !== undefined) db[k] = body[k];
                    });
                }
                save();
                return json(200, { ok: true });
            }

            // products CRUD
            if (path === '/api/admin/product' || path === '/api/admin/products') {
                const id = qid || String(body.id || '');
                db.products = db.products || [];
                if (method === 'POST') {
                    if (!body.id) return json(400, { error: 'id required' });
                    if (find(db.products, body.id) >= 0) return json(409, { error: 'duplicate id' });
                    db.products.push(body); save();
                    return json(200, { ok: true, product: body });
                }
                const idx = find(db.products, id);
                if (idx < 0) return json(404, { error: 'product not found' });
                if (method === 'PUT') { db.products[idx] = Object.assign({}, db.products[idx], body, { id: id }); save(); return json(200, { ok: true, product: db.products[idx] }); }
                if (method === 'DELETE') { db.products.splice(idx, 1); save(); return json(200, { ok: true }); }
            }

            // categories CRUD
            if (path === '/api/admin/category' || path === '/api/admin/categories') {
                const id = qid || String(body.id || '');
                db.categories = db.categories || [];
                if (method === 'POST') {
                    if (!body.id) return json(400, { error: 'id required' });
                    if (find(db.categories, body.id) >= 0) return json(409, { error: 'duplicate id' });
                    db.categories.push(body); save();
                    return json(200, { ok: true, category: body });
                }
                const idx = find(db.categories, id);
                if (idx < 0) return json(404, { error: 'category not found' });
                if (method === 'PUT') { db.categories[idx] = Object.assign({}, db.categories[idx], body, { id: id }); save(); return json(200, { ok: true, category: db.categories[idx] }); }
                if (method === 'DELETE') { db.categories.splice(idx, 1); save(); return json(200, { ok: true }); }
            }

            // messages ops (admin)
            if (isMsgOp) {
                db.messages = db.messages || [];
                const idx = find(db.messages, qid);
                if (idx < 0) return json(404, { error: 'message not found' });
                if (method === 'PUT') { db.messages[idx] = Object.assign({}, db.messages[idx], body); save(); return json(200, { ok: true, message: db.messages[idx] }); }
                if (method === 'DELETE') { db.messages.splice(idx, 1); save(); return json(200, { ok: true }); }
            }

            return json(404, { error: 'unknown endpoint' });
        }

        return json(404, { error: 'unknown endpoint' });
    }

    /* ---------------- detection + fetch patch ---------------- */
    const ready = (async function () {
        try {
            const res = await _fetch('/api/content', { headers: { 'Accept': 'application/json' } });
            const ct = (res.headers && res.headers.get && res.headers.get('content-type')) || '';
            if (res.ok && ct.indexOf('application/json') >= 0) { mode = 'server'; return; }
        } catch (e) { /* no server */ }
        mode = 'local';
        try {
            await ensureDb();
            document.addEventListener('DOMContentLoaded', function () {
                const bar = document.createElement('div');
                bar.id = 'local-mode-bar';
                bar.textContent = '⚙️ وضع محلي — البيانات محفوظة في هذا المتصفح (Vercel بدون API) · التصدير/الاستيراد متاح من الإعدادات';
                bar.style.cssText = 'position:fixed;bottom:0;left:0;right:0;z-index:9999;background:#7c5c00;color:#fff;font:12px/1.8 sans-serif;text-align:center;padding:2px 10px';
                document.body.appendChild(bar);
            });
        } catch (e) { /* ignore */ }
    })();

    window.__sensorAdminMode = function () { return mode; };
    window.fetch = async function (input, init) {
        await ready;
        const u = typeof input === 'string' ? input : (input && input.url) || '';
        if (mode === 'local' && u.indexOf('/api/') === 0) {
            return handle(u, init || {});
        }
        return _fetch(input, init);
    };
})();
