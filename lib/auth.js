/**
 * Auth helpers — password hashing + stateless admin tokens.
 */
'use strict';

const crypto = require('crypto');

function sha256(text) {
    return crypto.createHash('sha256').update(text).digest('hex');
}

function hashPassword(password, salt) {
    return crypto.scryptSync(password, salt, 64).toString('hex');
}

function defaultPassword() {
    const password = process.env.ADMIN_PASSWORD || '';
    if (password.length < 12) throw new Error('Set ADMIN_PASSWORD to at least 12 characters before initializing the database');
    return password;
}

function tokenSecret(db) {
    if (db && db.auth && db.auth.secret) return db.auth.secret;
    return sha256('sensor-secret::' + (process.env.AUTH_SECRET || defaultPassword()));
}

const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

function makeToken(db) {
    const exp = Date.now() + TOKEN_TTL_MS;
    const sig = crypto.createHmac('sha256', tokenSecret(db)).update(String(exp)).digest('hex');
    return exp + '.' + sig;
}

function verifyToken(db, token) {
    if (!token || typeof token !== 'string') return false;
    const parts = token.split('.');
    if (parts.length !== 2) return false;
    const exp = Number(parts[0]);
    if (!exp || Date.now() > exp) return false;
    const sig = crypto.createHmac('sha256', tokenSecret(db)).update(String(exp)).digest('hex');
    try {
        return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(parts[1]));
    } catch (e) {
        return false;
    }
}

function verifyPassword(db, password) {
    const pw = String(password || '');
    if (db && db.auth && db.auth.passwordHash && db.auth.salt) {
        const actual = db.auth.algorithm === 'scrypt'
            ? hashPassword(pw, db.auth.salt)
            : sha256(db.auth.salt + '::' + pw); // legacy accounts, migrated after login
        const a = Buffer.from(actual, 'hex');
        const b = Buffer.from(db.auth.passwordHash, 'hex');
        return a.length === b.length && crypto.timingSafeEqual(a, b);
    }
    return pw === defaultPassword();
}

function setPassword(db, newPassword) {
    db.auth = db.auth || {};
    db.auth.salt = crypto.randomBytes(16).toString('hex');
    db.auth.passwordHash = hashPassword(newPassword, db.auth.salt);
    db.auth.algorithm = 'scrypt';
    db.auth.secret = crypto.randomBytes(32).toString('hex');
}

function ensureAuth(db) {
    if (db && db.auth && db.auth.secret) return db;
    if (db) {
        db.auth = db.auth || {};
        if (!db.auth.secret) db.auth.secret = crypto.randomBytes(32).toString('hex');
    }
    return db;
}

module.exports = {
    sha256,
    hashPassword,
    defaultPassword,
    makeToken,
    verifyToken,
    verifyPassword,
    setPassword,
    ensureAuth,
    TOKEN_TTL_MS
};
