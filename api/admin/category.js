'use strict';
const handler = require('../../lib/fn');
function vercelHandler(req, res) {
    return handler(req, res);
}
module.exports = vercelHandler;
module.exports.default = vercelHandler;
