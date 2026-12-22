'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const script = fs.readFileSync(require.resolve('../theme.js'), 'utf8');

function setup(saved, systemDark) {
    const storage = new Map(saved ? [['sensor-theme', saved]] : []);
    const buttons = [0, 1].map(() => ({
        attributes: {}, icon: {},
        setAttribute(name, value) { this.attributes[name] = value; },
        querySelector() { return this.icon; },
        addEventListener(name, callback) { this[name] = callback; }
    }));
    const root = { dataset: {}, lang: 'ar' };
    const media = { matches: systemDark, addEventListener(name, fn) { this[name] = fn; } };
    const document = {
        documentElement: root,
        querySelectorAll() { return buttons; },
        addEventListener(name, callback) { this[name] = callback; }
    };
    let onLanguageChange;
    class MutationObserver {
        constructor(callback) { onLanguageChange = callback; }
        observe() {}
    }
    const localStorage = { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) };
    vm.runInNewContext(script, { document, localStorage, MutationObserver, window: { matchMedia: () => media, MutationObserver } });
    document.DOMContentLoaded();
    return { root, buttons, media, storage, onLanguageChange };
}

test('theme follows system until visitor chooses and synchronizes both buttons', () => {
    const { root, buttons, media, storage } = setup(null, true);
    assert.equal(root.dataset.theme, 'dark');
    assert.equal(buttons[0].attributes['aria-pressed'], 'true');
    buttons[1].click();
    assert.equal(root.dataset.theme, 'light');
    assert.equal(storage.get('sensor-theme'), 'light');
    assert.equal(buttons[0].attributes['aria-pressed'], 'false');
    media.matches = true;
    media.change();
    assert.equal(root.dataset.theme, 'light');
});

test('saved preference wins and button label follows language', () => {
    const { root, buttons, onLanguageChange } = setup('dark', false);
    assert.equal(root.dataset.theme, 'dark');
    root.lang = 'en';
    onLanguageChange();
    assert.equal(buttons[0].attributes['aria-label'], 'Switch to light mode');
});
