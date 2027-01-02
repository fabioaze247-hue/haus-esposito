(function () {

    "use strict";

    // Storage can be blocked by the browser; never let that break the site.
    function readStorage(key) {
        try {
            return window.localStorage.getItem(key);
        } catch (error) {
            return null;
        }
    }

    function writeStorage(key, value) {
        try {
            window.localStorage.setItem(key, value);
        } catch (error) {
            // ignore
        }
    }

    function retranslate() {
        if (typeof setLanguage === "function" && typeof currentLanguage === "string") {
            setLanguage(currentLanguage);
        }
    }

    document.addEventListener("DOMContentLoaded", function () {

        // =========================
        // SIDEBAR
        // =========================

        const menuBtn = document.getElementById("menuBtn");
        const sidebar = document.getElementById("sidebar");
        const overlay = document.getElementById("overlay");

        const wide = window.matchMedia("(min-width: 1100px)");

        function setSidebar(open) {
            sidebar.classList.toggle("active", open);
            overlay.classList.toggle("active", open);
            menuBtn.setAttribute("aria-expanded", open ? "true" : "false");

            // A closed menu must not be reachable with the keyboard.
            sidebar.inert = !open && !wide.matches;

            if (open) {
                const firstLink = sidebar.querySelector("a");
                if (firstLink) firstLink.focus();
            }
        }

        if (menuBtn && sidebar && overlay) {

            const syncMenu = function () { sidebar.inert = !wide.matches && !sidebar.classList.contains("active"); };
            syncMenu();
            wide.addEventListener("change", function () { setSidebar(false); syncMenu(); });

            menuBtn.addEventListener("click", function () {
                setSidebar(!sidebar.classList.contains("active"));
            });

            overlay.addEventListener("click", function () {
                setSidebar(false);
                menuBtn.focus();
            });

            document.addEventListener("keydown", function (event) {
                if (event.key === "Escape" && sidebar.classList.contains("active")) {
                    setSidebar(false);
                    menuBtn.focus();
                }
            });

        }


        // =========================
        // DOG INFORMATION EXPANSION
        // =========================

        document.querySelectorAll(".more-btn").forEach(function (button) {

            button.addEventListener("click", function () {

                const dogBox = button.closest(".dog-box");

                if (!dogBox) return;

                const isOpen = dogBox.classList.toggle("active");

                button.setAttribute("aria-expanded", isOpen ? "true" : "false");
                button.dataset.translate = isOpen ? "lessInfo" : "moreInfo";

                retranslate();

            });

        });


        // =========================
        // PEDIGREE VIEWER
        // =========================

        const pedigreeViewer = document.getElementById("pedigreeViewer");

        if (pedigreeViewer) {

            const openPedigree = function () {
                if (typeof pedigreeViewer.showModal === "function") {
                    if (!pedigreeViewer.open) pedigreeViewer.showModal();
                } else {
                    pedigreeViewer.setAttribute("open", "");
                }
            };

            const closePedigree = function () {
                if (typeof pedigreeViewer.close === "function") {
                    pedigreeViewer.close();
                } else {
                    pedigreeViewer.removeAttribute("open");
                }
            };

            document.querySelectorAll("[data-pedigree-open]").forEach(function (button) {
                button.addEventListener("click", openPedigree);
            });

            document.querySelectorAll("[data-pedigree-close]").forEach(function (button) {
                button.addEventListener("click", closePedigree);
            });

            // Click on the dark area around the image closes the viewer
            pedigreeViewer.addEventListener("click", function (event) {
                if (event.target === pedigreeViewer) {
                    closePedigree();
                }
            });

        }


        // =========================
        // PHOTO LIGHTBOX
        // =========================
        // Click (or Enter/Space) on a photo: it opens large on a dark
        // background. Escape, the close button or a click closes it again.

        const zoomThumbs = Array.prototype.slice.call(document.querySelectorAll(
            ".photo-card img, .profile-pic, .stud-intro img, a[href*='pedigree'] > img"
        ));

        if (zoomThumbs.length && typeof HTMLDialogElement !== "undefined") {

            const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

            const box = document.createElement("dialog");
            box.className = "lightbox";
            box.setAttribute("aria-label", "Enlarged photo");
            box.dataset.translateAria = "lightboxLabel";

            const figure = document.createElement("figure");
            const bigImage = document.createElement("img");
            const caption = document.createElement("figcaption");
            figure.appendChild(bigImage);
            figure.appendChild(caption);

            const closeBox = document.createElement("button");
            closeBox.type = "button";
            closeBox.className = "lightbox-close";
            closeBox.textContent = "\u00d7";
            closeBox.setAttribute("aria-label", "Close");
            closeBox.dataset.translateAria = "closeLabel";

            box.appendChild(closeBox);
            box.appendChild(figure);
            document.body.appendChild(box);
            retranslate();

            let activeThumb = null;
            let closing = false;

            function offset(from, to) {
                return "translate(" + (from.left + from.width / 2 - (to.left + to.width / 2)) + "px, " +
                    (from.top + from.height / 2 - (to.top + to.height / 2)) + "px) scale(" + (from.width / to.width) + ")";
            }

            function inView(rect) {
                return rect.width > 0 && rect.bottom > 0 && rect.top < window.innerHeight &&
                    rect.right > 0 && rect.left < window.innerWidth;
            }

            function openBox(thumb) {

                if (box.open || closing) return;

                activeThumb = thumb;
                bigImage.alt = thumb.alt || "";
                caption.textContent = thumb.alt || "";
                caption.hidden = !thumb.alt;
                box.classList.toggle("wide", thumb.naturalWidth > 0 && thumb.naturalWidth / thumb.naturalHeight > 1.8);
                bigImage.src = thumb.currentSrc || thumb.src;

                const ready = typeof bigImage.decode === "function"
                    ? bigImage.decode().catch(function () { })
                    : Promise.resolve();

                ready.then(function () {

                    box.showModal();

                    const from = thumb.getBoundingClientRect();
                    const to = bigImage.getBoundingClientRect();

                    if (!reduceMotion.matches && !box.classList.contains("wide") && inView(from) && to.width > 0) {
                        bigImage.style.transition = "none";
                        bigImage.style.transform = offset(from, to);
                        void bigImage.offsetWidth;
                        bigImage.style.transition = "";
                    }

                    requestAnimationFrame(function () {
                        box.classList.add("visible");
                        bigImage.style.transform = "";
                    });

                });

            }

            function closeLightbox() {

                if (!box.open || closing) return;

                closing = true;
                box.classList.remove("visible");

                if (!reduceMotion.matches && activeThumb && !box.classList.contains("wide")) {
                    const from = activeThumb.getBoundingClientRect();
                    const to = bigImage.getBoundingClientRect();
                    if (inView(from) && to.width > 0) {
                        bigImage.style.transform = offset(from, to);
                    }
                }

                window.setTimeout(function () {
                    box.close();
                    bigImage.style.transform = "";
                    closing = false;
                }, reduceMotion.matches ? 0 : 380);

            }

            box.addEventListener("cancel", function (event) {
                event.preventDefault();
                closeLightbox();
            });

            box.addEventListener("click", function (event) {
                if (event.target !== caption) closeLightbox();
            });

            closeBox.addEventListener("click", function (event) {
                event.stopPropagation();
                closeLightbox();
            });

            zoomThumbs.forEach(function (thumb) {

                const link = thumb.parentElement && thumb.parentElement.tagName === "A" ? thumb.parentElement : null;

                if (link) {

                    link.addEventListener("click", function (event) {
                        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
                        event.preventDefault();
                        openBox(thumb);
                    });

                    return;

                }

                thumb.setAttribute("tabindex", "0");
                thumb.setAttribute("role", "button");
                thumb.setAttribute("aria-haspopup", "dialog");
                thumb.setAttribute("data-zoom", "");

                thumb.addEventListener("click", function () { openBox(thumb); });

                thumb.addEventListener("keydown", function (event) {
                    if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        openBox(thumb);
                    }
                });

            });

        }


        // Rustig inschuiven bij het scrollen
        if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            const seen = new IntersectionObserver(function (entries) {
                entries.filter(function (e) { return e.isIntersecting; }).forEach(function (e, i) {
                    e.target.style.transitionDelay = (i * 0.15) + "s";
                    e.target.classList.add("shown");
                    seen.unobserve(e.target);
                });
            }, { rootMargin: "0px 0px -10% 0px" });
            const pageTransitions = typeof CSSViewTransitionRule !== "undefined";
            document.querySelectorAll(".dog-card, .dog-box, .preview-container, .page-card, .puppy-card, .contact-card, .news-card, .photo-card, .video-card, .footer-main").forEach(function (el) {
                // With smooth page transitions, content that is already visible must not fade in a second time.
                if (pageTransitions && el.getBoundingClientRect().top < window.innerHeight) return;
                el.classList.add("reveal");
                seen.observe(el);
            });
        }

        // =========================
        // AGE FROM BIRTH DATE
        // =========================
        // <span data-birthdate="YYYY-MM-DD"></span> shows the age in the
        // visitor's language. Without a valid date the whole line is hidden.

        const AGE_TEXT = {
            en: { y: ["year", "years"], m: ["month", "months"], and: " and ", lt: "less than 1 month" },
            nl: { y: ["jaar", "jaar"], m: ["maand", "maanden"], and: " en ", lt: "minder dan 1 maand" },
            de: { y: ["Jahr", "Jahre"], m: ["Monat", "Monate"], and: " und ", lt: "weniger als 1 Monat" },
            it: { y: ["anno", "anni"], m: ["mese", "mesi"], and: " e ", lt: "meno di 1 mese" }
        };

        function renderAges() {

            const language = typeof currentLanguage === "string" && AGE_TEXT[currentLanguage] ? currentLanguage : "en";
            const text = AGE_TEXT[language];

            document.querySelectorAll("[data-birthdate]").forEach(function (element) {

                const value = element.getAttribute("data-birthdate");
                const born = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(value + "T00:00:00") : null;
                const now = new Date();
                const holder = element.closest("p") || element;

                if (!born || isNaN(born.getTime()) || born > now) {
                    holder.hidden = true;
                    return;
                }

                let months = (now.getFullYear() - born.getFullYear()) * 12 + (now.getMonth() - born.getMonth());

                if (now.getDate() < born.getDate()) months--;

                const years = Math.floor(months / 12);
                const rest = months % 12;
                const parts = [];

                if (years > 0) parts.push(years + " " + text.y[years === 1 ? 0 : 1]);
                if (rest > 0) parts.push(rest + " " + text.m[rest === 1 ? 0 : 1]);

                element.textContent = parts.length ? parts.join(text.and) : text.lt;
                holder.hidden = false;

            });

        }

        renderAges();

        const ageLanguageSelect = document.getElementById("languageSelect");

        if (ageLanguageSelect) {
            ageLanguageSelect.addEventListener("change", renderAges);
        }


        // =========================
        // FOOTER YEAR
        // =========================

        document.querySelectorAll("[data-year]").forEach(function (element) {
            element.textContent = String(new Date().getFullYear());
        });


        // =========================
        // NEWS NOTIFICATION
        // =========================

        const newsNavLink = document.querySelector(".news-nav-link");

        const currentPage = window.location.pathname
            .split("/")
            .pop()
            .toLowerCase()
            .replace(/\.html$/, "");

        const isNewsPage = currentPage === "news";

        if (newsNavLink && !isNewsPage) {
            newsNavLink.classList.add("show-news-badge");
        }


        // =========================
        // COOKIE CONSENT (statistics + YouTube)
        // =========================
        // The site itself uses no cookies. The chosen language is kept in
        // localStorage. Google Analytics and YouTube videos are only loaded
        // after the visitor agreed.

        const CONSENT_KEY = "hausConsentV2";
        const GA_ID = "G-LSMM4VFNTC";

        function readConsent() {
            const raw = readStorage(CONSENT_KEY);

            if (!raw) return null;

            try {
                const value = JSON.parse(raw);

                if (value && typeof value === "object") {
                    return { analytics: value.analytics === true, youtube: value.youtube === true };
                }
            } catch (error) {
                // ignore
            }

            return null;
        }

        let consent = readConsent();

        function makeButton(className, key, text) {
            const button = document.createElement("button");
            button.type = "button";
            button.className = className;
            button.dataset.translate = key;
            button.textContent = text;
            return button;
        }

        function makeOption(id, key, text) {
            const label = document.createElement("label");
            label.className = "cookie-option";

            const input = document.createElement("input");
            input.type = "checkbox";
            input.id = id;

            const span = document.createElement("span");
            span.dataset.translate = key;
            span.textContent = text;

            label.appendChild(input);
            label.appendChild(span);
            return label;
        }

        // Banner

        const banner = document.createElement("div");
        banner.className = "cookie-banner";
        banner.setAttribute("role", "dialog");
        banner.setAttribute("aria-label", "Cookies");
        banner.setAttribute("aria-live", "polite");
        banner.hidden = true;

        const bannerText = document.createElement("p");

        const bannerMessage = document.createElement("span");
        bannerMessage.dataset.translate = "cookieText";
        bannerMessage.textContent = "This website stores your language choice on your device. With your permission we use Google Analytics to count visits and we load YouTube videos. These may set cookies.";

        const bannerLink = document.createElement("a");
        bannerLink.href = "cookies.html";
        bannerLink.dataset.translate = "cookieMore";
        bannerLink.textContent = "Cookie policy";

        bannerText.appendChild(bannerMessage);
        bannerText.appendChild(document.createTextNode(" "));
        bannerText.appendChild(bannerLink);

        const options = document.createElement("div");
        options.className = "cookie-options";
        options.appendChild(makeOption("consentAnalytics", "cookieStats", "Statistics (Google Analytics)"));
        options.appendChild(makeOption("consentYoutube", "cookieVideos", "YouTube videos"));

        const bannerActions = document.createElement("div");
        bannerActions.className = "cookie-actions";

        const declineButton = makeButton("cookie-btn", "cookieDecline", "Decline");
        const saveButton = makeButton("cookie-btn", "cookieSave", "Save choice");
        const acceptButton = makeButton("cookie-btn accept", "cookieAcceptAll", "Accept all");

        bannerActions.appendChild(declineButton);
        bannerActions.appendChild(saveButton);
        bannerActions.appendChild(acceptButton);

        const logo = document.createElement("img");
        logo.src = "images/logo.jpg?v=20261212";
        logo.alt = "";
        logo.className = "cookie-logo";
        const title = document.createElement("h2");
        title.id = "cookieTitle";
        banner.setAttribute("aria-labelledby", "cookieTitle");
        title.dataset.translate = "cookieTitle";
        title.textContent = "Welcome to Haus Esposito";
        banner.appendChild(logo);
        banner.appendChild(title);
        banner.appendChild(bannerText);
        banner.appendChild(options);
        banner.appendChild(bannerActions);
        document.body.appendChild(banner);

        const infocookieStatsInfo = document.createElement("small");
        infocookieStatsInfo.dataset.translate = "cookieStatsInfo";
        document.getElementById("consentAnalytics").parentNode.appendChild(infocookieStatsInfo);

        const infocookieVideosInfo = document.createElement("small");
        infocookieVideosInfo.dataset.translate = "cookieVideosInfo";
        document.getElementById("consentYoutube").parentNode.appendChild(infocookieVideosInfo);

        const analyticsBox = document.getElementById("consentAnalytics");
        const youtubeBox = document.getElementById("consentYoutube");

        // Block the page until a choice is made (the policy pages stay readable)
        const policyPage = /^(cookies|privacy)$/.test(currentPage);

        function showBanner(show) {
            const block = show && !policyPage;
            banner.hidden = !show;
            banner.classList.toggle("modal", block);
            banner.setAttribute("aria-modal", block ? "true" : "false");
            document.body.classList.toggle("consent-lock", block);
            Array.prototype.forEach.call(document.body.children, function (child) {
                if (child === banner || child === sidebar) return;
                child.inert = block;
            });
            if (block) acceptButton.focus();
            if (sidebar) sidebar.inert = block || (!window.matchMedia("(min-width: 1100px)").matches && !sidebar.classList.contains("active"));
        }

        // Videos

        const videoFrames = Array.prototype.slice.call(document.querySelectorAll(".video-frame"))
            .filter(function (frame) {
                return frame.querySelector("iframe[data-src]");
            });

        function showPlaceholder(frame) {

            if (frame.querySelector(".video-consent")) return;

            const placeholder = document.createElement("div");
            placeholder.className = "video-consent";

            const text = document.createElement("p");
            text.dataset.translate = "videoConsentText";
            text.textContent = "This video is hosted on YouTube. Accept cookies to watch it here.";

            const button = makeButton("cookie-btn accept", "videoConsentButton", "Accept and play video");

            button.addEventListener("click", function () {
                setConsent({
                    analytics: consent ? consent.analytics : false,
                    youtube: true
                });
            });

            placeholder.appendChild(text);
            placeholder.appendChild(button);
            frame.appendChild(placeholder);

        }

        // Google Analytics

        let analyticsLoaded = false;

        function deleteAnalyticsCookies() {

            const names = ["_ga", "_ga_" + GA_ID.replace("G-", "")];
            const host = window.location.hostname;
            const parts = host.split(".");
            const domains = [host, "." + host];

            if (parts.length > 2) {
                domains.push("." + parts.slice(-2).join("."));
            }

            names.forEach(function (name) {
                domains.forEach(function (domain) {
                    document.cookie = name + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=" + domain;
                });
                document.cookie = name + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
            });

        }

        function applyAnalytics() {

            if (consent && consent.analytics) {

                window["ga-disable-" + GA_ID] = false;

                if (!analyticsLoaded) {
                    analyticsLoaded = true;
                    const script = document.createElement("script");
                    script.src = "analytics.js?v=20261212";
                    script.async = true;
                    document.head.appendChild(script);
                }

            } else {

                window["ga-disable-" + GA_ID] = true;
                deleteAnalyticsCookies();

            }

        }

        function applyVideos() {

            const allowed = consent && consent.youtube;

            videoFrames.forEach(function (frame) {

                const iframe = frame.querySelector("iframe[data-src]");
                const placeholder = frame.querySelector(".video-consent");

                if (allowed) {

                    if (placeholder) placeholder.remove();

                    if (iframe.getAttribute("src") !== iframe.dataset.src) {
                        iframe.setAttribute("src", iframe.dataset.src);
                    }

                } else {

                    iframe.removeAttribute("src");
                    showPlaceholder(frame);

                }

            });

        }

        function applyConsent() {
            applyAnalytics();
            applyVideos();
            retranslate();
        }

        function setConsent(value) {
            consent = { analytics: value.analytics === true, youtube: value.youtube === true };
            writeStorage(CONSENT_KEY, JSON.stringify(consent));
            showBanner(false);
            applyConsent();
        }

        function openBanner() {
            analyticsBox.checked = !!(consent && consent.analytics);
            youtubeBox.checked = !!(consent && consent.youtube);
            showBanner(true);
            retranslate();
            acceptButton.focus();
        }

        acceptButton.addEventListener("click", function () { setConsent({ analytics: true, youtube: true }); });
        declineButton.addEventListener("click", function () { setConsent({ analytics: false, youtube: false }); });
        saveButton.addEventListener("click", function () {
            setConsent({ analytics: analyticsBox.checked, youtube: youtubeBox.checked });
        });

        document.querySelectorAll("[data-cookie-settings]").forEach(function (button) {
            button.addEventListener("click", openBanner);
        });

        if (consent === null) {
            showBanner(true);
        }

        applyConsent();

    });

})();
