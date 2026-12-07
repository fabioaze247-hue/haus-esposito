(function () {

    "use strict";

    document.addEventListener("DOMContentLoaded", function () {

        const contactForm = document.getElementById("contactForm");
        const formStatus = document.getElementById("formStatus");
        const submitButton = document.getElementById("submitButton");
        const languageSelect = document.getElementById("languageSelect");

        if (!contactForm || !formStatus || !submitButton) {
            return;
        }

        const messages = {
            en: {
                sending: "Sending your message...",
                success: "Your message has been sent successfully! We will get back to you as soon as possible.",
                error: "Something went wrong. Please try again or contact us directly by email.",
                wait: "Please wait a moment before sending another message.",
                button: "Send message"
            },
            nl: {
                sending: "Je bericht wordt verzonden...",
                success: "Je bericht is succesvol verzonden! We nemen zo snel mogelijk contact met je op.",
                error: "Er is iets misgegaan. Probeer het opnieuw of neem rechtstreeks contact met ons op via e-mail.",
                wait: "Wacht even voor je een nieuw bericht verstuurt.",
                button: "Bericht verzenden"
            },
            de: {
                sending: "Deine Nachricht wird gesendet...",
                success: "Deine Nachricht wurde erfolgreich gesendet! Wir werden uns so schnell wie möglich bei dir melden.",
                error: "Etwas ist schiefgelaufen. Bitte versuche es erneut oder kontaktiere uns direkt per E-Mail.",
                wait: "Bitte warte einen Moment, bevor du eine weitere Nachricht sendest.",
                button: "Nachricht senden"
            },
            it: {
                sending: "Il tuo messaggio è in fase di invio...",
                success: "Il tuo messaggio è stato inviato correttamente! Ti risponderemo il prima possibile.",
                error: "Qualcosa è andato storto. Riprova oppure contattaci direttamente via e-mail.",
                wait: "Attendi un momento prima di inviare un altro messaggio.",
                button: "Invia messaggio"
            }
        };

        const COOLDOWN_MS = 30000;
        const TIMEOUT_MS = 15000;
        let lastSuccess = 0;
        let isSending = false;

        function getCurrentLanguage() {
            const selected = languageSelect ? languageSelect.value : "en";
            return Object.prototype.hasOwnProperty.call(messages, selected) ? selected : "en";
        }

        function showStatus(text) {
            formStatus.hidden = false;
            formStatus.textContent = text;
        }

        contactForm.addEventListener("submit", async function (event) {

            event.preventDefault();

            if (isSending) {
                return;
            }

            if (!contactForm.reportValidity()) {
                return;
            }

            // Honeypot: real visitors never tick this hidden box.
            const honeypot = contactForm.querySelector('input[name="botcheck"]');

            if (honeypot && honeypot.checked) {
                showStatus(messages[getCurrentLanguage()].success);
                contactForm.reset();
                return;
            }

            if (Date.now() - lastSuccess < COOLDOWN_MS) {
                showStatus(messages[getCurrentLanguage()].wait);
                return;
            }

            isSending = true;
            submitButton.disabled = true;
            submitButton.textContent = messages[getCurrentLanguage()].sending;
            showStatus(messages[getCurrentLanguage()].sending);

            const controller = new AbortController();
            const timer = setTimeout(function () { controller.abort(); }, TIMEOUT_MS);

            try {

                const response = await fetch(contactForm.action, {
                    method: "POST",
                    body: new FormData(contactForm),
                    headers: { "Accept": "application/json" },
                    signal: controller.signal,
                    credentials: "omit"
                });

                let result = {};

                try {
                    result = await response.json();
                } catch (parseError) {
                    result = {};
                }

                if (response.ok && result.success) {
                    showStatus(messages[getCurrentLanguage()].success);
                    contactForm.reset();
                    lastSuccess = Date.now();
                } else {
                    showStatus(messages[getCurrentLanguage()].error);
                }

            } catch (error) {

                showStatus(messages[getCurrentLanguage()].error);

            } finally {

                clearTimeout(timer);
                isSending = false;
                submitButton.disabled = false;
                submitButton.textContent = messages[getCurrentLanguage()].button;

            }

        });

    });

})();
