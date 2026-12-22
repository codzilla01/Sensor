/* The logo provides a shortcut, not authentication: admin routes remain protected. */
(function () {
    'use strict';
    const logo = document.getElementById('admin-logo');
    if (!logo) return;
    const duration = 1200;
    const maxMovement = 12;
    let timer = null;
    let start = null;

    function cancel() {
        if (timer !== null) clearTimeout(timer);
        timer = null;
        start = null;
        logo.classList.remove('is-holding');
    }

    function openAdmin() {
        cancel();
        window.location.assign('/admin.html');
    }

    logo.addEventListener('pointerdown', function (event) {
        if (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return;
        cancel();
        start = { id: event.pointerId, x: event.clientX, y: event.clientY };
        logo.classList.add('is-holding');
        timer = setTimeout(openAdmin, duration);
    });
    window.addEventListener('pointermove', function (event) {
        if (!start || event.pointerId !== start.id) return;
        if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > maxMovement) cancel();
    });
    window.addEventListener('pointerup', function (event) {
        if (start && event.pointerId === start.id) cancel();
    });
    window.addEventListener('pointercancel', function (event) {
        if (start && event.pointerId === start.id) cancel();
    });
    window.addEventListener('blur', cancel);
    logo.addEventListener('contextmenu', function (event) { event.preventDefault(); });
    // Keyboard and assistive-technology activation should not require a hold.
    logo.addEventListener('click', function (event) {
        if (event.detail === 0) openAdmin();
    });

    function updateLabel() {
        const en = document.documentElement.lang === 'en';
        logo.setAttribute('aria-label', en ? 'Admin panel — press and hold the logo' : 'لوحة الإدارة — اضغط مطولاً على الشعار');
        logo.setAttribute('title', en ? 'Press and hold to open the admin panel' : 'اضغط مطولاً لفتح لوحة الإدارة');
    }
    updateLabel();
    if (window.MutationObserver) {
        new MutationObserver(updateLabel).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    }
})();
