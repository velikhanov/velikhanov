// About page: count the age and years of experience up from 0 the first time
// they come into view (once per session). The final numbers are already in
// the HTML; this only animates them.
(function () {
    'use strict';

    const age = document.getElementById('my-age');
    const experience = document.getElementById('my-exp');
    if (!age || !experience) return;

    // Whole years since a "YYYY-MM-DD" date. Mirrors years_since() in
    // includes/functions.php, so a page built a while ago stays current.
    function yearsSince(isoDate) {
        const [year, month, day] = isoDate.split('-').map(Number);
        const today = new Date();
        let years = today.getFullYear() - year;
        const thisMonth = today.getMonth() + 1;
        if (thisMonth < month || (thisMonth === month && today.getDate() < day)) years--;
        return years;
    }

    const targetAge = yearsSince(age.dataset.since);
    const targetExp = Math.max(0, yearsSince(experience.dataset.since));
    age.textContent = targetAge;
    experience.textContent = targetExp + '+';

    let animated = false;
    try { animated = Boolean(sessionStorage.getItem('statsAnimated')); } catch (e) { /* storage blocked */ }
    if (animated || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    // Fix each number's width at its final value (measured once, here) so
    // counting up doesn't reflow the paragraph on every tick.
    [age, experience].forEach(el => {
        el.style.width = el.getBoundingClientRect().width + 'px';
        el.textContent = '0';
    });

    function countUp() {
        let currentAge = 0;
        const stepAge = () => {
            currentAge++;
            age.textContent = currentAge;
            // Fast, then slowing down for the last two numbers
            if (currentAge < targetAge) setTimeout(stepAge, currentAge >= targetAge - 2 ? 250 : 30);
        };
        stepAge();

        let currentExp = 0;
        const stepExp = () => {
            currentExp++;
            if (currentExp < targetExp) {
                experience.textContent = currentExp;
                setTimeout(stepExp, 150);
            } else {
                experience.textContent = targetExp + '+';
                try { sessionStorage.setItem('statsAnimated', '1'); } catch (e) { /* storage blocked */ }
            }
        };
        setTimeout(stepExp, 200);
    }

    const observer = new IntersectionObserver((entries) => {
        if (!entries[0].isIntersecting) return;
        observer.disconnect();
        countUp();
    }, { threshold: 0.2 });
    observer.observe(age.parentElement);
})();
