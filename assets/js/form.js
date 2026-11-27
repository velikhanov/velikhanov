"use strict";

(function() {
    let myTimer;
    const form = document.getElementById("contact_form");
    if (!form) return;

    const startedAtInput = document.getElementById("started_at");
    if (startedAtInput) startedAtInput.value = Date.now();

    // --- Turnstile: render explicitly so it matches the site's theme, ---
    // --- and re-render (theme can't be changed on an existing widget) ---
    // --- when the user toggles dark/light mode, unless the challenge  ---
    // --- is already solved (re-rendering would throw the token away). ---
    const turnstileEl = document.getElementById("turnstile-widget");
    let turnstileWidgetId = null;

    const currentSiteTheme = () => document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';

    const renderTurnstile = () => {
        if (!turnstileEl || typeof turnstile === 'undefined') return;
        if (turnstileWidgetId !== null) turnstile.remove(turnstileWidgetId);
        turnstileWidgetId = turnstile.render(turnstileEl, {
            sitekey: turnstileEl.dataset.sitekey,
            theme: currentSiteTheme(),
            size: 'flexible'
        });
    };

    window.onTurnstileLoad = renderTurnstile;

    if (turnstileEl) {
        new MutationObserver(() => {
            const solved = typeof turnstile !== 'undefined' && turnstileWidgetId !== null && turnstile.getResponse(turnstileWidgetId);
            if (!solved) renderTurnstile();
        })
            .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    }

    const MESSAGES = {
        success: "The request has been successfully sent!",
        error: "An error occurred. Please try again later!",
        invalid: "Check the correctness of the data you entered!",
        captcha: "Please complete the verification challenge!",
        sending: "Sending..."
    };

    const validateInput = (input) => {
        const name = input.getAttribute('name');
        const value = input.value.trim();
        let isValid = true;

        if (name === 'email') {
            isValid = value.length >= 5 && value.length <= 80 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
        } else if (name === 'message') {
            isValid = value.length >= 2;
        } else if (name === 'subject') {
            isValid = value.length <= 100; // optional
        } else {
            isValid = value.length >= 1 && value.length <= 100;
        }

        if (!isValid) input.classList.add("error");
        else input.classList.remove("error");
        return isValid;
    };

    const FORM_FIELDS_SELECTOR = 'input[name="name"], input[name="email"], input[name="subject"], textarea[name="message"]';

    form.querySelectorAll(FORM_FIELDS_SELECTOR).forEach(input => {
        input.addEventListener('input', () => validateInput(input));
    });

    const showToast = (message, type) => {
        const toast = document.querySelector(".toast");
        clearTimeout(myTimer);
        toast.textContent = message;
        toast.className = `toast toast--${type} toast--visible`;
        myTimer = setTimeout(() => {
            toast.classList.remove("toast--visible");
        }, 3000);
    };

    form.addEventListener("submit", function (e) {
        e.preventDefault();

        const honeypot = form.querySelector("#website_hp").value;
        if (honeypot) {
            showToast(MESSAGES.success, 'success');
            form.reset();
            return;
        }

        const submitBtn = form.querySelector(".submit-btn");

        let isFormValid = true;
        form.querySelectorAll(FORM_FIELDS_SELECTOR).forEach(input => {
            if (!validateInput(input)) isFormValid = false;
        });

        if (!isFormValid) {
            showToast(MESSAGES.invalid, 'error');
            return;
        }

        const token = (typeof turnstile !== 'undefined' && turnstileWidgetId !== null) ? turnstile.getResponse(turnstileWidgetId) : '';
        if (turnstileEl && !token) { // no widget on local, see contact.php
            showToast(MESSAGES.captcha, 'error');
            return;
        }

        submitBtn.disabled = true;
        const btnTextSpan = submitBtn.querySelector(".btn-send-text");
        const originalBtnText = btnTextSpan.innerText;
        btnTextSpan.innerText = MESSAGES.sending;

        const fieldValue = (name) => form.elements[name].value.trim();
        const formData = {
            name: fieldValue("name"),
            email: fieldValue("email"),
            subject: fieldValue("subject"),
            message: fieldValue("message"),
            website: honeypot,
            startedAt: startedAtInput ? startedAtInput.value : 0,
            token: token
        };

        fetch('/api/contact', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
        })
            .then((res) => {
                if (!res.ok) throw new Error('send failed');
                showToast(MESSAGES.success, 'success');
                form.reset();
                form.querySelectorAll('input, textarea').forEach(i => i.disabled = true);
                submitBtn.disabled = true;
                btnTextSpan.innerText = originalBtnText;
            })
            .catch(() => {
                showToast(MESSAGES.error, 'error');
                submitBtn.disabled = false;
                btnTextSpan.innerText = originalBtnText;
                if (typeof turnstile !== 'undefined' && turnstileWidgetId !== null) turnstile.reset(turnstileWidgetId);
            });
    });
})();
