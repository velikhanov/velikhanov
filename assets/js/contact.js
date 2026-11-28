// Contact form: validation, Cloudflare Turnstile, sending to /api/contact
// (functions/api/contact.js) and the result toast.
(function () {
    'use strict';

    const form = document.getElementById('contact_form');
    if (!form) return;

    const MESSAGES = {
        success: 'The request has been successfully sent!',
        error: 'An error occurred. Please try again later!',
        invalid: 'Check the correctness of the data you entered!',
        captcha: 'Please complete the verification challenge!',
        sending: 'Sending...'
    };

    const fields = ['name', 'email', 'subject', 'message'].map(name => form.elements[name]);
    const messageBox = form.elements.message;
    const submitButton = form.querySelector('.submit-btn');
    const toast = document.querySelector('.toast');
    const startedAt = Date.now(); // the server ignores submissions made too fast (bots)
    let toastTimer;

    // --- Turnstile (absent when browsing locally, see contact.php) ---
    // Rendered explicitly so it matches the site theme. A widget's theme can't
    // be changed, so it's re-rendered when the theme toggles, unless the
    // challenge is already solved (that would throw the token away).
    const turnstileEl = document.getElementById('turnstile-widget');
    let widgetId = null;

    const turnstileReady = () => window.turnstile !== undefined && widgetId !== null;

    const renderTurnstile = () => {
        if (turnstileReady()) window.turnstile.remove(widgetId);
        widgetId = window.turnstile.render(turnstileEl, {
            sitekey: turnstileEl.dataset.sitekey,
            theme: document.documentElement.dataset.theme === 'light' ? 'light' : 'dark',
            size: 'flexible'
        });
    };

    if (turnstileEl) {
        // Called by the Turnstile script (?onload=onTurnstileLoad), which is
        // loaded with defer after this file, so this is always defined first.
        window.onTurnstileLoad = renderTurnstile;
        // Script blocked or unreachable: the placeholder says so (see global.css).
        // This file runs before the deferred Turnstile script, so the listener is in time.
        document.getElementById('turnstile-script').addEventListener('error', () => {
            turnstileEl.dataset.failed = '';
        });
        new MutationObserver(() => {
            if (turnstileReady() && !window.turnstile.getResponse(widgetId)) renderTurnstile();
        }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    }

    // --- Message box: starts one line tall and grows with its content ---
    const fitMessageBox = () => {
        messageBox.style.height = 'auto';
        // scrollHeight excludes the bottom border; add it back (box-sizing: border-box)
        messageBox.style.height = (messageBox.scrollHeight + messageBox.offsetHeight - messageBox.clientHeight) + 'px';
    };
    messageBox.addEventListener('input', fitMessageBox);

    // --- Validation ---
    const validate = (field) => {
        const value = field.value.trim();
        let valid;
        if (field.name === 'email') {
            valid = value.length >= 5 && value.length <= 80 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
        } else if (field.name === 'message') {
            valid = value.length >= 2 && value.length <= 5000;
        } else if (field.name === 'subject') {
            valid = value.length <= 100; // optional
        } else {
            valid = value.length >= 1 && value.length <= 100;
        }
        field.classList.toggle('error', !valid);
        return valid;
    };

    fields.forEach(field => field.addEventListener('input', () => validate(field)));

    const showToast = (message, type) => {
        clearTimeout(toastTimer);
        toast.textContent = message;
        toast.className = `toast toast--${type} toast--visible`;
        toastTimer = setTimeout(() => toast.classList.remove('toast--visible'), 3000);
    };

    // --- Submit ---
    form.addEventListener('submit', (e) => {
        e.preventDefault();

        const honeypot = form.elements.website.value;
        if (honeypot) {
            // Pretend success so bots don't retry
            showToast(MESSAGES.success, 'success');
            form.reset();
            return;
        }

        const allValid = fields.map(validate).every(Boolean);
        if (!allValid) {
            showToast(MESSAGES.invalid, 'error');
            return;
        }

        const token = turnstileReady() ? window.turnstile.getResponse(widgetId) : '';
        if (turnstileEl && !token) {
            showToast(MESSAGES.captcha, 'error');
            return;
        }

        const buttonText = submitButton.textContent;
        submitButton.disabled = true;
        submitButton.textContent = MESSAGES.sending;

        const value = (name) => form.elements[name].value.trim();
        fetch('/api/contact', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: value('name'),
                email: value('email'),
                subject: value('subject'),
                message: value('message'),
                website: honeypot,
                startedAt,
                token
            })
        })
            .then((res) => {
                if (!res.ok) throw new Error('send failed');
                showToast(MESSAGES.success, 'success');
                form.reset();
                fitMessageBox();
                fields.forEach(field => { field.disabled = true; });
                submitButton.textContent = buttonText; // stays disabled: one message per visit
            })
            .catch(() => {
                showToast(MESSAGES.error, 'error');
                submitButton.disabled = false;
                submitButton.textContent = buttonText;
                if (turnstileReady()) window.turnstile.reset(widgetId);
            });
    });
})();
