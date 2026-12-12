'use strict';
module.exports = function vercelHandler(req, res) {
    res.status(200).json({ ok: true, probe: true });
};
module.exports.default = module.exports;
