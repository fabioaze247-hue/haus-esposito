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


        // Rustig inschuiven bij het scrollen
        if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            const seen = new IntersectionObserver(function (entries) {
                entries.filter(function (e) { return e.isIntersecting; }).forEach(function (e, i) {
                    e.target.style.transitionDelay = (i * 0.15) + "s";
                    e.target.classList.add("shown");
                    seen.unobserve(e.target);
                });
            }, { rootMargin: "0px 0px -10% 0px" });
            const targets = ".page-hero > *, .dog-card, .dog-box, .preview-container > *, .about-section, .about-signature, .wito-section, .stud-intro > *, .puppy-card, .contact-card, .contact-item, .news-card, .gallery-title, .photo-card, .video-card, .footer-brand, .footer-column, .footer-legal";
            const side = [".dog-card", ".photo-card", ".video-card", ".contact-card"];
            document.querySelectorAll(targets).forEach(function (el, n) {
                el.classList.add("reveal");
                if (side.some(function (c) { return el.matches(c); })) el.classList.add(n % 2 ? "from-right" : "from-left");
                seen.observe(el);
            });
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
