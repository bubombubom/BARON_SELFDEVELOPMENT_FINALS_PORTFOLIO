/* =========================================================
   Emil Baron — Personal Portfolio
   Shared script (vanilla JS, no libraries)
   ========================================================= */
(function () {
    "use strict";

    const $ = (sel, ctx = document) => ctx.querySelector(sel);
    const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* ---------- Navigation: colour change on scroll, mobile menu ---------- */
    const nav = $(".site-nav");
    const toggle = $(".nav-toggle");
    const links = $(".nav-links");
    const progress = $(".progress-bar");
    const toTop = $(".to-top");

    function onScroll() {
        const y = window.scrollY;
        if (nav) nav.classList.toggle("scrolled", y > 40);
        if (toTop) toTop.classList.toggle("show", y > 700);
        if (progress) {
            const max = document.documentElement.scrollHeight - window.innerHeight;
            progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
        }
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    function closeMenu() {
        if (!toggle) return;
        toggle.setAttribute("aria-expanded", "false");
        links.classList.remove("open");
    }

    if (toggle && links) {
        toggle.addEventListener("click", () => {
            const open = toggle.getAttribute("aria-expanded") === "true";
            toggle.setAttribute("aria-expanded", String(!open));
            links.classList.toggle("open", !open);
        });
        $$("a", links).forEach((a) => a.addEventListener("click", closeMenu));
        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape") closeMenu();
        });
        document.addEventListener("click", (e) => {
            if (!nav.contains(e.target)) closeMenu();
        });
    }

    if (toTop) {
        toTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" }));
    }

    /* ---------- Footer year ---------- */
    $$("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));

    /* ---------- Placeholder for missing images ---------- */
    function swapForFallback(img) {
        if (img.dataset.fallbackDone) return;
        img.dataset.fallbackDone = "1";
        const box = document.createElement("div");
        box.className = "img-fallback";
        box.setAttribute("role", "img");
        box.setAttribute("aria-label", img.alt || "Image placeholder");
        box.textContent = img.dataset.placeholder || img.alt || "Image coming soon";
        img.replaceWith(box);
    }
    $$("img[data-placeholder]").forEach((img) => {
        if (img.complete && img.naturalWidth === 0) swapForFallback(img);
        else img.addEventListener("error", () => swapForFallback(img), { once: true });
    });

    /* ---------- Reveal on scroll ---------- */
    const reveals = $$(".reveal");
    if ("IntersectionObserver" in window && !reduceMotion) {
        const io = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        const el = entry.target;
                        el.classList.add("is-visible");
                        io.unobserve(el);
                        // Once the entrance animation is done, drop .reveal so
                        // hover effects (transform) work normally again.
                        el.addEventListener("transitionend", function done(e) {
                            if (e.target === el && e.propertyName === "transform") {
                                el.classList.remove("reveal");
                                el.style.removeProperty("--delay");
                                el.removeEventListener("transitionend", done);
                            }
                        });
                    }
                });
            },
            { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
        );
        reveals.forEach((el) => io.observe(el));
    } else {
        reveals.forEach((el) => el.classList.add("is-visible"));
    }

    /* ---------- Typing effect in the hero ---------- */
    const typed = $(".typed");
    if (typed) {
        const words = (typed.dataset.words || "").split("|").filter(Boolean);
        if (reduceMotion || words.length === 0) {
            typed.textContent = words[0] || "";
        } else {
            let w = 0;
            let i = 0;
            let deleting = false;
            (function tick() {
                const word = words[w];
                i += deleting ? -1 : 1;
                typed.textContent = word.slice(0, i);
                let delay = deleting ? 45 : 90;
                if (!deleting && i === word.length) {
                    delay = 1600;
                    deleting = true;
                } else if (deleting && i === 0) {
                    deleting = false;
                    w = (w + 1) % words.length;
                    delay = 350;
                }
                setTimeout(tick, delay);
            })();
        }
    }

    /* ---------- Street View: load the map only when asked ---------- */
    $$(".map-toggle").forEach((btn) => {
        const panel = document.getElementById(btn.getAttribute("aria-controls"));
        if (!panel) return;
        btn.addEventListener("click", () => {
            const open = btn.getAttribute("aria-expanded") === "true";
            if (!open && !panel.querySelector("iframe")) {
                const frame = document.createElement("iframe");
                frame.src = panel.dataset.src;
                frame.title = panel.dataset.title || "Google Street View";
                frame.loading = "lazy";
                frame.referrerPolicy = "no-referrer-when-downgrade";
                frame.allowFullscreen = true;
                panel.appendChild(frame);
            }
            btn.setAttribute("aria-expanded", String(!open));
            panel.classList.toggle("open", !open);
            btn.querySelector(".label").textContent = open ? "Show Street View" : "Hide Street View";
        });
    });

    /* ---------- Generic <dialog> helpers ---------- */
    function wireDialog(dialog) {
        if (!dialog) return;
        $$("[data-close]", dialog).forEach((b) => b.addEventListener("click", () => dialog.close()));
        // Click on the dim backdrop closes the dialog
        dialog.addEventListener("click", (e) => {
            if (e.target === dialog) dialog.close();
        });
        dialog.addEventListener("close", () => {
            document.body.style.overflow = "";
            if (dialog._opener) dialog._opener.focus();
        });
    }

    function openDialog(dialog, opener) {
        dialog._opener = opener || null;
        document.body.style.overflow = "hidden";
        if (typeof dialog.showModal === "function") dialog.showModal();
        else dialog.setAttribute("open", "");
    }

    /* ---------- Image lightbox (achievements, etc.) ---------- */
    const lightbox = $("#lightbox");
    if (lightbox) {
        wireDialog(lightbox);
        const lbImg = $(".modal-media img", lightbox);
        const lbCap = $(".modal-body", lightbox);
        const prev = $(".lb-prev", lightbox);
        const next = $(".lb-next", lightbox);
        let gallery = [];
        let index = 0;

        function show(i) {
            index = (i + gallery.length) % gallery.length;
            const item = gallery[index];
            lbImg.src = item.src;
            lbImg.alt = item.caption;
            lbCap.textContent = gallery.length > 1 ? `${item.caption}  (${index + 1} / ${gallery.length})` : item.caption;
        }

        if (prev && next) {
            prev.addEventListener("click", () => show(index - 1));
            next.addEventListener("click", () => show(index + 1));
            lightbox.addEventListener("keydown", (e) => {
                if (gallery.length < 2) return;
                if (e.key === "ArrowLeft") show(index - 1);
                if (e.key === "ArrowRight") show(index + 1);
            });
        }

        $$("[data-lightbox]").forEach((trigger) => {
            trigger.addEventListener("click", () => {
                const img = $("img", trigger);
                if (trigger.dataset.gallery) {
                    try {
                        gallery = JSON.parse(trigger.dataset.gallery);
                    } catch (err) {
                        gallery = [];
                    }
                } else if (img) {
                    gallery = [{ src: img.currentSrc || img.src, caption: trigger.dataset.caption || img.alt }];
                } else {
                    return; // image missing → nothing to enlarge
                }
                if (!gallery.length) return;
                const multi = gallery.length > 1;
                if (prev && next) prev.hidden = next.hidden = !multi;
                show(0);
                openDialog(lightbox, trigger);
            });
        });
    }

    /* ---------- Works page: filters ---------- */
    const filterBtns = $$(".filter-btn");
    const cards = $$(".work-card");
    const empty = $(".empty-state");

    if (filterBtns.length && cards.length) {
        // Show how many works are in each category
        filterBtns.forEach((btn) => {
            const f = btn.dataset.filter;
            const n = f === "all" ? cards.length : cards.filter((c) => c.dataset.category.split(" ").includes(f)).length;
            const span = document.createElement("span");
            span.className = "count";
            span.textContent = `(${n})`;
            btn.appendChild(span);
        });

        function applyFilter(f) {
            let shown = 0;
            cards.forEach((card) => {
                const match = f === "all" || card.dataset.category.split(" ").includes(f);
                card.hidden = !match;
                if (match) shown++;
            });
            filterBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.filter === f)));
            if (empty) empty.hidden = shown > 0;
            history.replaceState(null, "", f === "all" ? location.pathname : `#${f}`);
        }

        filterBtns.forEach((btn) => btn.addEventListener("click", () => applyFilter(btn.dataset.filter)));

        const fromHash = location.hash.slice(1);
        if (fromHash && filterBtns.some((b) => b.dataset.filter === fromHash)) applyFilter(fromHash);
    }

    /* ---------- Works page: detail modal ---------- */
    // Tool names in data-tools that should show a logo
    const TOOL_LOGOS = {
        "adobe photoshop": "images/tools/photoshop.png",
        "adobe fresco": "images/tools/fresco.png",
        "autodesk maya": "images/tools/maya.png",
        "figma": "images/tools/figma.png",
        "vs code": "images/tools/vscode.png",
    };
    const workModal = $("#work-modal");
    if (workModal && cards.length) {
        wireDialog(workModal);
        const m = {
            media: $(".modal-media", workModal),
            tag: $(".work-tag", workModal),
            title: $("h2", workModal),
            desc: $("[data-field='desc']", workModal),
            reflect: $("[data-field='reflection']", workModal),
            tools: $("[data-field='tools']", workModal),
        };

        cards.forEach((card) => {
            const btn = $(".work-open", card);
            btn.addEventListener("click", () => {
                const img = $(".work-preview img", card);
                m.media.innerHTML = "";
                let gallery = [];
                try {
                    gallery = card.dataset.gallery ? JSON.parse(card.dataset.gallery) : [];
                } catch (err) {
                    gallery = [];
                }
                if (gallery.length > 1) {
                    // Main image + clickable thumbnails
                    const big = document.createElement("img");
                    const thumbs = document.createElement("div");
                    thumbs.className = "modal-thumbs";
                    const pick = (i) => {
                        big.src = gallery[i].src;
                        big.alt = gallery[i].caption;
                        $$("button", thumbs).forEach((b, j) => b.setAttribute("aria-current", String(i === j)));
                    };
                    gallery.forEach((item, i) => {
                        const b = document.createElement("button");
                        b.type = "button";
                        b.setAttribute("aria-label", item.caption);
                        b.title = item.caption;
                        const t = document.createElement("img");
                        t.src = item.src;
                        t.alt = "";
                        b.appendChild(t);
                        b.addEventListener("click", () => pick(i));
                        thumbs.appendChild(b);
                    });
                    m.media.append(big, thumbs);
                    pick(0);
                } else if (img) {
                    const big = document.createElement("img");
                    big.src = img.currentSrc || img.src;
                    big.alt = img.alt;
                    m.media.appendChild(big);
                } else {
                    const ph = document.createElement("div");
                    ph.className = "img-fallback";
                    ph.textContent = "Preview coming soon";
                    m.media.appendChild(ph);
                }
                m.tag.textContent = $(".work-tag", card).textContent;
                m.title.textContent = $("h2", card).textContent;
                m.desc.textContent = card.dataset.details || $("p", card).textContent;
                m.reflect.textContent = card.dataset.reflection || "";
                m.reflect.parentElement.hidden = !card.dataset.reflection;

                m.tools.innerHTML = "";
                (card.dataset.tools || "").split(",").map((t) => t.trim()).filter(Boolean).forEach((t) => {
                    const chip = document.createElement("span");
                    chip.className = "chip";
                    const logo = TOOL_LOGOS[t.toLowerCase()];
                    if (logo) {
                        chip.classList.add("chip--tool");
                        const i = document.createElement("img");
                        i.src = logo;
                        i.alt = "";
                        chip.appendChild(i);
                    }
                    chip.appendChild(document.createTextNode(t));
                    m.tools.appendChild(chip);
                });
                m.tools.parentElement.hidden = !card.dataset.tools;

                openDialog(workModal, btn);
            });
        });
    }

    /* ---------- SMART goal tabs (competence page) ---------- */
    const tabs = $$(".smart-tab");
    if (tabs.length) {
        function selectTab(tab) {
            tabs.forEach((t) => {
                const on = t === tab;
                t.setAttribute("aria-selected", String(on));
                t.tabIndex = on ? 0 : -1;
                document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
            });
        }
        tabs.forEach((tab, i) => {
            tab.addEventListener("click", () => selectTab(tab));
            tab.addEventListener("keydown", (e) => {
                let next = null;
                if (e.key === "ArrowRight") next = tabs[(i + 1) % tabs.length];
                if (e.key === "ArrowLeft") next = tabs[(i - 1 + tabs.length) % tabs.length];
                if (next) {
                    e.preventDefault();
                    selectTab(next);
                    next.focus();
                }
            });
        });
    }

    /* ---------- Contact form: live validation + counter ---------- */
    const form = $(".contact-form");
    if (form) {
        const msg = $("#message", form);
        const counter = $("[data-counter]", form);
        const max = Number(msg.getAttribute("maxlength")) || 1000;

        const updateCount = () => (counter.textContent = `${msg.value.length} / ${max}`);
        msg.addEventListener("input", updateCount);
        updateCount();

        function validate(input) {
            const field = input.closest(".field");
            const err = $(".field-error", field);
            let text = "";
            if (input.validity.valueMissing) text = "This field is required.";
            else if (input.validity.typeMismatch) text = "Please enter a valid e-mail address.";
            else if (input.validity.tooShort) text = `Please write at least ${input.minLength} characters.`;
            field.classList.toggle("invalid", Boolean(text));
            input.setAttribute("aria-invalid", String(Boolean(text)));
            err.textContent = text;
            return !text;
        }

        const inputs = $$("input:not([type='hidden']), textarea", form);
        inputs.forEach((input) => {
            input.addEventListener("blur", () => validate(input));
            input.addEventListener("input", () => {
                if (input.closest(".field").classList.contains("invalid")) validate(input);
            });
        });

        form.addEventListener("submit", (e) => {
            const allOk = inputs.map(validate).every(Boolean);
            if (!allOk) {
                e.preventDefault();
                const firstBad = inputs.find((i) => i.getAttribute("aria-invalid") === "true");
                if (firstBad) firstBad.focus();
                return;
            }
            const btn = $("button[type='submit']", form);
            btn.disabled = true;
            btn.textContent = "Sending…";
        });
    }
})();
