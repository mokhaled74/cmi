/*
  CMI — motion layer
  GSAP + ScrollTrigger. Every scene is decorative: content stays readable
  and complete if this file never runs.
*/
(() => {
  "use strict";

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* one observer decides which scenes are alive */
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.target.classList.toggle("live", e.isIntersecting)),
      { rootMargin: "15% 0px" }
    );
    $$(".stage").forEach((stage) => io.observe(stage));
  }

  if (reduceMotion || !window.gsap || !window.ScrollTrigger) return;

  const H = document.documentElement;
  H.classList.add("js-m");
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  const K = (stage) => () => stage.clientWidth / Number(stage.dataset.w || stage.clientWidth);
  const U = (stage, n) => () => (n * stage.clientWidth) / Number(stage.dataset.w || stage.clientWidth);
  const ST = (selector) => $(selector + " .stage");
  const sc = (trigger, extra = {}) =>
    gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: Object.assign(
        { trigger, start: "top 80%", end: "bottom 30%", scrub: 0.8, invalidateOnRefresh: true },
        extra
      ),
    });
  const once = (el, fn, start = "top 72%") => {
    if (typeof el === "string") el = $(el);
    if (!el) return;
    if (el.getBoundingClientRect().top < innerHeight) {
      fn();
      return;
    }
    ScrollTrigger.create({ trigger: el, start, once: true, onEnter: fn });
  };

  /* ---------- headlines ---------- */
  const EO = "expo.out";
  $$("main h2").forEach((heading) => {
    const lines = [...heading.querySelectorAll(".ln")];
    lines.forEach((line, i) => {
      const words = [...line.querySelectorAll(".w")];
      const mode = i % 3;
      gsap.set(
        words,
        mode === 1
          ? { xPercent: (i % 2 ? 1 : -1) * 80, yPercent: 25, opacity: 0 }
          : { yPercent: 115, rotation: mode === 2 ? 5 : 0, transformOrigin: "0 100%" }
      );
    });
    once(
      heading,
      () => {
        lines.forEach((line, i) =>
          gsap.to(line.querySelectorAll(".w"), {
            xPercent: 0,
            yPercent: 0,
            rotation: 0,
            opacity: 1,
            duration: 1.35,
            ease: EO,
            stagger: 0.07,
            delay: i * 0.13,
            clearProps: "transform,opacity",
          })
        );
        heading.querySelectorAll(".scr path").forEach((path, i) =>
          gsap.fromTo(
            path,
            { strokeDashoffset: 1 },
            { strokeDashoffset: 0, duration: 0.9, ease: "power2.inOut", delay: 0.95 + i * 0.2 }
          )
        );
      },
      "top 86%"
    );
    if (lines.length > 1 && innerWidth > 900) {
      lines.forEach((line, i) =>
        gsap.fromTo(
          line,
          { x: () => (i % 2 ? 1 : -1) * -innerWidth * 0.022 },
          {
            x: () => (i % 2 ? 1 : -1) * innerWidth * 0.022,
            ease: "none",
            scrollTrigger: {
              trigger: heading.closest("section"),
              start: "top bottom",
              end: "bottom top",
              scrub: true,
              invalidateOnRefresh: true,
            },
          }
        )
      );
    }
  });

  $$(".gn").forEach((ghost) =>
    gsap.fromTo(
      ghost,
      { yPercent: -14 },
      {
        yPercent: 14,
        ease: "none",
        scrollTrigger: {
          trigger: ghost.closest("section"),
          start: "top bottom",
          end: "bottom top",
          scrub: true,
        },
      }
    )
  );

  /* ---------- the red symbol is a traveller: it leaves each scene and lands in the next ---------- */
  const tv = $("#tv");
  const anchors = $$(".anc");
  if (tv && anchors.length) {
    let AP = [];
    const measure = () => {
      AP = anchors.map((a) => {
        const r = a.getBoundingClientRect();
        return { x: r.left + r.width / 2 + scrollX, y: r.top + r.height / 2 + scrollY, w: r.width };
      });
    };
    const e2 = (p) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);
    const es = (p) => 0.5 - Math.cos(Math.PI * p) / 2;
    const place = () => {
      const s = scrollY;
      const vh = innerHeight;
      const n = AP.length;
      if (!n) return;
      let i = 0;
      while (i < n - 1 && s > AP[i + 1].y - vh * 0.5) i++;
      const a = AP[i];
      const b = AP[Math.min(i + 1, n - 1)];
      let p = 0;
      if (i < n - 1)
        p = Math.max(0, Math.min(1, (s - (a.y - vh * 0.5)) / (b.y - vh * 0.5 - (a.y - vh * 0.5))));
      let op = 1;
      if (i === n - 2) {
        op = p < 0.1 ? 1 - p / 0.1 : p > 0.86 ? (p - 0.86) / 0.14 : 0;
      }
      tv.style.opacity = op;
      const y = a.y + (b.y - a.y) * e2(p);
      const x = a.x + (b.x - a.x) * es(p);
      const w = a.w + (b.w - a.w) * es(p);
      tv.style.transform = `translate3d(${x - 140}px, ${y - (140 * 495) / 508}px, 0) rotate(${360 * (i + es(p))}deg) scale(${w / 280})`;
    };
    ScrollTrigger.create({ start: 0, end: "max", onUpdate: place });
    ScrollTrigger.addEventListener("refresh", () => {
      measure();
      place();
    });
    measure();
    place();
  }

  /* ---------- opening ---------- */
  const s1 = ST("#s1");
  let introPlayed = false;

  const intro = () => {
    if (introPlayed) return;
    introPlayed = true;
    const timeline = gsap.timeline();
    timeline
      .from(
        s1.querySelectorAll(".crate"),
        { y: () => -160 * K(s1)(), rotation: -18, opacity: 0, duration: 1.1, ease: "back.out(1.3)" },
        0.35
      )
      .from(
        s1.querySelectorAll(".mk"),
        {
          x: () => 200 * K(s1)(),
          duration: 1.8,
          ease: "power2.out",
          onStart: () => s1.querySelector(".mk")?.classList.add("mv"),
          onComplete: () => s1.querySelector(".mk")?.classList.remove("mv"),
        },
        0.2
      );
  };

  intro();

  sc("#s1", { start: "top top", end: "bottom top" })
    .to("#s1 h1 .lm:nth-child(1)", { x: -30 }, 0)
    .to("#s1 h1 .lm:nth-child(2)", { x: 40 }, 0)
    .to(s1.querySelectorAll(".crate"), { x: () => -70 * K(s1)(), rotation: -10 }, 0)
    .to(s1.querySelectorAll(".mk"), { x: () => 30 * K(s1)() }, 0);

  /* ---------- 2 curiosity ---------- */
  const s2 = ST("#s2");
  gsap.set(s2.querySelectorAll(".qp"), { attr: { "stroke-dasharray": 1, "stroke-dashoffset": 1 } });
  gsap.set(s2.querySelectorAll(".door"), { y: 50, opacity: 0 });
  once(s2, () =>
    gsap
      .timeline()
      .to(s2.querySelectorAll(".qp"), { attr: { "stroke-dashoffset": 0 }, duration: 1.5, ease: "power2.inOut" })
      .to(s2.querySelectorAll(".door"), { y: 0, opacity: 1, duration: 1, ease: "power3.out", stagger: 0.18 }, 0.3)
      .from("#s2 .q button", { clipPath: "inset(0 100% 0 0)", duration: 0.7, ease: "power3.out", stagger: 0.08 }, 0.9)
  );
  sc("#s2").fromTo(s2.querySelectorAll(".qm"), { rotation: -3 }, { rotation: 3 }, 0);

  /* ---------- 3 the consumer's mind ---------- */
  const s3 = ST("#s3");
  const walker = s3.querySelector(".wk");
  const labels = [...s3.querySelectorAll(".lbl")];
  gsap.set(s3.querySelectorAll(".mz"), { attr: { "stroke-dasharray": 1, "stroke-dashoffset": 1 } });
  const WP = [
    [160, 0],
    [160, 60],
    [50, 60],
    [50, 130],
    [250, 130],
    [250, 0],
  ];
  const t3 = sc("#s3");
  t3.fromTo(
    s3.querySelectorAll(".head"),
    { y: () => -24 * K(s3)() },
    { y: () => 24 * K(s3)(), duration: 1 },
    0
  ).to(s3.querySelectorAll(".mz"), { attr: { "stroke-dashoffset": 0 }, duration: 0.3 }, 0.05);
  WP.forEach(([x, y], i) => t3.to(walker, { x: U(s3, x), y: U(s3, y), duration: 0.1 }, 0.3 + i * 0.1));
  [
    [labels[0], 0.33],
    [labels[2], 0.52],
    [labels[1], 0.76],
  ].forEach(([label, time]) => {
    if (!label) return;
    t3.fromTo(
      label,
      { scale: 1 },
      { scale: 1.35, transformOrigin: "0 50%", duration: 0.06, yoyo: true, repeat: 1, ease: "power1.inOut" },
      time
    );
  });
  ScrollTrigger.create({
    trigger: "#s3",
    start: "top 55%",
    end: "bottom 40%",
    onUpdate: (self) =>
      walker?.classList.toggle(
        "mv",
        self.progress > 0.12 && self.progress < 0.9 && Math.abs(self.getVelocity()) > 30
      ),
  });

  /* ---------- 4 market ---------- */
  const s4 = ST("#s4");
  const products = [...s4.querySelectorAll(".pr")];
  const loud = s4.querySelector(".loud");
  const tag = s4.querySelector(".tag");
  gsap.set([...products, loud], { opacity: 0 });
  gsap.set(tag, { rotation: 24, transformOrigin: "50% 0%", opacity: 0 });
  once(s4, () =>
    gsap
      .timeline()
      .to(products, { opacity: 1, duration: 0.01, stagger: 0.12 }, 0)
      .from(products, { y: () => -90 * K(s4)(), duration: 0.9, ease: "bounce.out", stagger: 0.12 }, 0)
      .to(loud, { opacity: 1, duration: 0.01 }, 0.5)
      .from(loud, { scale: 0.7, transformOrigin: "50% 100%", duration: 1, ease: "back.out(1.6)" }, 0.5)
      .to(tag, { opacity: 1, rotation: 0, duration: 1.6, ease: "elastic.out(1,.35)" }, 0.9)
  );
  sc("#s4")
    .fromTo(loud, { y: () => 10 * K(s4)() }, { y: () => -14 * K(s4)(), duration: 1 }, 0)
    .fromTo(products, { y: 0 }, { y: () => -6 * K(s4)(), duration: 1, stagger: 0.1 }, 0)
    .fromTo(tag, { x: 0 }, { x: () => -14 * K(s4)(), duration: 1 }, 0);

  /* ---------- 5 brand laboratory ---------- */
  const s5 = ST("#s5");
  const letter = [...s5.querySelectorAll(".bw")];
  const box = [...s5.querySelectorAll(".bd")];
  const lid = [...s5.querySelectorAll(".ld")];
  const swatches = [...s5.querySelectorAll(".sw")];
  const maker5 = [...s5.querySelectorAll(".mk")];
  gsap.set([...letter, ...box, ...lid, ...swatches], { opacity: 0 });
  once(s5, () => {
    const k = K(s5);
    gsap
      .timeline()
      .to(letter, { opacity: 1, duration: 0.01 }, 0)
      .from(letter, { y: () => -140 * k(), rotation: -30, duration: 1.2, ease: "power3.out" }, 0)
      .to(box, { opacity: 1, duration: 0.01 }, 0.3)
      .from(box, { y: () => 70 * k(), duration: 1, ease: "power3.out" }, 0.3)
      .to(lid, { opacity: 1, duration: 0.01 }, 0.8)
      .from(lid, { y: () => -110 * k(), duration: 1, ease: "back.out(1.1)" }, 0.8)
      .to(swatches, { opacity: 1, duration: 0.01, stagger: 0.12 }, 1)
      .from(swatches, { y: () => 60 * k(), duration: 0.8, ease: "power3.out", stagger: 0.12 }, 1)
      .from(
        maker5,
        {
          x: () => -70 * k(),
          duration: 1.4,
          ease: "power2.out",
          onStart: () => maker5[0]?.classList.add("mv"),
          onComplete: () => maker5[0]?.classList.remove("mv"),
        },
        0.2
      );
  });

  const words = ["name", "voice", "colour", "promise", "symbol", "story"];
  const morphWord = $("#mw");
  const CH = "abcdefghjklmnoprstuvwxyz";
  let wordIndex = 0;
  let morphTimer;
  if (morphWord && "IntersectionObserver" in window) {
    new IntersectionObserver(
      (entries) => {
        clearInterval(morphTimer);
        if (!entries[0].isIntersecting) return;
        morphTimer = setInterval(() => {
          const next = words[++wordIndex % words.length];
          let frame = 0;
          const scramble = setInterval(() => {
            frame++;
            morphWord.textContent = [...next]
              .map((char, i) => (frame / 1.3 > i + 1 ? char : CH[Math.floor(Math.random() * CH.length)]))
              .join("");
            if (frame > next.length * 1.3 + 2) {
              morphWord.textContent = next;
              clearInterval(scramble);
            }
          }, 45);
        }, 2800);
      }
    ).observe(morphWord);
  }

  /* ---------- 6 data ---------- */
  const s6 = ST("#s6");
  const bars = [...s6.querySelectorAll(".bar")];
  const line = s6.querySelector(".stage .ln");
  const plane = s6.querySelector(".plane");
  const maker6 = s6.querySelector(".mk");
  gsap.set(s6, { perspective: 900 });
  gsap.set(bars, { transformOrigin: "50% 100%" });
  const LP = [
    [40, 300],
    [190, 250],
    [300, 190],
    [420, 240],
    [560, 110],
    [760, 40],
  ];
  const t6 = sc("#s6");
  t6.fromTo(
    plane,
    { rotationX: 28, transformOrigin: "50% 100%" },
    { rotationX: 0, duration: 0.45, ease: "power2.out" },
    0
  )
    .fromTo(bars, { scaleY: 0 }, { scaleY: 1, duration: 0.3, stagger: 0.06, ease: "power2.out" }, 0)
    .fromTo(line, { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 0.62 }, 0.12)
    .fromTo(s6.querySelectorAll(".pie"), { rotation: -80 }, { rotation: 0, duration: 0.6 }, 0);
  LP.forEach(([x, y], i) =>
    t6.to(maker6, { x: U(s6, x - 20 - 500), y: U(s6, y - 66 - 258), duration: 0.124 }, 0.12 + i * 0.124)
  );
  ScrollTrigger.create({
    trigger: "#s6",
    start: "top 55%",
    end: "bottom 40%",
    onUpdate: (self) =>
      maker6?.classList.toggle(
        "mv",
        self.progress > 0.1 && self.progress < 0.85 && Math.abs(self.getVelocity()) > 30
      ),
  });

  /* ---------- 7 campaign factory ---------- */
  const s7 = ST("#s7");
  const items = [1, 2, 3].map((n) => s7.querySelector(".it" + n));
  const burst = s7.querySelector(".burst");
  const maker7 = s7.querySelector(".mk");
  const steps = [...document.querySelectorAll("#s7 .steps > div")];
  const t7 = sc("#s7", { end: "bottom 35%" });
  t7.fromTo(items[0], { scale: 0 }, { scale: 1, duration: 0.08, ease: "back.out(2)" }, 0)
    .fromTo(
      items[1],
      { x: U(s7, -230), scale: 0.2, opacity: 0 },
      { x: 0, scale: 1, opacity: 1, duration: 0.22, ease: "power1.out" },
      0.1
    )
    .fromTo(
      items[2],
      { x: U(s7, -215), scale: 0.2, opacity: 0 },
      { x: 0, scale: 1, opacity: 1, duration: 0.22, ease: "power1.out" },
      0.4
    )
    .fromTo(burst, { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.08, ease: "back.out(2.5)" }, 0.68)
    .fromTo(maker7, { y: 0 }, { y: U(s7, -22), duration: 0.04, yoyo: true, repeat: 1, ease: "power2.out" }, 0.69);
  ScrollTrigger.create({
    trigger: "#s7",
    start: "top 80%",
    end: "bottom 35%",
    onUpdate: (self) => {
      const n = self.progress < 0.1 ? -1 : self.progress < 0.38 ? 0 : self.progress < 0.64 ? 1 : self.progress < 0.72 ? 2 : 3;
      steps.forEach((step, i) => step.classList.toggle("on", i <= n));
    },
  });

  /* ---------- small surprises ---------- */
  const maker4 = s4.querySelector(".mk");
  const parcel = s4.querySelector(".parcel");
  sc("#s4", { start: "top 70%", end: "bottom 40%" })
    .fromTo(maker4, { x: 0 }, { x: U(s4, -290), duration: 1, ease: "power1.inOut" }, 0)
    .fromTo(parcel, { x: 0, rotation: -5 }, { x: U(s4, 610), rotation: 5, duration: 1 }, 0);
  ScrollTrigger.create({
    trigger: "#s4",
    start: "top 60%",
    end: "bottom 45%",
    onUpdate: (self) =>
      maker4?.classList.toggle(
        "mv",
        Math.abs(self.getVelocity()) > 30 && self.progress > 0.05 && self.progress < 0.95
      ),
  });

  const palette = ["#000B57", "#FE1413", "#E7E9F2"];
  swatches.forEach((swatch, i) => {
    const paint = () => s5.style.setProperty("--bx", palette[i]);
    swatch.addEventListener("pointerenter", paint);
    swatch.addEventListener("click", paint);
  });

  const glyphs = ["?", "!", "%", "+", "✦"];
  const bubble = (el, glyph) => {
    const r = el.getBoundingClientRect();
    const b = document.createElement("span");
    b.className = "bub";
    b.textContent = glyph || glyphs[Math.floor(Math.random() * glyphs.length)];
    b.style.left = r.left + r.width / 2 + scrollX + "px";
    b.style.top = r.top + scrollY - 8 + "px";
    document.body.appendChild(b);
    gsap.fromTo(
      b,
      { y: 0, opacity: 0, scale: 0.4, rotation: -14 },
      { y: -56, opacity: 1, scale: 1, rotation: 7, duration: 0.55, ease: "power3.out" }
    );
    gsap.to(b, {
      y: -96,
      opacity: 0,
      duration: 0.6,
      delay: 0.55,
      ease: "power2.in",
      onComplete: () => b.remove(),
    });
  };

  $$(".mk").forEach((marketer) =>
    marketer.addEventListener("click", () => {
      bubble(marketer);
      gsap.fromTo(marketer, { rotation: -8 }, { rotation: 0, duration: 0.7, ease: "elastic.out(1,.4)" });
    })
  );
  $$("#s2 .door").forEach((door) => {
    let last = 0;
    door.addEventListener("pointerenter", () => {
      if (performance.now() - last < 700) return;
      last = performance.now();
      bubble(door, "?");
    });
  });

  /* ---------- closing ---------- */
  const s8 = ST("#close");
  const crate8 = [...s8.querySelectorAll(".crate")];
  const maker8 = [...s8.querySelectorAll(".mk")];
  const burst8 = s8.querySelector(".burst");
  gsap.set(crate8, { opacity: 0 });
  gsap.set(burst8, { scale: 0, opacity: 0, transformOrigin: "50% 50%" });
  once(
    "#close",
    () => {
      const k = K(s8);
      gsap
        .timeline()
        .to(crate8, { opacity: 1, duration: 0.01 }, 0)
        .from(crate8, { y: () => -140 * k(), rotation: -14, duration: 1.1, ease: "back.out(1.3)" }, 0)
        .from(
          maker8,
          {
            x: () => 180 * k(),
            duration: 1.8,
            ease: "power2.out",
            onStart: () => maker8[0]?.classList.add("mv"),
            onComplete: () => maker8[0]?.classList.remove("mv"),
          },
          0.15
        )
        .from("#close .cta-row > *", { yPercent: 60, opacity: 0, duration: 0.9, ease: EO, stagger: 0.1 }, 0.9);
    },
    "top 60%"
  );
  ScrollTrigger.create({
    trigger: "#close .stage",
    start: "top 55%",
    once: true,
    onEnter: () => {
      gsap
        .timeline({ delay: 0.35 })
        .to(burst8, { scale: 1, opacity: 1, duration: 0.7, ease: "back.out(2)" })
        .to(burst8, { scale: 1.25, opacity: 0, duration: 0.9, ease: "power2.out" }, 0.7)
        .to(maker8, { y: () => -22 * K(s8)(), duration: 0.22, yoyo: true, repeat: 1, ease: "power2.out" }, 0.25);
    },
  });

  /* ---------- magnetic buttons ---------- */
  if (fine) {
    $$(".nav-cta, .hero-actions .btn, .cta-row .btn, .pc .cta").forEach((button) => {
      const xTo = gsap.quickTo(button, "x", { duration: 0.4, ease: "power3" });
      const yTo = gsap.quickTo(button, "y", { duration: 0.4, ease: "power3" });
      button.addEventListener("pointermove", (e) => {
        const r = button.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * 0.2);
        yTo((e.clientY - r.top - r.height / 2) * 0.28);
      });
      button.addEventListener("pointerleave", () => {
        xTo(0);
        yTo(0);
      });
    });
  }

  /* ---------- pointer depth ---------- */
  if (fine) {
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let running = false;
    let idleAt = 0;

    const loop = () => {
      currentX += (targetX - currentX) * 0.08;
      currentY += (targetY - currentY) * 0.08;
      $$(".stage.live").forEach((stage) => {
        stage.querySelectorAll("[data-d]").forEach((el) => {
          const depth = Number(el.dataset.d);
          el.style.translate = `${(currentX * depth).toFixed(2)}px ${(currentY * depth * 0.6).toFixed(2)}px`;
          if (el.classList.contains("mk")) el.style.rotate = (currentX * 4).toFixed(2) + "deg";
        });
      });
      if (Math.abs(targetX - currentX) + Math.abs(targetY - currentY) < 0.002 && performance.now() - idleAt > 900) {
        gsap.ticker.remove(loop);
        running = false;
      }
    };

    addEventListener(
      "pointermove",
      (e) => {
        targetX = (e.clientX / innerWidth) * 2 - 1;
        targetY = (e.clientY / innerHeight) * 2 - 1;
        idleAt = performance.now();
        if (!running) {
          running = true;
          gsap.ticker.add(loop);
        }
        const attention = $$(".stage.live .att");
        if (attention.length) {
          const rects = attention.map((el) => el.getBoundingClientRect());
          let best = -1;
          let bestDistance = 1e9;
          rects.forEach((r, i) => {
            const d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
            if (d < bestDistance) {
              bestDistance = d;
              best = i;
            }
          });
          attention.forEach((el, i) => (el.style.scale = bestDistance < 260 ? (i === best ? 1.1 : 0.96) : 1));
        }
      },
      { passive: true }
    );
  }

  addEventListener("load", () => ScrollTrigger.refresh());
})();
