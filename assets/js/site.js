// Shared on every page: theme toggle and mobile menu.
// (The initial theme is applied by assets/js/theme-init.js;
// the active nav link is marked server-side in includes/header.php.)
(function () {
    'use strict';

    const root = document.documentElement;

    // --- Theme ---
    // A theme picked with the toggle is saved and always wins. Until then the
    // site follows the OS/browser preference, live.
    const themeToggle = document.getElementById('theme-toggle');
    const prefersLight = window.matchMedia('(prefers-color-scheme: light)');

    const savedTheme = () => {
        try { return localStorage.getItem('theme'); } catch (e) { return null; }
    };

    themeToggle.addEventListener('click', () => {
        const theme = root.dataset.theme === 'light' ? 'dark' : 'light';
        root.dataset.theme = theme;
        try { localStorage.setItem('theme', theme); } catch (e) { /* storage blocked */ }
    });

    prefersLight.addEventListener('change', (e) => {
        if (!savedTheme()) root.dataset.theme = e.matches ? 'light' : 'dark';
    });

    // --- Mobile menu ---
    const menuButton = document.querySelector('.mobile-menu-btn');
    const navLinks = document.getElementById('nav-links');

    const setMenuOpen = (open) => {
        navLinks.classList.toggle('show', open);
        menuButton.classList.toggle('active', open);
        menuButton.setAttribute('aria-expanded', String(open));
    };

    menuButton.addEventListener('click', () => {
        setMenuOpen(!navLinks.classList.contains('show'));
    });

    // Close on a click outside the menu, or on Escape.
    document.addEventListener('click', (e) => {
        if (!navLinks.contains(e.target) && !menuButton.contains(e.target)) setMenuOpen(false);
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && navLinks.classList.contains('show')) {
            setMenuOpen(false);
            menuButton.focus();
        }
    });
})();
