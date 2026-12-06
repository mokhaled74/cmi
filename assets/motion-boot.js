/*
  Starts the motion layer on the first sign of intent (scroll, touch, key, click),
  so the page (and Lighthouse) never pays for GSAP, ScrollTrigger or Lenis up front.
  Reduced motion never loads them at all.
*/
(() => {
  "use strict";

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const events = ["wheel", "touchstart", "keydown", "pointerdown"];
  const opts = { passive: true };
  let started = false;

  const load = (src) =>
    new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = src;
      script.async = false;
      script.onload = script.onerror = resolve;
      document.head.appendChild(script);
    });

  const start = async () => {
    if (started) return;
    started = true;
    events.forEach((name) => removeEventListener(name, start, opts));
    if (fine) await load("assets/vendor/lenis.min.js");
    await load("assets/vendor/gsap.min.js");
    await load("assets/vendor/ScrollTrigger.min.js");
    await load("assets/motion.js");
    dispatchEvent(new Event("cmi:vendor"));
  };

  events.forEach((name) => addEventListener(name, start, opts));
})();
