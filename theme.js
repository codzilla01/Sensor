/* Theme preference is applied before paint and shared by both navigation buttons. */
(function () {
    'use strict';
    const root = document.documentElement;
    const key = 'sensor-theme';
    const system = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
    let preference = null;
    try {
        const saved = localStorage.getItem(key);
        if (saved === 'dark' || saved === 'light') preference = saved;
    } catch (e) { /* The theme still works for this visit without storage. */ }

    function updateButtons() {
        const dark = root.dataset.theme === 'dark';
        const english = root.lang === 'en';
        const label = english
            ? (dark ? 'Switch to light mode' : 'Switch to dark mode')
            : (dark ? 'تفعيل الوضع الفاتح' : 'تفعيل الوضع الليلي');
        document.querySelectorAll('.theme-toggle').forEach(function (button) {
            button.setAttribute('aria-label', label);
            button.setAttribute('title', label);
            button.setAttribute('aria-pressed', String(dark));
            const icon = button.querySelector('.theme-icon');
            if (icon) icon.textContent = dark ? '☀' : '☾';
        });
    }

    function applyTheme() {
        root.dataset.theme = preference || (system && system.matches ? 'dark' : 'light');
        updateButtons();
    }

    applyTheme();
    document.addEventListener('DOMContentLoaded', function () {
        document.querySelectorAll('.theme-toggle').forEach(function (button) {
            button.addEventListener('click', function () {
                preference = root.dataset.theme === 'dark' ? 'light' : 'dark';
                try { localStorage.setItem(key, preference); } catch (e) { /* optional */ }
                applyTheme();
            });
        });
        updateButtons();
        if (window.MutationObserver) new MutationObserver(updateButtons).observe(root, { attributes: true, attributeFilter: ['lang'] });
    });
    if (system) {
        const followSystem = function () { if (!preference) applyTheme(); };
        if (system.addEventListener) system.addEventListener('change', followSystem);
        else if (system.addListener) system.addListener(followSystem);
    }
})();
