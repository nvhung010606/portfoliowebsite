// "Where I've worked": each role has its own little scene (scenes.css, "work"). They play one
// after another; pointing at a role, or tapping it, shows its scene straight away.
export function initRoles() {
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

  // a scene has played through once: on to the next role
  stage.addEventListener("animationiteration", (e) => {
    if (!held && scenes[current].contains(e.target)) show((current + 1) % roles.length);
  });

  // the other roles fade only while the drawing is in view, so the list stays easy to read
  new IntersectionObserver(([entry]) => list.classList.toggle("is-playing", entry.isIntersecting), { threshold: 0.3 }).observe(stage);
  show(0);
}
