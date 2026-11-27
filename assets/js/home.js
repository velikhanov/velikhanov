// Home hero typewriter. The name and subtitle are already in the HTML (for
// search engines, screen readers and no-JS visitors); this re-types them.
// The name types once per session; the subtitle on every visit.
(function () {
    'use strict';

    const name = document.getElementById('typewriter-name');
    const subtitle = document.querySelector('.hero-subtitle');
    if (!name || !subtitle || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    // Prepares `element` for typing and returns a start(delay, onDone) function.
    // Each text node is split into the typed part (a text node) and the rest
    // (a hidden "ghost" span that still takes up space, so nothing moves).
    // Each tick moves one character from the ghost to the typed node.
    function prepareTyping(element) {
        const parts = [];
        const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
            if (walker.currentNode.data.trim()) parts.push({ typed: walker.currentNode });
        }
        parts.forEach(part => {
            part.ghost = document.createElement('span');
            part.ghost.className = 'typewriter-ghost';
            part.ghost.textContent = part.typed.data;
            part.typed.data = '';
            part.typed.after(part.ghost);
        });

        return function start(delay, onDone) {
            const cursor = document.createElement('span');
            cursor.className = 'typewriter-cursor';
            cursor.textContent = '|';
            let index = 0;
            parts[0].ghost.before(cursor);

            const timer = setInterval(() => {
                const part = parts[index];
                const rest = part.ghost.firstChild;
                part.typed.data += rest.data[0];
                rest.data = rest.data.slice(1);
                if (rest.data) return;

                part.ghost.remove();
                index++;
                if (index < parts.length) {
                    parts[index].ghost.before(cursor);
                    return;
                }
                clearInterval(timer);
                cursor.remove();
                if (onDone) onDone();
            }, delay);
        };
    }

    let nameTyped = false;
    try { nameTyped = Boolean(sessionStorage.getItem('heroTyped')); } catch (e) { /* storage blocked */ }

    const typeSubtitle = prepareTyping(subtitle);
    if (nameTyped) {
        typeSubtitle(20);
        return;
    }

    prepareTyping(name)(70, () => {
        try { sessionStorage.setItem('heroTyped', '1'); } catch (e) { /* storage blocked */ }
        typeSubtitle(20);
    });
})();
