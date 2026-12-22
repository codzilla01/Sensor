'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { build, publicFiles } = require('../scripts/build');

test('build publishes the site and images but not server code or private data', (t) => {
    const parent = fs.mkdtempSync(path.join(os.tmpdir(), 'sensor-build-'));
    t.after(() => fs.rmSync(parent, { recursive: true, force: true }));
    const output = path.join(parent, 'public');
    fs.mkdirSync(output);
    fs.writeFileSync(path.join(output, 'old-file'), 'old');
    build(output);
    for (const file of publicFiles) assert.ok(fs.existsSync(path.join(output, file)), file);
    assert.ok(fs.existsSync(path.join(output, 'images/products/sd-2200.jpg')));
    for (const file of ['old-file', 'data', 'lib', 'api', 'uploads', 'server.js', '.git']) {
        assert.equal(fs.existsSync(path.join(output, file)), false, file);
    }
});
