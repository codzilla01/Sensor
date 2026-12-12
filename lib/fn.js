'use strict';
/**
 * Shared Vercel serverless function wrapper.
 * Each /api file simply exports this — it dispatches the request
 * to the shared handler core using the real URL pathname.
 */
const { handleApi } = require('./handlers');

module.exports = async (req, res) => {
    try {
        let body = req.body;
        if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
        const url = (req.url || '').split('?')[0];
        const query = Object.assign({}, req.query || {});
        const qs = (req.url || '').split('?')[1];
        if (qs) {
            new URLSearchParams(qs).forEach((v, k) => {
                if (query[k] === undefined) query[k] = v;
            });
        }
        const result = await handleApi({
            method: req.method,
            pathname: url,
            query,
            body: body || {},
            authHeader: req.headers && req.headers.authorization,
            ip: (req.headers && req.headers['x-forwarded-for']) || 'vercel'
        });
        res.status(result.status).json(result.json);
    } catch (e) {
        res.status(500).json({ error: e.message || 'server error' });
    }
};
