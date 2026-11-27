// Background lightning on the <canvas id="canvas"> in includes/header.php.
// Strikes are scheduled with timers; the drawing loop (requestAnimationFrame)
// only runs while a strike is on screen, so an idle page does no work.
(function () {
    'use strict';

    const canvas = document.getElementById('canvas');
    if (!canvas || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = canvas.getContext('2d');
    const MEAN_STRIKE_INTERVAL = 1100; // ms between strikes, on average
    const STEPS_PER_SECOND = 4500;     // how fast a bolt grows, in pixels
    const STRIKE_LIFETIME = 0.75;      // seconds a strike stays on screen...
    const FADE_TIME = 0.5;             // ...the last part of it spent fading out
    const MAX_STRIKES = 3;

    const slots = [];   // offscreen canvases, reused between strikes
    const strikes = [];
    let width = 0;
    let height = 0;
    let dpr = 1;
    let running = false;
    let last = 0;

    function sizeCanvas(c, context) {
        c.width = Math.round(width * dpr);
        c.height = Math.round(height * dpr);
        context.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function resize() {
        const w = window.innerWidth;
        const h = window.innerHeight;
        // Mobile browsers fire resize when the URL bar shows/hides. Ignore
        // those small height-only changes so strikes aren't wiped mid-flash.
        if (w === width && Math.abs(h - height) < 120) return;
        width = w;
        height = h;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        sizeCanvas(canvas, ctx);
        slots.forEach(slot => sizeCanvas(slot.canvas, slot.ctx));
    }

    function getSlot() {
        let slot = slots.find(s => !s.busy);
        if (!slot) {
            if (slots.length >= MAX_STRIKES) return null;
            const c = document.createElement('canvas');
            slot = { canvas: c, ctx: c.getContext('2d'), busy: false };
            sizeCanvas(c, slot.ctx);
            slots.push(slot);
        }
        slot.busy = true;
        slot.ctx.clearRect(0, 0, width, height);
        return slot;
    }

    function addBolt(strike, x, y, length, base) {
        strike.bolts.push({ x, y, length, base, angle: base });
    }

    function spawnStrike() {
        const slot = getSlot();
        if (!slot) return;
        slot.ctx.fillStyle = document.documentElement.dataset.theme === 'light' ? 'rgb(0, 113, 227)' : 'rgb(255, 255, 255)';
        const strike = { slot, age: 0, bolts: [] };
        addBolt(strike,
            Math.floor(Math.random() * (width + 20) - 10),
            Math.floor(5 + Math.random() * (height / 3)),
            Math.floor(height / 2 + Math.random() * (height / 3)),
            3 * Math.PI / 2);
        strikes.push(strike);

        if (!running) {
            running = true;
            last = 0;
            requestAnimationFrame(frame);
        }
    }

    // Strikes arrive at random times (exponential intervals); none are spawned
    // while the tab is hidden.
    function scheduleStrike() {
        const delay = -Math.log(1 - Math.random()) * MEAN_STRIKE_INTERVAL;
        setTimeout(() => {
            if (!document.hidden) spawnStrike();
            scheduleStrike();
        }, delay);
    }

    function growBolt(strike, bolt, steps) {
        const c = strike.slot.ctx;
        while (steps-- > 0 && bolt.length > 0) {
            const px = Math.floor(bolt.x);
            const py = Math.floor(bolt.y);
            bolt.x += Math.cos(bolt.angle);
            bolt.y -= Math.sin(bolt.angle);
            bolt.length--;
            if (px === Math.floor(bolt.x) && py === Math.floor(bolt.y)) continue;

            c.globalAlpha = Math.min(1, bolt.length / 350);
            c.fillRect(px, py, 1, 1);
            bolt.angle = bolt.base + (-Math.PI / 8 + Math.random() * (Math.PI / 4));
            if (Math.random() > 0.98) {
                // Side branch
                addBolt(strike, px, py, bolt.length * (0.3 + 0.4 * Math.random()), bolt.base + (-Math.PI / 6 + Math.random() * (Math.PI / 3)));
            } else if (Math.random() > 0.95) {
                // Change of direction: continue as a new bolt
                addBolt(strike, px, py, bolt.length, bolt.base + (-Math.PI / 6 + Math.random() * (Math.PI / 3)));
                bolt.length = 0;
            }
        }
    }

    function frame(now) {
        // Cap the step so a long pause (e.g. a background tab) doesn't burst.
        const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
        last = now;

        ctx.clearRect(0, 0, width, height);
        const steps = Math.ceil(dt * STEPS_PER_SECOND);
        for (let i = strikes.length - 1; i >= 0; i--) {
            const strike = strikes[i];
            strike.age += dt;
            if (strike.age >= STRIKE_LIFETIME) {
                strike.slot.busy = false;
                strikes.splice(i, 1);
                continue;
            }
            const count = strike.bolts.length; // bolts added this frame start next frame
            for (let b = 0; b < count; b++) growBolt(strike, strike.bolts[b], steps);
            strike.bolts = strike.bolts.filter(bolt => bolt.length > 0);

            ctx.globalAlpha = Math.max(0, Math.min(1, (STRIKE_LIFETIME - strike.age) / FADE_TIME));
            ctx.drawImage(strike.slot.canvas, 0, 0, width, height);
        }
        ctx.globalAlpha = 1;

        if (strikes.length) {
            requestAnimationFrame(frame);
        } else {
            running = false; // canvas was just cleared; idle until the next strike
        }
    }

    window.addEventListener('resize', resize);
    resize();
    scheduleStrike();
})();
