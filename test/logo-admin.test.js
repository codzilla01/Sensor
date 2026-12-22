'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const script = fs.readFileSync(require.resolve('../logo-admin.js'), 'utf8');

function setup() {
    const logoEvents = {}, windowEvents = {}, timers = new Map(), classes = new Set();
    const logo = {
        addEventListener(name, fn) { logoEvents[name] = fn; },
        setAttribute() {},
        classList: { add: c => classes.add(c), remove: c => classes.delete(c) }
    };
    const navigation = [];
    let nextTimer = 0;
    const context = {
        document: { getElementById: () => logo, documentElement: { lang: 'ar' } },
        window: { addEventListener(name, fn) { windowEvents[name] = fn; }, location: { assign: url => navigation.push(url) } },
        setTimeout(fn, duration) { assert.equal(duration, 1200); timers.set(++nextTimer, fn); return nextTimer; },
        clearTimeout(id) { timers.delete(id); }
    };
    vm.runInNewContext(script, context);
    const pointer = { isPrimary: true, pointerType: 'touch', button: 0, pointerId: 1, clientX: 0, clientY: 0 };
    return { logoEvents, windowEvents, timers, classes, navigation, pointer };
}

test('holding the logo opens the admin, a short click does not', () => {
    const { logoEvents, windowEvents, timers, classes, navigation, pointer } = setup();
    logoEvents.pointerdown(pointer);
    assert.ok(classes.has('is-holding'));
    windowEvents.pointerup(pointer);
    logoEvents.click({ detail: 1 });
    assert.equal(timers.size, 0);
    assert.equal(navigation.length, 0);
    logoEvents.pointerdown(pointer);
    [...timers.values()][0]();
    assert.equal(navigation[0], '/admin.html');
    assert.equal(classes.has('is-holding'), false);
});

test('scroll movement and pointer cancellation stop the hold; keyboard works', () => {
    const { logoEvents, windowEvents, timers, navigation, pointer } = setup();
    logoEvents.pointerdown(pointer);
    windowEvents.pointermove({ ...pointer, clientY: 20 });
    assert.equal(timers.size, 0);
    logoEvents.pointerdown(pointer);
    windowEvents.pointercancel(pointer);
    assert.equal(timers.size, 0);
    logoEvents.click({ detail: 0 });
    assert.equal(navigation[0], '/admin.html');
});
