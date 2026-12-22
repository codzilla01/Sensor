'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const auth = require('../lib/auth');
const store = require('../lib/store');
const { handleApi } = require('../lib/handlers');

test('password hashes use scrypt; changing password revokes sessions', () => {
    const db = {};
    auth.setPassword(db, 'a-long-test-password');
    assert.equal(db.auth.algorithm, 'scrypt');
    assert.equal(auth.verifyPassword(db, 'a-long-test-password'), true);
    assert.equal(auth.verifyPassword(db, 'incorrect'), false);
    const token = auth.makeToken(db);
    assert.equal(auth.verifyToken(db, token), true);
    auth.setPassword(db, 'another-long-password');
    assert.equal(auth.verifyToken(db, token), false);
});

test('legacy password is verified for migration', () => {
    const salt = 'test-salt';
    const passwordHash = crypto.createHash('sha256').update(salt + '::old-password').digest('hex');
    assert.equal(auth.verifyPassword({ auth: { salt, passwordHash } }, 'old-password'), true);
});

test('messages are validated, saved and admin state requires authentication', async () => {
    const originalEnsure = store.ensureDb, originalSave = store.saveDb;
    const db = { messages: [], products: [], categories: [] };
    auth.setPassword(db, 'a-long-test-password');
    store.ensureDb = async () => structuredClone(db);
    store.saveDb = async (next) => { Object.assign(db, next); };
    try {
        assert.equal((await handleApi({ method: 'POST', pathname: '/api/messages', body: {} })).status, 400);
        assert.equal((await handleApi({ method: 'GET', pathname: '/api/admin/state' })).status, 401);
        const results = await Promise.all(Array.from({ length: 5 }, (_, i) => handleApi({
            method: 'POST', pathname: '/api/messages', body: { name: 'Customer '+i, phone: '123', message: 'Request' }
        })));
        assert.ok(results.every((r) => r.status === 201));
        assert.equal(db.messages.length, 5);
        const state = await handleApi({ method: 'GET', pathname: '/api/admin/state', authHeader: 'Bearer ' + auth.makeToken(db) });
        assert.equal(state.status, 200);
        assert.equal(state.json.messages.length, 5);
    } finally { store.ensureDb = originalEnsure; store.saveDb = originalSave; }
});
