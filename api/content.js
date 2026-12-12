'use strict';
const { handleApi } = require('../lib/handlers');
module.exports = async (req, res) => {
    try {
        let body = req.body;
        if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
        const result = await handleApi({
            method: req.method,
            pathname: (req.url || '').split('?')[0],
            query: req.query || {},
            body: body || {},
            authHeader: req.headers && req.headers.authorization,
            ip: (req.headers && req.headers['x-forwarded-for']) || 'vercel'
        });
        res.status(result.status).json(result.json);
    } catch (e) {
        res.status(500).json({ error: e.message || 'server error' });
    }
};
