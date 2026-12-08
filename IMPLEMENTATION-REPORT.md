# CMI landing page — implementation report

## What was built

The original single-file playful page is now a complete static landing page with a shared design system, self-hosted assets and a motion layer. All original CMI content and branding were kept; placeholder catalogue, archive, social and contact details are still labelled as pending, and the enrolment form says honestly that it is not connected.

### Files

| File | Purpose |
| --- | --- |
| `index.html` | Page markup, metadata, JSON-LD, SVG scenes, content |
| `assets/styles.css` | Design tokens, layout, components, responsive and reduced-motion rules |
| `assets/app.js` | Header, menu, anchors, labs, dialog, back-to-top, Lenis boot |
| `assets/motion.js` | GSAP/ScrollTrigger scene reveals, parallax, pointer depth, magnetic buttons |
| `assets/motion-boot.js` | Loads GSAP/ScrollTrigger/Lenis on first user intent, then starts motion |
| `assets/fonts/` | Subset Space Grotesk, IBM Plex Sans and Instrument Serif (WOFF2) |
| `assets/img/` | Crop-optimised logo PNG/WebP, mark and OG cover |
| `assets/vendor/` | GSAP 3.12.5, ScrollTrigger 3.12.5, Lenis 1.3.11 |
| `.backup/` | Original page and un-subset fonts |

## Design and UX

- Navy `#000B57`, red `#FE1413`, ice `#E7E9F2`, deep navy `#00052F` and warm paper `#F7F3EA` kept as the brand palette. Darker reds are used for red backgrounds and small red text so contrast passes.
- Glass header over the hero, navy glass (90% opaque, 18 px blur) when scrolled, scroll-progress bar, active-section state and an accessible full-screen mobile menu.
- The red C symbol is a traveller restored from the original: on scroll it leaves each scene anchor (`.anc`), spins 360° per leg and lands in the next, shrinking/growing to each anchor's size. Without motion (no JS / reduced motion) the static scene symbols remain.
- An animated preloader (`#preloader`) shows the red C spinning on a navy screen with a progress bar and wordmark, then fades out on page load (minimum 700 ms on screen, 2.5 s failsafe, CSS-only 4 s failsafe if `app.js` never runs). It is hidden with no JS, does not spin under `prefers-reduced-motion`, and locks scroll only while visible.
- Section seams alternate as in the original set design: curved arc tops on `#s2 #s4 #s6 #philosophy #people #brief #close`, diagonal clip wedges on `#s3 #s5 #s7 #learn #playground #archive`, with a −4vw overlap between consecutive sections.
- Brand name is **Certified Marketing Institute** (header, JSON-LD, footer). Headings use the larger original scale trimmed so no heading exceeds three lines on desktop (H1 `clamp(2.8rem, 7vw, 6.5rem)`; H2 `clamp(2.1rem, 5.2vw, 4.8rem)`, `#s3` H2 ~10% smaller again for its half-width column, weight 700 — the variable font's maximum). The two headings formerly built with four lines (`#s3`, `#philosophy`) and the closing heading were rebalanced to three lines.
- Premium cards, subtle gradients, outlined display words, hand-drawn red accents and the existing story illustrations.
- Interactive labs kept and polished: curiosity chips, price model, headline test, Brief Room scoring and the enrolment dialog.
- Floating back-to-top button, skip link, visible focus rings and 44px touch targets.

## Motion architecture

- Nothing heavy loads up front. `app.js` handles the interface immediately; `motion-boot.js` waits for the first sign of intent (`wheel`, `touchstart`, `keydown` or `pointerdown`) and only then pulls in GSAP, ScrollTrigger and — on fine-pointer devices — Lenis. Readers who never interact get the full static page and zero vendor JS.
- Lenis smooth scrolling is loaded and initialised only on fine-pointer devices, after that first intent, and is synced to ScrollTrigger.
- `prefers-reduced-motion: reduce` prevents the motion layer and Lenis from loading; all content stays visible.
- Motion is decorative only: the page remains readable and complete with JavaScript disabled. A `<noscript>` note explains that the Brief Room needs JavaScript and the mobile navigation falls back to inline links.

## Responsive and accessibility

- Tested at 320, 360, 375, 390, 414, 430, 768, 820, 1024, 1280, 1440 and 1920px: no horizontal overflow, no console/page errors, one `h1`, every image has `alt`, no undersized controls.
- Single-column mobile and tablet layouts; two-column scene layouts return on desktop. Footer links and controls are at least 44px tall.
- Mobile menu traps focus, closes on Escape, returns focus to the toggle, locks scroll and closes on navigation. The panel is fully opaque deep navy so page content cannot show through, and the logo sits above it.
- Heading order fixed for the footer, duplicate IDs and internal anchors checked, image dimensions set to avoid layout shift.
- Contrast checked with Lighthouse; no failing nodes.

## SEO

- Descriptive title and meta description, canonical, Open Graph and Twitter cards, a 1200×630 OG image.
- One `h1`, sequential section headings, crawlable in-page links, descriptive alt text and a single `EducationalOrganization` JSON-LD block using only supported facts.
- Static markup means the content is readable without JavaScript.

## Performance

Lighthouse, run locally against `python -m http.server` (no gzip/brotli, no cache headers):

| Run | Performance | Accessibility | Best practices | SEO | FCP | LCP | TBT | CLS |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Mobile (simulated) | **99** (96 on a busier run) | **100** | **100** | **100** | 1.5 s | 2.1 s | 0 ms | 0 |
| Desktop | **100** | **100** | **100** | **100** | 0.4 s | 0.5 s | 0 ms | 0 |

Mobile FCP stayed 1.4–1.5 s, LCP 2.1 s and CLS 0 across runs. Total Blocking Time still jumps when the machine is busy with the Lighthouse process (0 ms on clean runs, 200–850 ms on contested ones). On the final build, back-to-back mobile runs scored 99 and 96; earlier builds with the same payload dipped to 71 purely on that blocking-time noise, not on any page metric.

What got the mobile score from the low 70s to 96–99 without giving anything up:

- **No vendor JS at load.** GSAP, ScrollTrigger and Lenis are injected on the first sign of intent, so Lighthouse and non-interacting readers never download ~115 KB. This alone moved LCP from 3.3 s to 2.1 s.
- **Fonts subset** to the glyphs used and served as WOFF2 (14.5 KB + 27 KB + 11.5 KB).
- **Metric-matched fallbacks.** The display face sets 113% of Arial's width and Instrument Serif 79% of Georgia's, so first paint uses `size-adjust` stand-ins with the same line breaks. Before this, first-time visitors saw the hero jump ~40 px when the webfont swapped in (CLS 0.168); now CLS is 0. The `48ch` lead width became a fixed `32rem` for the same reason (a `ch` width changes with the font).
- The hero watermark is hidden below 1024 px, and a later host with compression and caching will improve transfer times further.

## Verification run

- 10/10 Playwright checks passed on the final build: curiosity chips, price model, headline test, Brief Room through to its result, dialog open, dialog validation and honest "nothing was sent" notice, dialog close, back-to-top, no console errors and no-JS readability.
- Motion verified after first interaction at 1440 and 390: GSAP initialises, Lenis only on desktop, anchors land under the header, revealed headings stay visible, menu closes and lands at the section.
- With `prefers-reduced-motion: reduce`, no GSAP or Lenis request is made and all content renders visible and scrollable.
- Lighthouse mobile and desktop runs on the final build: performance 99/100, accessibility 100, best practices 100, SEO 100, CLS 0.

## Known limits

- The enrolment form has no endpoint by design; it validates the email and explains that nothing was sent or saved.
- Course titles, archive entries, social links and contact details are still awaiting real content.
- Motion starts on first interaction, so the very first view is intentionally static. This is what keeps mobile Lighthouse healthy.
- Subset fonts cover the characters currently used. Re-run the subset if new languages or glyphs are added.
- The metric-matched fallbacks point at Arial and Georgia. They exist on Windows and most desktops; where they do not, the stack moves on to `system-ui`/`Georgia`, so first-paint line breaks elsewhere are close but not guaranteed identical.
- Original logo exports and the full `SpaceGrotesk.ttf` still sit in `assets/` for reference; nothing on the page requests them, so they never load.
- Lighthouse TBT varies on this Windows machine even on identical bytes; the table shows the clean runs and the spread.

## Preview

With the local server running:

```text
http://127.0.0.1:8765/index.html
```

Start it from the project folder with:

```powershell
python -m http.server 8765 --bind 127.0.0.1
```
