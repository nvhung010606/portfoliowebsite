// Deck viewer — shows a deck full screen, on the page, when a strip (deck-strip.js) asks for it.
//
// Slides are images (assets/decks/<id>/01.webp …, made by scripts/render-deck.py), so
// a 70-page deck opens instantly: only the slide being read and its neighbours load.
// Move with the arrows, keyboard or a swipe; click or tap a slide to zoom.
// Every slide has its own link, e.g. …/#deck-otis-12, and the Back button closes it.

const pad = (n) => String(n).padStart(2, "0");
const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;

export function initDeckViewer() {
  const decks = new Map(Array.from(document.querySelectorAll("[data-deck]"), (el) => [el.dataset.deck, el]));
  if (!decks.size) return;

  const dialog = document.createElement("dialog");
  dialog.className = "viewer";
  dialog.innerHTML = `
    <div class="viewer__stage"><img class="viewer__slide" alt="" /></div>
    <div class="viewer__bar">
      <button type="button" class="viewer__btn" data-prev aria-label="Previous slide">${icon("m15 18-6-6 6-6")}</button>
      <button type="button" class="viewer__btn" data-close aria-label="Exit full screen">${icon("M20 9h-5V4M4 15h5v5M15 9l6-6M9 15l-6 6")}</button>
      <button type="button" class="viewer__btn" data-next autofocus aria-label="Next slide">${icon("m9 18 6-6-6-6")}</button>
      <span class="visually-hidden" role="status"></span>
    </div>`;
  document.body.appendChild(dialog);
  const $ = (selector) => dialog.querySelector(selector);
  const [stage, slide, status, prev, next] =
    [".viewer__stage", ".viewer__slide", "[role=status]", "[data-prev]", "[data-next]"].map($);

  let deck = "";
  let name = "";
  let page = 1;
  let total = 1;
  let openedHere = false; // true when opening added a history entry we can go back from
  let leaving = false; // true between history.back() and its popstate
  let urlTimer = 0;
  let lastKey = 0;
  const preloaded = new Set();

  const src = (n) => `assets/decks/${deck}/${pad(n)}.webp`;
  const preload = (n) => {
    if (n < 1 || n > total || preloaded.has(src(n))) return;
    preloaded.add(src(n));
    new Image().src = src(n);
  };

  const zoom = (on, x = 0.5, y = 0.5) => {
    dialog.classList.toggle("is-zoomed", on);
    stage.tabIndex = on ? 0 : -1; // while zoomed, Tab reaches the slide so the arrow keys can pan it
    if (on) stage.scrollTo((stage.scrollWidth - stage.clientWidth) * x, (stage.scrollHeight - stage.clientHeight) * y);
  };

  const show = (n) => {
    page = Math.min(Math.max(n, 1), total);
    zoom(false);
    slide.src = src(page);
    slide.alt = status.textContent = `${name}, slide ${page} of ${total}`;
    // aria-disabled, not disabled: a disabled button drops focus and mutes the arrow keys
    prev.setAttribute("aria-disabled", String(page === 1));
    next.setAttribute("aria-disabled", String(page === total));
    // Browsers limit address changes, so wait until the reader settles on a slide
    clearTimeout(urlTimer);
    urlTimer = setTimeout(() => {
      if (dialog.open) history.replaceState(history.state, "", `#deck-${deck}-${page}`);
    }, 200);
  };
  slide.addEventListener("load", () => { preload(page + 1); preload(page - 1); preload(page + 2); });

  const open = (id, n) => {
    const el = decks.get(id);
    if (!el) return;
    deck = id;
    total = +el.dataset.slides;
    name = el.closest("article").querySelector("h3").textContent;
    dialog.setAttribute("aria-label", `${name} slides`);
    slide.style.setProperty("--ratio", el.dataset.ratio);
    if (!dialog.open) dialog.showModal();
    show(n);
  };
  const close = () => {
    if (openedHere) { openedHere = false; leaving = true; history.back(); } // popstate closes the dialog
    else if (!leaving) { history.replaceState(null, "", location.pathname + location.search); dialog.close(); }
  };

  const fromHash = () => {
    const match = /^#deck-([a-z]+)(?:-(\d+))?$/.exec(location.hash);
    if (match && decks.has(match[1])) open(match[1], +(match[2] || 1));
    else if (dialog.open) dialog.close();
  };

  decks.forEach((el, id) => el.addEventListener("deck:open", ({ detail: n }) => {
    history.pushState(null, "", `#deck-${id}-${n}`);
    openedHere = true;
    open(id, n);
  }));
  window.addEventListener("popstate", () => { openedHere = leaving = false; fromHash(); });
  dialog.addEventListener("cancel", (e) => { e.preventDefault(); close(); }); // Esc
  dialog.addEventListener("close", () => {
    clearTimeout(urlTimer);
    slide.removeAttribute("src");
    decks.get(deck).dispatchEvent(new CustomEvent("deck:closed", { detail: page })); // the strip catches up
  });

  $("[data-close]").addEventListener("click", close);
  prev.addEventListener("click", () => show(page - 1));
  next.addEventListener("click", () => show(page + 1));
  slide.addEventListener("click", (e) => {
    const r = slide.getBoundingClientRect();
    zoom(!dialog.classList.contains("is-zoomed"), (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  });
  onSwipe(stage, (step) => {
    const pinched = window.visualViewport && visualViewport.scale > 1.01;
    if (!pinched && !dialog.classList.contains("is-zoomed")) show(page + step);
  });
  document.addEventListener("keydown", (e) => {
    if (!dialog.open || e.target === stage || e.altKey || e.ctrlKey || e.metaKey) return;
    const to = { ArrowLeft: page - 1, ArrowRight: page + 1, PageUp: page - 1, PageDown: page + 1, Home: 1, End: total }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    if (e.repeat && e.timeStamp - lastKey < 90) return; // holding an arrow flips at a readable pace
    lastKey = e.timeStamp;
    show(to);
  });

  fromHash();
}

// Calls back with 1 (swiped left, so next) or -1. The element needs touch-action: pan-y.
function onSwipe(el, callback) {
  let start = null;
  el.addEventListener("pointerdown", (e) => {
    start = e.pointerType === "mouse" || !e.isPrimary ? null : { x: e.clientX, y: e.clientY };
  });
  el.addEventListener("pointercancel", () => { start = null; });
  el.addEventListener("pointerup", (e) => {
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    start = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) callback(dx < 0 ? 1 : -1);
  });
}
