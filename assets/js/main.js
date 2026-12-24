// Entry point. Everything here is an extra: the page reads and works without it.
import { initDeckViewer } from "./modules/deck-viewer.js";
import { initDeckStrips } from "./modules/deck-strip.js";
import { initCopyEmail } from "./modules/copy-email.js";
import { initMotion } from "./modules/motion.js";
import { initRoles } from "./modules/roles.js";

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
