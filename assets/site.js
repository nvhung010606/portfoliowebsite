(() => {
"use strict";
const M = [];
M[0] = (() => {
const pad = (n) => String(n).padStart(2, "0");
const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
function initDeckViewer() {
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
prev.setAttribute("aria-disabled", String(page === 1));
next.setAttribute("aria-disabled", String(page === total));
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
return { initDeckViewer };
})();
M[1] = (() => {
const pad = (n) => String(n).padStart(2, "0");
const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
function initDeckStrips() {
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
return { initDeckStrips };
})();
M[2] = (() => {
function initCopyEmail() {
const buttons = document.querySelectorAll("[data-copy]");
if (!buttons.length) return;
const pill = document.createElement("span");
pill.className = "copy-pill";
pill.setAttribute("aria-hidden", "true");
const status = document.createElement("span"); // tells screen readers the result, and only that
status.className = "visually-hidden";
status.setAttribute("role", "status");
document.body.append(pill, status);
let resetTimer;
const moveTo = (x, y) => {
pill.style.setProperty("--x", `${x}px`);
pill.style.setProperty("--y", `${y}px`);
};
const copy = async (text) => {
try {
await navigator.clipboard.writeText(text);
return true;
} catch {
const ta = document.createElement("textarea");
ta.value = text;
ta.style.cssText = "position:fixed;opacity:0";
document.body.appendChild(ta);
ta.select();
let ok = false;
try { ok = document.execCommand("copy"); } catch { /* reported below */ }
ta.remove();
return ok;
}
};
buttons.forEach((btn) => {
let hovering = false;
const reset = () => {
pill.textContent = "Copy";
pill.classList.toggle("is-visible", hovering);
};
btn.addEventListener("pointerenter", (e) => {
if (e.pointerType !== "mouse") return;
hovering = true;
clearTimeout(resetTimer);
moveTo(e.clientX, e.clientY - 30);
reset();
});
btn.addEventListener("pointermove", (e) => { if (hovering) moveTo(e.clientX, e.clientY - 30); });
btn.addEventListener("pointerleave", () => {
if (!hovering) return;
hovering = false;
clearTimeout(resetTimer);
reset();
});
btn.addEventListener("click", async (e) => {
e.preventDefault(); // without JavaScript this is a plain mailto link
const ok = await copy(btn.dataset.copy || "");
if (!hovering) {
const r = btn.getBoundingClientRect();
moveTo(r.left + r.width / 2, r.top - 22);
}
status.textContent = pill.textContent = ok ? "Copied!" : "Couldn't copy";
pill.classList.add("is-visible");
clearTimeout(resetTimer);
resetTimer = setTimeout(reset, 1800);
});
});
}
return { initCopyEmail };
})();
M[3] = (() => {
function initMotion() {
document.documentElement.classList.add("has-motion");
const observer = new IntersectionObserver((entries) => {
entries.forEach((e) => e.target.classList.toggle("is-live", e.isIntersecting));
}, { rootMargin: "80px 0px" });
document.querySelectorAll(".scene").forEach((scene) => observer.observe(scene));
}
return { initMotion };
})();
M[4] = (() => {
function initRoles() {
const list = document.querySelector("[data-roles]");
const stage = document.querySelector("[data-stage]");
if (!list || !stage) return;
const roles = Array.from(list.children);
const scenes = Array.from(stage.children);
const name = document.querySelector("[data-stage-name]");
let current = 0;
let held = false;
const show = (n) => {
current = n;
roles.forEach((role, i) => role.classList.toggle("is-on", i === n));
scenes.forEach((scene, i) => scene.classList.toggle("is-on", i === n));
name.textContent = roles[n].querySelector(".role__company").textContent;
};
roles.forEach((role, n) => {
role.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { held = true; show(n); } });
role.addEventListener("click", () => {
show(n);
const { top, bottom } = stage.getBoundingClientRect();
if (top < 64 || bottom > innerHeight) stage.scrollIntoView({ block: "center", behavior: "smooth" });
});
});
list.addEventListener("pointerleave", () => { held = false; });
stage.addEventListener("animationiteration", (e) => {
if (!held && scenes[current].contains(e.target)) show((current + 1) % roles.length);
});
new IntersectionObserver(([entry]) => list.classList.toggle("is-playing", entry.isIntersecting), { threshold: 0.3 }).observe(stage);
show(0);
}
return { initRoles };
})();
M[5] = (() => {
const { initDeckViewer } = M[0];
const { initDeckStrips } = M[1];
const { initCopyEmail } = M[2];
const { initMotion } = M[3];
const { initRoles } = M[4];
const nav = document.querySelector("[data-nav]");
const sentinel = document.createElement("i"); // leaves the screen as soon as the page scrolls
sentinel.style.cssText = "position:absolute;top:0;height:1px;width:1px";
document.body.prepend(sentinel);
new IntersectionObserver(([entry]) => nav.classList.toggle("is-stuck", !entry.isIntersecting)).observe(sentinel);
initDeckStrips();
initDeckViewer(); // after the strips: a link to a slide opens it straight away
initMotion();
initRoles();
initCopyEmail();
document.getElementById("year").textContent = new Date().getFullYear();
return {  };
})();
})();
