/**
 * Sensor Store — local / self-hosted server
 * (On Vercel the /api/*.js serverless functions are used instead.)
 *
 * Zero-dependency Node.js server (Node >= 18):
 * - Serves the static site (index.html) and the admin dashboard (admin.html)
 * - Delegates /api/* to the shared handlers in lib/handlers.js
 * - Image uploads to ./uploads
 */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');

const { handleApi } = require('./lib/handlers');
const store = require('./lib/store');

const ROOT = __dirname;
const UPLOADS_DIR = path.join(ROOT, 'uploads');
const PORT = Number(process.env.PORT) || 3000;
const MAX_BODY = 25 * 1024 * 1024; // 25 MB (uploads)

function json(res, code, obj) {
    res.writeHead(code, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store'
    });
    res.end(JSON.stringify(obj));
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

const BLOCKED_SEGMENTS = new Set(['data', 'node_modules', '.git', 'lib', 'api', '.testing']);
const BLOCKED_FILES = new Set(['server.js', 'package.json', 'package-lock.json', 'seed.json', 'vercel.json']);

function serveStatic(req, res, urlPath) {
    let rel = decodeURIComponent(urlPath.split('?')[0]);
    if (rel === '/') rel = '/index.html';
    if (rel === '/admin') rel = '/admin.html';
    const norm = path.normalize(rel).replace(/^(\.\.[/\\])+/, '');
    const full = path.join(ROOT, norm);
    if (!full.startsWith(ROOT)) return notFound(res);

    const segments = norm.split(/[/\\]/).filter(Boolean);
    for (const seg of segments) {
        if (BLOCKED_SEGMENTS.has(seg) || seg.startsWith('.')) return forbidden(res);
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

// ---------------------------------------------------------------- server

const server = http.createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    const url = req.url || '/';
    const pathname = url.split('?')[0];
    const query = {};
    const qs = url.split('?')[1];
    if (qs) new URLSearchParams(qs).forEach((v, k) => { query[k] = v; });

    try {
        if (pathname.startsWith('/api/')) {
            const body = (req.method === 'GET' || req.method === 'HEAD') ? {} : await readJson(req);
            const result = await handleApi({
                method: req.method,
                pathname,
                query,
                body,
                authHeader: req.headers['authorization'],
                ip: req.socket.remoteAddress || 'unknown'
            });
            return json(res, result.status, result.json);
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

store.ensureDb().then(() => {
    server.listen(PORT, '0.0.0.0', () => {
        console.log('🚪 Sensor store server running on http://0.0.0.0:' + PORT);
        console.log('   Public site : http://localhost:' + PORT + '/');
        console.log('   Admin panel : http://localhost:' + PORT + '/admin.html');
    });
}).catch((e) => {
    console.error('Failed to init storage:', e.message);
    process.exit(1);
});
