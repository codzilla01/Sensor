'use strict';

// Only copy public assets. In particular, never publish data/, lib/, or uploads/.
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const publicFiles = [
    'index.html', 'admin.html', 'admin.css', 'admin.js',
    'theme.css', 'theme.js', 'logo-admin.js', 'mall.jpg', 'post.jpg', 'sensor_logo.jpg', 'sensor_logo.png'
];

function build(output = path.join(root, 'public')) {
    fs.rmSync(output, { recursive: true, force: true });
    fs.mkdirSync(output, { recursive: true });
    for (const file of publicFiles) {
        fs.copyFileSync(path.join(root, file), path.join(output, file));
    }
    fs.cpSync(path.join(root, 'images'), path.join(output, 'images'), { recursive: true });
}

if (require.main === module) {
    build();
    console.log('Static website built in public/');
}
module.exports = { build, publicFiles };
