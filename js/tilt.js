// Cards par 3D tilt (sirf mouse wale device par)
(function () {
  if (matchMedia("(hover: none)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.addEventListener("mousemove", (e) => {
    const c = e.target.closest && e.target.closest(".stat");
    document.querySelectorAll(".stat.tilt").forEach((s) => { if (s !== c) { s.classList.remove("tilt"); s.style.transform = ""; } });
    if (!c) return;
    const r = c.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - .5;
    const y = (e.clientY - r.top) / r.height - .5;
    c.classList.add("tilt");
    c.style.transform = `perspective(800px) rotateY(${x * 14}deg) rotateX(${-y * 14}deg) translateY(-4px)`;
  });
  document.addEventListener("mouseleave", () => {
    document.querySelectorAll(".stat.tilt").forEach((s) => { s.classList.remove("tilt"); s.style.transform = ""; });
  });
})();