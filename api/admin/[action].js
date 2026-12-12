'use strict';
/**
 * All admin endpoints in ONE serverless function:
 *   /api/admin/state | product | category | content | testimonials |
 *   message | settings | password | upload | export | import
 * Item ids are passed as query params: /api/admin/product?id=SD-2200
 */
const { handleApi } = require('../../lib/handlers');
module.exports = async (req, res) => {
    try {
        let body = req.body;
        if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
        const query = Object.assign({}, req.query || {});
        const action = query.action;
        delete query.action;
        const result = await handleApi({
            method: req.method,
            pathname: '/api/admin/' + (action || ''),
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
