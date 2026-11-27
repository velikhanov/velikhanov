// Applies the theme before first paint, so it's loaded in <head> WITHOUT
// defer (deferred scripts run after the page is shown, causing a flash).
// Order: the visitor's saved choice, else the OS/browser preference, else
// dark. The toggle and live OS changes are handled in assets/js/site.js.
(function () {
    'use strict';

    let saved = null;
    try { saved = localStorage.getItem('theme'); } catch (e) { /* storage blocked */ }
    const prefersLight = window.matchMedia('(prefers-color-scheme: light)').matches;
    document.documentElement.dataset.theme = saved || (prefersLight ? 'light' : 'dark');
})();
