/**
 * Storage layer with three modes:
 *   1. Vercel KV / Upstash (KV_REST_API_URL + KV_REST_API_TOKEN) — cloud persistence
 *   2. Local file (data/db.json) — for `node server.js` and self-hosting
 *   3. Read-only (seed only) — e.g. Vercel without KV: content still serves, writes report READ_ONLY
 */
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
const DB_PATH = path.join(DATA_DIR, 'db.json');
const SEED_PATH = path.join(DATA_DIR, 'seed.json');
const UPLOADS_DIR = path.join(ROOT, 'uploads');
const KV_KEY = 'sensor-store-db';

function kvConfig() {
    const url = process.env.KV_REST_API_URL;
    const token = process.env.KV_REST_API_TOKEN;
    return url && token ? { url: url.replace(/\/$/, ''), token } : null;
}

function fileMode() {
    return !process.env.VERCEL;
}

function readOnlyError() {
    const err = new Error('التخزين السحابي غير مفعّل على هذه الاستضافة — فعّل Vercel KV من إعدادات المشروع (Marketplace ← Upstash) أو استخدم التصدير من لوحة التحكم');
    err.code = 'READ_ONLY';
    return err;
}

async function kvCommand(cmd) {
    const kv = kvConfig();
    const res = await fetch(kv.url, {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + kv.token, 'Content-Type': 'application/json' },
        body: JSON.stringify(cmd)
    });
    const data = await res.json();
    if (data.error) throw new Error(data.error);
    return data.result;
}

function seedDb() {
    if (!fs.existsSync(SEED_PATH)) {
        console.error('Missing data/seed.json');
        process.exit(1);
    }
    const seed = JSON.parse(fs.readFileSync(SEED_PATH, 'utf-8'));
    const auth = require('./auth');
    const db = Object.assign({}, seed, { messages: [] });
    const salt = crypto.randomBytes(16).toString('hex');
    db.auth = {
        salt,
        passwordHash: auth.hashPassword(auth.defaultPassword(), salt),
        secret: crypto.randomBytes(32).toString('hex')
    };
    return db;
}

let memoryDb = null; // fallback cache for read-only instances

async function loadDb() {
    const kv = kvConfig();
    if (kv) {
        const raw = await kvCommand(['GET', KV_KEY]);
        if (raw) return JSON.parse(raw);
        return null;
    }
    if (fileMode()) {
        if (fs.existsSync(DB_PATH)) return JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
        return null;
    }
    return memoryDb;
}

async function saveDb(db) {
    db.updatedAt = new Date().toISOString();
    const kv = kvConfig();
    if (kv) {
        await kvCommand(['SET', KV_KEY, JSON.stringify(db)]);
        return;
    }
    if (fileMode()) {
        if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
        const tmp = DB_PATH + '.tmp';
        fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
        fs.renameSync(tmp, DB_PATH);
        return;
    }
    throw readOnlyError(); // لا تحفظ نسخة الطلب في الذاكرة عند الفشل
}

async function ensureDb() {
    let db = await loadDb();
    if (!db) {
        db = seedDb();
        try {
            await saveDb(db);
            console.log('>> Database seeded from data/seed.json');
            console.log('>> Admin login password: ' + require('./auth').defaultPassword() + ' (change it in Dashboard > Settings)');
        } catch (e) {
            if (e.code !== 'READ_ONLY') throw e;
            memoryDb = db;
        }
    }
    require('./auth').ensureAuth(db);
    memoryDb = db;
    return JSON.parse(JSON.stringify(db)); // نسخة مستقلة لكل طلب — تغييرات الفشل لا تمس الأصل
}

function saveUpload(filename, dataUrl) {
    const m = /^data:image\/(png|jpe?g|webp|gif);base64,(.+)$/i.exec(dataUrl || '');
    if (!m) throw new Error('invalid image data');
    const ext = m[1].toLowerCase().replace('jpeg', 'jpg');
    const safe = String(filename || 'image').replace(/[^a-zA-Z0-9._-]/g, '_').slice(-40);
    const name = Date.now() + '-' + safe.replace(/\.[a-zA-Z0-9]+$/, '') + '.' + ext;
    const buf = Buffer.from(m[2], 'base64');
    if (buf.length > 10 * 1024 * 1024) throw new Error('image too large');
    try {
        if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
        fs.writeFileSync(path.join(UPLOADS_DIR, name), buf);
        return '/uploads/' + name;
    } catch (e) {
        // read-only filesystem (e.g. Vercel): embed the image directly
        return dataUrl;
    }
}

module.exports = {
    kvConfig,
    fileMode,
    readOnlyError,
    loadDb,
    saveDb,
    ensureDb,
    saveUpload,
    seedDb
};
