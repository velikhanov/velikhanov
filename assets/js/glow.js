// Soft glow that follows the mouse. The element is in includes/header.php and
// CSS only shows it for a real mouse (and not with reduced motion); this just
// moves it, at most once per frame, with a transform (no layout or repaint).
(function () {
    'use strict';

    const glow = document.querySelector('.interactive-bg');
    if (!glow || getComputedStyle(glow).display === 'none') return;

    let x = window.innerWidth / 2;
    let y = window.innerHeight / 2;
    let frame = 0;

    const move = () => {
        glow.style.transform = `translate(${x}px, ${y}px)`;
        frame = 0;
    };

    window.addEventListener('mousemove', (e) => {
        x = e.clientX;
        y = e.clientY;
        if (!frame) frame = requestAnimationFrame(move);
    }, { passive: true });

    move();
})();
