// ===== Año en el footer =====
const yearEl = document.getElementById("year");
if (yearEl) {
  yearEl.textContent = new Date().getFullYear();
}

// ===== Resaltar enlace activo según la página actual =====
function setActiveNav() {
  const path = window.location.pathname.split("/").pop() || "index.html";
  const links = document.querySelectorAll(".nav-link");

  links.forEach(link => {
    const href = link.getAttribute("href");
    if (href === path) {
      link.classList.add("active");
    } else {
      link.classList.remove("active");
    }
  });
}

setActiveNav();

// ===== Animaciones al hacer scroll (Intersection Observer) =====
function initScrollReveal() {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("revealed");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1, rootMargin: "0px 0px -50px 0px" }
  );

  document.querySelectorAll(".scroll-reveal").forEach((el) => {
    observer.observe(el);
  });
}

// Exponer para que los renderizadores de juegos/programas/home la llamen
window.initScrollReveal = initScrollReveal;

// Inicializar en páginas que ya tengan tarjetas estáticas
if (document.querySelectorAll(".scroll-reveal").length > 0) {
  initScrollReveal();
}
