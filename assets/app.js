/*
  CMI — interface behaviour
  Navigation, smooth scrolling, interactive labs, enrollment dialog.
  Motion lives in motion.js; this file must work without GSAP.
*/
(() => {
  "use strict";

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- preloader ---------- */
  const preloader = $("#preloader");
  if (preloader) {
    const html = document.documentElement;
    html.classList.add("is-loading");
    const started = performance.now();
    let hidden = false;
    const hidePreloader = () => {
      if (hidden) return;
      hidden = true;
      const wait = reduceMotion ? 0 : Math.max(0, 700 - (performance.now() - started));
      setTimeout(() => {
        preloader.classList.add("is-done");
        html.classList.remove("is-loading");
        setTimeout(() => preloader.remove(), 550);
      }, wait);
    };
    if (document.readyState === "complete") hidePreloader();
    else addEventListener("load", hidePreloader, { once: true });
    setTimeout(hidePreloader, 2500); /* failsafe if load stalls */
  }

  /* ---------- year ---------- */
  const year = $("#yr");
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- Lenis smooth scrolling ---------- */
  let lenis = null;
  const startLenis = () => {
    if (lenis || reduceMotion || !window.Lenis) return;
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.6,
    });
    window.__lenis = lenis;
    if (window.ScrollTrigger) lenis.on("scroll", window.ScrollTrigger.update);
    const raf = (time) => {
      lenis.raf(time);
      requestAnimationFrame(raf);
    };
    requestAnimationFrame(raf);
  };
  startLenis();
  addEventListener("cmi:vendor", startLenis);

  const scrollToTarget = (target) => {
    if (!target) return;
    if (lenis) lenis.scrollTo(target, { offset: -76, duration: 1.1 });
    else {
      const top = target.getBoundingClientRect().top + scrollY - 76;
      window.scrollTo({ top: Math.max(0, top), behavior: reduceMotion ? "auto" : "smooth" });
    }
  };

  /* ---------- header state + progress ---------- */
  const header = $(".site-header");
  const progress = $(".scroll-progress i");
  const toTop = $("#toTop");

  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = scrollY;
      if (header) header.classList.toggle("is-scrolled", y > 24);
      if (progress) {
        const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
        progress.style.transform = `scaleX(${Math.min(1, y / max)})`;
      }
      if (toTop) toTop.classList.toggle("show", y > 620);
      ticking = false;
    });
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- mobile menu ---------- */
  const nav = $("#menu");
  const toggle = $("#menuToggle");

  const menuOpen = () => nav && nav.classList.contains("is-open");

  const setMenu = (open) => {
    if (!nav || !toggle) return;
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    document.documentElement.classList.toggle("lock", open);
    document.documentElement.classList.toggle("menu-open", open);
    if (lenis) open ? lenis.stop() : lenis.start();
    if (open) {
      if (matchMedia("(max-width: 1023px)").matches) {
        const first = nav.querySelector("a, button");
        // visibility flips a frame after the class lands, so focus on the next tick
        if (first) setTimeout(() => first.focus({ preventScroll: true }), 80);
      }
    }
  };

  if (toggle) {
    toggle.addEventListener("click", () => setMenu(!menuOpen()));
  }

  if (nav) {
    nav.addEventListener("click", (e) => {
      if (e.target.closest("a")) setMenu(false);
    });
  }

  addEventListener("keydown", (e) => {
    if (!menuOpen()) return;
    if (e.key === "Escape") {
      setMenu(false);
      toggle.focus();
      return;
    }
    if (e.key !== "Tab") return;
    const focusables = [$(".brand"), ...nav.querySelectorAll("a, button"), toggle].filter(
      (el) => el && !el.disabled && el.offsetParent !== null
    );
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });

  matchMedia("(min-width: 1024px)").addEventListener("change", (e) => {
    if (e.matches && menuOpen()) setMenu(false);
  });

  /* ---------- anchor navigation ---------- */
  $$('a[href^="#"]').forEach((a) => {
    const href = a.getAttribute("href");
    if (!href || href === "#") return;
    a.addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      const target = document.querySelector(href);
      if (!target) return;
      if (a.classList.contains("skip")) return;
      e.preventDefault();
      if (menuOpen()) setMenu(false);
      scrollToTarget(target);
      target.setAttribute("tabindex", "-1");
      setTimeout(() => target.focus({ preventScroll: true }), 400);
    });
  });

  if (toTop) {
    toTop.addEventListener("click", () => {
      if (lenis) lenis.scrollTo(0, { duration: 1.1 });
      else window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
      const brand = $(".brand");
      if (brand) brand.focus({ preventScroll: true });
    });
  }

  /* ---------- active section ---------- */
  const links = $$("#menu a[data-sec]");
  const secMap = {};
  links.forEach((a) => a.dataset.sec.split(",").forEach((id) => (secMap[id] = a)));
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const link = secMap[entry.target.id];
          if (!link) return;
          links.forEach((a) => a.removeAttribute("aria-current"));
          link.setAttribute("aria-current", "true");
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    Object.keys(secMap).forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
  }

  /* ---------- curiosity chips ---------- */
  const Q = {
    "Why do people choose one brand over another?":
      "Rarely for the reason they'd tell you. Familiarity, identity and ease usually beat features.",
    "What makes an idea unforgettable?":
      "It's simple, surprising and tied to something people already feel.",
    "Can data make creativity better?":
      "Yes: data finds the problem; creativity chooses how to solve it.",
    "What makes a campaign successful?":
      "Clear goal, sharp audience, one idea, and a way to measure it.",
    "Why do some businesses grow while others disappear?":
      "Growth follows a real customer need met better than the alternative, again and again.",
  };
  const answer = $("#ans");
  $$("#s2 .q button").forEach((button) => {
    button.addEventListener("click", () => {
      $$("#s2 .q button").forEach((b) => b.setAttribute("aria-pressed", "false"));
      button.setAttribute("aria-pressed", "true");
      const text = Q[button.textContent.trim()];
      if (!answer || !text) return;
      if (window.gsap && !reduceMotion) {
        answer.innerHTML = text
          .split(" ")
          .map((w) => `<span class="m"><span class="w">${w}</span></span>`)
          .join(" ");
        gsap.from(answer.querySelectorAll(".w"), {
          yPercent: 110,
          duration: 0.7,
          ease: "expo.out",
          stagger: 0.02,
          clearProps: "transform",
        });
      } else {
        answer.textContent = text;
      }
    });
  });

  /* ---------- playground: price ---------- */
  const priceInput = $("#pr");
  if (priceInput) {
    const demand = (p) => Math.max(0, Math.round(200 - p * p * 1.1));
    const profit = (p) => demand(p) * (p - 2);
    let best = 3;
    for (let p = 3; p <= 20; p++) if (profit(p) > profit(best)) best = p;
    const maxProfit = profit(best);
    const marker = $("#pb");
    if (marker) marker.style.left = ((best - 3) / 17) * 100 + "%";

    const renderPrice = () => {
      const p = Number(priceInput.value);
      const d = demand(p);
      const f = profit(p);
      const ratio = f / maxProfit;
      priceInput.style.setProperty("--v", ((p - 3) / 17) * 100 + "%");
      const pv = $("#pv");
      if (pv) pv.textContent = "€" + p;
      const po = $("#po");
      if (po) po.textContent = `Profit €${f} · ${d} cups`;
      const pm = $("#pm");
      if (pm) pm.style.transform = `scaleX(${Math.max(0, ratio).toFixed(3)})`;
      const fb = $("#pf");
      if (!fb) return;
      const message =
        ratio >= 0.97
          ? ["At the sweet spot", "You are near the best price this model allows. Real markets need real testing."]
          : p < best
            ? ["Too cheap", "Plenty of cups, thin margin. Low prices can also signal low quality."]
            : ["Too expensive", "Margin per cup is high, but demand falls faster than it grows."];
      fb.innerHTML = `<b>${message[0]}</b>${message[1]}`;
    };
    priceInput.addEventListener("input", renderPrice);
    renderPrice();
  }

  /* ---------- playground: headlines ---------- */
  $$("#hq button").forEach((button) => {
    button.addEventListener("click", () => {
      $$("#hq button").forEach((b) => b.setAttribute("aria-pressed", "false"));
      button.setAttribute("aria-pressed", "true");
      const [label, tone, note] = button.dataset.h.split("|");
      const fb = $("#hf");
      if (!fb) return;
      fb.classList.add("sw");
      setTimeout(
        () => {
          fb.innerHTML = `<b>${tone}</b>${note}<span class="hint"> — “${label}”</span>`;
          fb.classList.remove("sw");
        },
        reduceMotion ? 0 : 170
      );
    });
  });

  /* ---------- brief room ---------- */
  const BRIEF = [
    {
      q: "Who is the target audience?",
      o: [
        ["Everyone who drinks coffee", 0, "Too broad. Without focus you compete on price against giants."],
        ["Urban professionals who care about craft", 2, "Strong. A reachable group who pay for quality and talk about it."],
        ["Students on a budget", 1, "Large, but price-sensitive, which conflicts with premium."],
      ],
    },
    {
      q: "How do you position it?",
      o: [
        ["Cheapest great coffee", 0, "Contradicts 'premium'. Pick one."],
        ["The ritual before the day starts", 2, "Good. It owns a moment, not a feature."],
        ["Same as the leaders, but ours", 0, "No reason to switch."],
      ],
    },
    {
      q: "What do you charge?",
      o: [
        ["Below competitors", 0, "Signals compromise for a premium brand."],
        ["20–40% above the market", 2, "Works if quality is visible and consistent."],
        ["Triple the market", 1, "Needs a luxury story you may not yet have."],
      ],
    },
    {
      q: "Campaign direction?",
      o: [
        ["Discounts at launch", 0, "Trains buyers to wait for deals."],
        ["Free tastings with local cafés", 2, "Builds trial and trust where your audience already is."],
        ["Broad TV spend", 0, "Expensive and poorly targeted for a launch."],
      ],
    },
  ];

  const briefView = $("#bview");
  const briefBar = $("#bp");
  const briefStep = $("#bs");
  let briefIndex = 0;
  let briefAnswers = [];

  const swap = (fn) => {
    if (!briefView) return;
    if (reduceMotion) {
      fn();
      return;
    }
    const out = briefView.animate(
      [
        { opacity: 1, transform: "none" },
        { opacity: 0, transform: "translateX(-16px)" },
      ],
      { duration: 180, easing: "cubic-bezier(.4,0,.2,1)" }
    );
    out.onfinish = () => {
      fn();
      briefView.animate(
        [
          { opacity: 0, transform: "translateX(16px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 320, easing: "cubic-bezier(.2,.7,.1,1)" }
      );
    };
  };

  const setProgress = (n) => {
    if (!briefBar) return;
    [...briefBar.children].forEach((bar, i) => bar.classList.toggle("done", i < n));
    briefBar.setAttribute("aria-valuenow", String(n));
  };

  const ask = () => {
    if (!briefView) return;
    const item = BRIEF[briefIndex];
    if (briefStep) briefStep.textContent = `Decision ${briefIndex + 1} of ${BRIEF.length}`;
    setProgress(briefIndex);
    briefView.innerHTML = `
      <h3 tabindex="-1">${item.q}</h3>
      <div class="q" role="group" aria-label="Options">
        ${item.o
          .map(
            (option, i) =>
              `<button type="button" aria-pressed="${briefAnswers[briefIndex] === i}" data-k="${i}">${option[0]}</button>`
          )
          .join("")}
      </div>
      <div class="fb" aria-live="polite">${
        briefAnswers[briefIndex] != null
          ? `<b>${["Weak", "Okay", "Strong"][item.o[briefAnswers[briefIndex]][1]]}</b>${item.o[briefAnswers[briefIndex]][2]}`
          : '<span class="hint">Choose an option.</span>'
      }</div>
      <div class="acts">
        ${briefIndex ? '<button type="button" id="bb">Back</button>' : ""}
        <button type="button" class="cta" id="bn" ${briefAnswers[briefIndex] == null ? "disabled" : ""}>${
          briefIndex < BRIEF.length - 1 ? "Next decision" : "See my brief"
        }</button>
      </div>`;

    briefView.querySelectorAll(".q button").forEach((button) => {
      button.addEventListener("click", () => {
        const k = Number(button.dataset.k);
        briefAnswers[briefIndex] = k;
        briefView.querySelectorAll(".q button").forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
        const fb = briefView.querySelector(".fb");
        if (fb) {
          fb.innerHTML = `<b>${["Weak", "Okay", "Strong"][item.o[k][1]]}</b>${item.o[k][2]}`;
        }
        const next = briefView.querySelector("#bn");
        if (next) next.disabled = false;
      });
    });

    const next = briefView.querySelector("#bn");
    if (next) {
      next.addEventListener("click", () =>
        swap(() => {
          if (briefIndex < BRIEF.length - 1) {
            briefIndex++;
            ask();
          } else {
            showResult();
          }
        })
      );
    }
    const back = briefView.querySelector("#bb");
    if (back) back.addEventListener("click", () => swap(() => {
      briefIndex--;
      ask();
    }));
  };

  const showResult = () => {
    if (!briefView) return;
    setProgress(BRIEF.length);
    if (briefStep) briefStep.textContent = "Your brief";
    const score = briefAnswers.reduce((total, k, i) => total + BRIEF[i].o[k][1], 0);
    const verdict =
      score >= 7
        ? ["A sharp, coherent brief", "Your decisions support each other: audience, positioning, price and campaign tell one story."]
        : score >= 5
          ? ["Promising, with a few weak spots", "The core idea works. Tighten the decisions marked below and the brief will hold together."]
          : ["Worth another pass", "Several decisions pull in different directions. Start with the ones marked weak."];

    briefView.innerHTML = `
      <p class="score">${score}<span>/${BRIEF.length * 2}</span></p>
      <h3 tabindex="-1">${verdict[0]}</h3>
      <p>${verdict[1]}</p>
      <ul class="res">
        ${BRIEF.map((item, i) => {
          const option = item.o[briefAnswers[i]];
          const label = ["Weak", "Okay", "Strong"][option[1]];
          const cls = ["w", "o", ""][option[1]];
          const stronger = item.o.find((o) => o[1] === 2);
          return `<li>
            <b>${item.q} <span class="muted">${option[0]}</span></b>
            <span class="chipx ${cls}">${label}</span>
            <small>${option[2]}${option[1] < 2 ? ` Stronger move: ${stronger[0]}.` : ""}</small>
          </li>`;
        }).join("")}
      </ul>
      <div class="acts"><button type="button" class="cta" id="br">Start again</button></div>`;

    const restart = briefView.querySelector("#br");
    if (restart) {
      restart.addEventListener("click", () =>
        swap(() => {
          briefIndex = 0;
          briefAnswers = [];
          ask();
        })
      );
    }
    const heading = briefView.querySelector("h3");
    if (heading) heading.focus({ preventScroll: true });
  };

  if (briefView) ask();

  /* ---------- enrollment dialog ---------- */
  const dialog = $("#dlg");
  const form = $("#ef");
  const email = $("#em");
  const error = $("#er");
  const message = $("#dm");
  let opener = null;

  const closeDialog = () => {
    if (!dialog) return;
    dialog.close();
    if (lenis) lenis.start();
    if (opener) opener.focus();
  };

  const validEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());

  $$("[data-enroll]").forEach((button) => {
    button.addEventListener("click", () => {
      if (!dialog) return;
      opener = button;
      const title = $("#dt");
      if (title) title.textContent = button.dataset.enroll;
      const pathway = $("#ep");
      if (pathway) pathway.value = button.dataset.enroll;
      if (error) error.textContent = "";
      if (message) {
        message.className = "note2";
        message.textContent = "";
      }
      if (email) {
        email.removeAttribute("aria-invalid");
        email.value = "";
      }
      const name = $("#en");
      if (name) name.value = "";
      const send = $("#ds");
      if (send) send.disabled = false;
      if (lenis) lenis.stop();
      dialog.showModal();
      if (email) email.focus();
    });
  });

  $$("#dlg .x, #dlg .x2").forEach((button) => button.addEventListener("click", closeDialog));
  if (dialog) {
    dialog.addEventListener("click", (e) => {
      if (e.target === dialog) closeDialog();
    });
    dialog.addEventListener("cancel", () => {
      if (lenis) lenis.start();
      if (opener) opener.focus();
    });
  }

  if (email) {
    email.addEventListener("input", () => {
      if (email.getAttribute("aria-invalid") && validEmail(email.value)) {
        email.removeAttribute("aria-invalid");
        if (error) error.textContent = "";
      }
    });
  }

  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const value = email ? email.value : "";
      if (!validEmail(value)) {
        if (email) email.setAttribute("aria-invalid", "true");
        if (error) {
          error.textContent = value.trim()
            ? "That email address doesn't look right. Check it and try again."
            : "Please enter your email address.";
        }
        if (email) email.focus();
        return;
      }
      if (error) error.textContent = "";
      const endpoint = form.dataset.endpoint;
      if (!endpoint) {
        if (message) {
          message.className = "note2 show";
          message.textContent =
            "Your email looks valid, but this form isn't connected to an enrolment system yet, so nothing has been sent or saved.";
        }
        return;
      }
      const send = $("#ds");
      if (send) send.disabled = true;
      if (message) {
        message.className = "note2 show";
        message.textContent = "Sending…";
      }
      try {
        const response = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: $("#en") ? $("#en").value : "",
            email: value.trim(),
            pathway: $("#ep") ? $("#ep").value : "",
          }),
        });
        if (!response.ok) throw new Error("Request failed");
        if (message) message.textContent = "Thank you. Your details were sent.";
        form.reset();
      } catch {
        if (message) message.textContent = "Something went wrong and your details were not sent. Please try again.";
        if (send) send.disabled = false;
      }
    });
  }
})();
