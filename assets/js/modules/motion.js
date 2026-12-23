// The drawings loop on their own (scenes.css). This plays each one only while it is on screen.
export function initMotion() {
  document.documentElement.classList.add("has-motion");
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((e) => e.target.classList.toggle("is-live", e.isIntersecting));
  }, { rootMargin: "80px 0px" });
  document.querySelectorAll(".scene").forEach((scene) => observer.observe(scene));
}
