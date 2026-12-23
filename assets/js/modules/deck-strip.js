// Deck strips — every [data-deck] becomes a row of slides you swipe, scroll or step through
// on the page. Only the slides near the one on show are downloaded.
const pad = (n) => String(n).padStart(2, "0");
const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;

export function initDeckStrips() {
  document.querySelectorAll("[data-deck]").forEach((el) => {
    const { deck, slides, ratio } = el.dataset;
    const total = +slides;
    const name = el.closest("article").querySelector("h3").textContent;
    el.style.setProperty("--ratio", ratio);
    el.innerHTML = `
      <div class="deck__strip" tabindex="0" role="group" aria-label="${name} slides. Use the arrow keys."></div>
      <div class="deck__controls">
        <button type="button" class="viewer__btn" data-prev aria-label="Previous slide">${icon("m15 18-6-6 6-6")}</button>
        <button type="button" class="viewer__btn" data-full aria-label="Full screen">${icon("M15 4h5v5M9 20H4v-5M20 4l-6 6M4 20l6-6")}</button>
        <button type="button" class="viewer__btn" data-next aria-label="Next slide">${icon("m9 18 6-6-6-6")}</button>
      </div>`;
    const $ = (selector) => el.querySelector(selector);
    const [strip, prev, next] = [".deck__strip", "[data-prev]", "[data-next]"].map($);
    const images = Array.from({ length: total }, () => {
      const img = document.createElement("img");
      img.className = "deck__slide";
      img.decoding = "async";
      return img;
    });
    strip.append(...images);

    let page = 1;
    let near = false; // true once the strip is close to the screen
    const load = () => {
      if (!near) return;
      for (let n = Math.max(1, page - 1); n <= Math.min(total, page + 2); n++) {
        const img = images[n - 1];
        if (img.src) continue;
        img.sizes = `${Math.ceil(strip.clientWidth)}px`;
        img.srcset = `assets/decks/${deck}/small/${pad(n)}.webp 1440w, assets/decks/${deck}/${pad(n)}.webp 2880w`;
        img.src = `assets/decks/${deck}/${pad(n)}.webp`;
        img.alt = `${name}, slide ${n} of ${total}`; // set with the image, or browsers draw a broken-image icon
      }
    };
    const step = () => images[1].offsetLeft - images[0].offsetLeft;
    const mark = (n) => {
      page = n;
      prev.setAttribute("aria-disabled", String(n === 1));
      next.setAttribute("aria-disabled", String(n === total));
      load();
    };
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const go = (n, smooth = true) => {
      const to = Math.min(Math.max(n, 1), total);
      const glide = smooth && !calm.matches && Math.abs(to - page) < 4; // long jumps go straight there
      mark(to);
      strip.scrollTo({ left: (to - 1) * step(), behavior: glide ? "smooth" : "instant" });
    };

    let frame = 0;
    let target = 0; // while the arrows glide to a slide, ignore the slides passed on the way
    strip.addEventListener("scroll", () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const at = Math.min(Math.max(Math.round(strip.scrollLeft / step()) + 1, 1), total);
        if (target && at !== target) return;
        target = 0;
        if (at !== page) mark(at);
      });
    }, { passive: true });
    const press = (n) => { target = Math.min(Math.max(n, 1), total); go(target); };
    ["pointerdown", "wheel", "touchstart"].forEach((type) => strip.addEventListener(type, () => { target = 0; }, { passive: true }));

    prev.addEventListener("click", () => press(page - 1));
    next.addEventListener("click", () => press(page + 1));
    strip.addEventListener("keydown", (e) => {
      const to = { ArrowLeft: page - 1, ArrowRight: page + 1, Home: 1, End: total }[e.key];
      if (to === undefined || e.altKey || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      press(to);
    });
    const full = (n) => el.dispatchEvent(new CustomEvent("deck:open", { detail: n }));
    $("[data-full]").addEventListener("click", () => full(page));
    strip.addEventListener("click", (e) => {
      if (images.includes(e.target)) full(page);
    });
    el.addEventListener("deck:closed", ({ detail }) => { target = 0; go(detail, false); });
    new ResizeObserver(() => { target = 0; go(page, false); }).observe(strip);

    new IntersectionObserver(([entry], observer) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      near = true;
      load();
    }, { rootMargin: "500px 0px" }).observe(el);
    mark(1);
  });
}
