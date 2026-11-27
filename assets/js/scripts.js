// The saved theme is applied by an inline script in includes/head.php before
// first paint; this file only handles toggling it.
const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    try { localStorage.setItem('theme', theme); } catch (e) { /* storage blocked */ }
}

function storageGet(store, key) {
    try { return store.getItem(key); } catch (e) { return null; }
}

function storageSet(store, key, value) {
    try { store.setItem(key, value); } catch (e) { /* storage blocked */ }
}

function escapeHTML(text) {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// Whole years elapsed since a "YYYY-MM-DD" date. Mirrors years_since() in
// includes/head.php, so a page built a while ago still shows current numbers.
function yearsSince(isoDate) {
    const parts = isoDate.split('-').map(Number);
    const today = new Date();
    let years = today.getFullYear() - parts[0];
    const month = today.getMonth() + 1;
    if (month < parts[1] || (month === parts[1] && today.getDate() < parts[2])) {
        years--;
    }
    return years;
}

function calculateDynamicStats() {
    const aboutText = document.getElementById('about-main-text');
    const ageElement = document.getElementById('my-age');
    const expElement = document.getElementById('my-exp');
    if (!aboutText || !ageElement || !expElement) return;

    const targetAge = yearsSince(ageElement.dataset.since);
    const expYears = Math.max(0, yearsSince(expElement.dataset.since));
    ageElement.textContent = targetAge;
    expElement.textContent = expYears + '+';

    if (reduceMotion || storageGet(sessionStorage, 'statsAnimated')) return;

    // Lock each number's width to its final value so counting up doesn't
    // reflow the justified paragraph on every tick.
    [ageElement, expElement].forEach(el => {
        el.style.width = el.getBoundingClientRect().width + 'px';
        el.textContent = '0';
    });

    const startAnimations = () => {
        // Animate Age
        let currentAge = 0;
        const animateAge = () => {
            currentAge++;
            ageElement.textContent = currentAge;
            if (currentAge < targetAge) {
                let delay = 30;
                if (currentAge >= targetAge - 2) delay = 250;
                setTimeout(animateAge, delay);
            }
        };
        animateAge();

        // Animate Experience
        let currentExp = 0;
        const animateExp = () => {
            currentExp++;
            if (currentExp < expYears) {
                expElement.textContent = currentExp;
                setTimeout(animateExp, 150);
            } else {
                expElement.textContent = expYears + '+';
                storageSet(sessionStorage, 'statsAnimated', '1');
            }
        };
        setTimeout(animateExp, 200);
    };

    // Use IntersectionObserver to trigger only when visible
    const observer = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) {
            startAnimations();
            observer.disconnect(); // Run only once
        }
    }, { threshold: 0.2 });

    observer.observe(aboutText);
}

// Hero typewriter. The name and subtitle are already in the HTML (for search
// engines, screen readers and no-JS visitors); this re-types them on top.
function startTypewriter() {
    const nameElement = document.getElementById('typewriter-name');
    const subtitleElement = document.querySelector('.hero-subtitle');
    if (!nameElement || !subtitleElement || reduceMotion) return;

    const accent = nameElement.querySelector('.text-accent');
    if (!accent) return;
    const firstName = nameElement.firstChild.textContent.trim();
    const lastName = accent.textContent.trim();
    const nameFullHTML = nameElement.innerHTML;
    const subText = subtitleElement.textContent.trim();
    const cursor = '<span class="typewriter-cursor">|</span>';
    const ghost = (text) => `<span class="typewriter-ghost">${escapeHTML(text)}</span>`;

    function typeSubtitle() {
        subtitleElement.style.visibility = 'visible';
        let subIndex = 0;
        const subTimer = setInterval(() => {
            if (subIndex < subText.length) {
                // Hidden "ghost" text keeps the final layout so nothing jumps.
                subtitleElement.innerHTML = escapeHTML(subText.slice(0, subIndex)) + cursor + ghost(subText.slice(subIndex));
                subIndex++;
            } else {
                clearInterval(subTimer);
                subtitleElement.textContent = subText;
            }
        }, 20);
    }

    if (storageGet(sessionStorage, 'boot')) {
        typeSubtitle();
        return;
    }

    subtitleElement.style.visibility = 'hidden';
    const total = firstName.length + lastName.length;
    let charIndex = 0;
    const nameTimer = setInterval(() => {
        if (charIndex < total) {
            if (charIndex < firstName.length) {
                nameElement.innerHTML = escapeHTML(firstName.slice(0, charIndex)) + cursor + ghost(firstName.slice(charIndex)) +
                    `<br><span class="text-accent typewriter-ghost">${escapeHTML(lastName)}</span>`;
            } else {
                const typedLast = charIndex - firstName.length;
                nameElement.innerHTML = escapeHTML(firstName) +
                    `<br><span class="text-accent">${escapeHTML(lastName.slice(0, typedLast))}${cursor}${ghost(lastName.slice(typedLast))}</span>`;
            }
            charIndex++;
        } else {
            clearInterval(nameTimer);
            nameElement.innerHTML = nameFullHTML;
            storageSet(sessionStorage, 'boot', '1');
            typeSubtitle();
        }
    }, 70);
}

document.addEventListener('DOMContentLoaded', () => {
    // 1. Theme Switcher (icons swap via CSS on [data-theme])
    const themeToggle = document.getElementById('theme-toggle');
    if (themeToggle) {
        themeToggle.addEventListener('click', (e) => {
            e.preventDefault();
            const theme = document.documentElement.getAttribute('data-theme');
            setTheme(theme === 'light' ? 'dark' : 'light');
        });
    }

    // 2. Navigation
    const navLinks = document.querySelectorAll('.nav-links a');
    const path = window.location.pathname;
    navLinks.forEach(link => {
        const href = link.getAttribute('href');
        if (href) {
            const cleanHref = href.replace('.php', '').replace('.html', '').replace(/\/$/, '');
            const cleanPath = path.replace('.php', '').replace('.html', '').replace(/\/$/, '');

            if (cleanHref && (cleanPath === cleanHref || cleanPath.endsWith(cleanHref))) {
                link.classList.add('active');
                link.setAttribute('aria-current', 'page');
            }
        }
    });

    // 3. Mobile Menu
    const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
    const navLinksContainer = document.querySelector('.nav-links');
    if (mobileMenuBtn && navLinksContainer) {
        const setMenuOpen = (open) => {
            navLinksContainer.classList.toggle('show', open);
            mobileMenuBtn.classList.toggle('active', open);
            mobileMenuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
        };
        mobileMenuBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            setMenuOpen(!navLinksContainer.classList.contains('show'));
        });
        document.addEventListener('click', (e) => {
            if (!navLinksContainer.contains(e.target) && !mobileMenuBtn.contains(e.target)) {
                setMenuOpen(false);
            }
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && navLinksContainer.classList.contains('show')) {
                setMenuOpen(false);
                mobileMenuBtn.focus();
            }
        });
    }

    // 4. Interactive Background (mouse glow). Only for a real mouse, and moved
    // with a transform so it doesn't restyle the whole page on every move.
    const finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (finePointer && !reduceMotion) {
        const bg = document.createElement('div');
        bg.className = 'interactive-bg';
        document.body.appendChild(bg);
        let mouseX = window.innerWidth / 2;
        let mouseY = window.innerHeight / 2;
        let frameRequested = false;
        const moveGlow = () => {
            bg.style.transform = `translate(${mouseX}px, ${mouseY}px)`;
            frameRequested = false;
        };
        moveGlow();
        window.addEventListener('mousemove', (e) => {
            mouseX = e.clientX;
            mouseY = e.clientY;
            if (!frameRequested) {
                frameRequested = true;
                requestAnimationFrame(moveGlow);
            }
        }, { passive: true });
    }

    // 5. Long tag lists (data-limit="N"): show the first N with a "+X more"
    // chip that reveals the rest. Without JS, every item is shown.
    document.querySelectorAll('.tag-list[data-limit]').forEach(list => {
        const extra = Array.from(list.children).slice(Number(list.dataset.limit));
        if (!extra.length) return;
        extra.forEach(item => { item.hidden = true; });
        const more = document.createElement('li');
        more.className = 'tag-more';
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = `+${extra.length} more`;
        button.addEventListener('click', () => {
            extra.forEach(item => { item.hidden = false; });
            more.remove();
        });
        more.appendChild(button);
        list.appendChild(more);
    });

    // 6. Stats
    calculateDynamicStats();

    // 7. Typewriter
    startTypewriter();
});
