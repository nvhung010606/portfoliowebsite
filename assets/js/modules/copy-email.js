// Copy-to-clipboard buttons ([data-copy]). A small pill says "Copy" next to the mouse;
// after a click or tap it confirms the result, on touch and keyboard too.
export function initCopyEmail() {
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
