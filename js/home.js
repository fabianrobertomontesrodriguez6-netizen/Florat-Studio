// ===== Lógica de HOME (todoEditable desde data/home.json) =====
const JSON_URL = "data/home.json";

// Elementos
const navLogo = document.getElementById("nav-logo");
const navLinks = document.getElementById("nav-links");
const navDonate = document.getElementById("nav-donate");
const announcement = document.getElementById("announcement");
const announcementText = document.getElementById("announcement-text");
const heroEyebrow = document.getElementById("hero-eyebrow");
const heroTitle = document.getElementById("hero-title");
const heroLead = document.getElementById("hero-lead");
const heroActions = document.getElementById("hero-actions");
const aboutEyebrow = document.getElementById("about-eyebrow");
const aboutTitle = document.getElementById("about-title");
const aboutSubhead = document.getElementById("about-subhead");
const aboutCards = document.getElementById("about-cards");
const featuredEyebrow = document.getElementById("featured-eyebrow");
const featuredTitle = document.getElementById("featured-title");
const featuredSubhead = document.getElementById("featured-subhead");
const featuredGrid = document.getElementById("featured-grid");
const footerLogo = document.getElementById("footer-logo");
const footerBrandText = document.getElementById("footer-brand-text");
const footerLinksTitle = document.getElementById("footer-links-title");
const footerLinksList = document.getElementById("footer-links-list");
const footerCopy = document.getElementById("footer-copy");

let datosHome = {};

// Cargar home.json
async function cargarHome() {
  try {
    const respuesta = await fetch(JSON_URL);
    if (!respuesta.ok) throw new Error("No se pudo cargar data/home.json");
    datosHome = await respuesta.json();

    renderNavbar();
    renderAnnouncement();
    renderHero();
    renderAbout();
    renderFeatured();
    renderFooter();
  } catch (error) {
    console.error(error);
    document.body.insertAdjacentHTML("afterbegin", `
      <div style="padding:20px;background:#fee2e2;color:#991b1b;border:1px solid #fecaca;">
        ⚠️ No se pudo cargar <code>data/home.json</code>. Asegúrate de que exista en el repositorio y de usar un servidor local (no abrir el archivo directamente).
      </div>
    `);
    // Fallback: mostrar navegación por defecto aunque falle el JSON
    renderNavbarFallback();
  }
}

// ---- Navbar fallback (si falla el JSON) ----
function renderNavbarFallback() {
  if (navLogo) navLogo.innerHTML = "Florat<span>Studio</span>";
  if (navDonate) navDonate.href = "https://www.qvapay.com/payme/rockosempi?link=Donaci%C3%B3n";
  if (navLinks) {
    navLinks.innerHTML = "";
    const links = [
      { label: "HOME", href: "index.html" },
      { label: "JUEGOS", href: "juegos.html" },
      { label: "PROGRAMAS", href: "programas.html" },
      { label: "AUTORES", href: "autores.html" }
    ];
    links.forEach(link => {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = link.href;
      a.className = "nav-link";
      a.textContent = link.label;
      const path = window.location.pathname.split("/").pop() || "index.html";
      if (a.href.endsWith(path)) a.classList.add("active");
      li.appendChild(a);
      navLinks.appendChild(li);
    });
  }
}

// ---- Navbar ----
function renderNavbar() {
  const navbar = datosHome.navbar || {};
  if (navLogo && navbar.logo) navLogo.innerHTML = navbar.logo;
  if (navDonate && navbar.donateUrl) navDonate.href = navbar.donateUrl;

  if (navLinks && navbar.links) {
    navLinks.innerHTML = "";
    navbar.links.forEach(link => {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = link.href;
      a.className = "nav-link";
      a.textContent = link.label;
      // Resaltar activo según ruta actual
      const path = window.location.pathname.split("/").pop() || "index.html";
      if (a.href.endsWith(path)) a.classList.add("active");
      li.appendChild(a);
      navLinks.appendChild(li);
    });
  }
}

// ---- Announcement ----
function renderAnnouncement() {
  const ann = datosHome.announcement || {};
  if (!announcement || !announcementText) return;

  if (ann.enabled && ann.text) {
    announcement.style.display = "block";
    announcementText.innerHTML = ann.text;
    // Clase de color según tipo
    announcement.className = "announcement " + (ann.type || "info");
  } else {
    announcement.style.display = "none";
  }
}

// ---- Hero ----
function renderHero() {
  const h = datosHome.hero || {};
  if (heroEyebrow && h.eyebrow) heroEyebrow.textContent = h.eyebrow;
  if (heroTitle && h.title) heroTitle.innerHTML = h.title;
  if (heroLead && h.lead) heroLead.innerHTML = h.lead;

  if (heroActions && h.actions) {
    heroActions.innerHTML = "";
    h.actions.forEach(action => {
      const btn = document.createElement("a");
      btn.href = action.href || "#";
      btn.className = "btn " + (action.type === "outline" ? "btn-outline" : "btn-primary");
      btn.textContent = action.label;
      heroActions.appendChild(btn);
    });
  }
}

// ---- About ----
function renderAbout() {
  const a = datosHome.about || {};
  if (aboutEyebrow && a.eyebrow) aboutEyebrow.textContent = a.eyebrow;
  if (aboutTitle && a.title) aboutTitle.textContent = a.title;
  if (aboutSubhead && a.subhead) aboutSubhead.textContent = a.subhead;

  if (aboutCards && a.cards) {
    aboutCards.innerHTML = "";
    a.cards.forEach(card => {
      const el = document.createElement("div");
      el.className = "about-card";
      el.innerHTML = `
        <h3>${card.name}</h3>
        <p>${card.description}</p>
      `;
      aboutCards.appendChild(el);
    });
  }
}

// ---- Featured / Recomendados ----
function renderFeatured() {
  const f = datosHome.featured || {};
  if (featuredEyebrow && f.eyebrow) featuredEyebrow.textContent = f.eyebrow;
  if (featuredTitle && f.title) featuredTitle.textContent = f.title;
  if (featuredSubhead && f.subhead) featuredSubhead.textContent = f.subhead;

  if (featuredGrid && f.products) {
    featuredGrid.innerHTML = "";
    f.products.forEach(p => {
      const card = document.createElement("article");
      card.className = "proyecto-card scroll-reveal";
      card.style.animationDelay = `${p.id * 0.08}s`;

      const imagenHtml = p.imagen
        ? `<img src="${p.imagen}" alt="${p.titulo}" loading="lazy" onerror="this.style.display='none'; this.previousElementSibling.style.display='flex';">`
        : `<div class="proyecto-imagen-placeholder"></div>`;

      const placeholderHtml = p.imagen ? "" : `<div class="proyecto-imagen-placeholder">Sin imagen</div>`;

      const enlacesValidos = Array.isArray(p.enlaces)
        ? p.enlaces.filter(enl =>
            (enl.url && enl.url.trim() !== "") || (enl.repo && enl.repo.trim() !== "")
          )
        : [];

      const enlacesHtml = enlacesValidos.length > 0
        ? enlacesValidos.map(enl => window.crearEnlaceDescarga(enl)).join("")
        : `<a href="#" class="btn-descarga" disabled>Sin enlace</a>`;

      const tipoDetalle = p.tipo === "programa" ? "programa" : "juego";
      const detalleHref = `${tipoDetalle}.html?id=${encodeURIComponent(p.id)}`;

      card.innerHTML = `
        <a class="proyecto-enlace" href="${detalleHref}" aria-label="Ver README y descargas de ${p.titulo}">
          <div class="proyecto-imagen">${imagenHtml}${placeholderHtml}</div>
          <div class="proyecto-info">
            <span class="proyecto-categoria">${p.categoria.toUpperCase()}</span>
            <h3 class="proyecto-titulo">${p.titulo}</h3>
            <p class="proyecto-descripcion">${p.descripcion}</p>
            <div class="proyecto-meta">
              <span><strong>Autor:</strong> ${p.autor}</span>
              <span><strong>Tamaño:</strong> ${p.tamaño}</span>
            </div>
            <span class="proyecto-ver">Ver README y capturas →</span>
          </div>
        </a>
        ${window.floratHtmlMetricas ? window.floratHtmlMetricas(tipoDetalle, p) : ""}
        <div class="proyecto-footer">${enlacesHtml}</div>
      `;
      featuredGrid.appendChild(card);
    });

    // Actualizar los botones al último release disponible en GitHub
    if (typeof window.actualizarEnlacesRelease === "function") {
      window.actualizarEnlacesRelease(featuredGrid);
    }

    // Descargas totales y me gusta / no me gusta
    if (typeof window.floratActivarMetricas === "function") {
      window.floratActivarMetricas(featuredGrid);
    }

    // Activar animaciones de entrada
    if (typeof window.initScrollReveal === "function") {
      window.initScrollReveal();
    }
  }
}

// ---- Footer ----
function renderFooter() {
  const f = datosHome.footer || {};
  if (footerLogo && f.brand) footerLogo.innerHTML = f.brand;
  if (footerBrandText && f.brandText) footerBrandText.textContent = f.brandText;
  if (footerLinksTitle && f.linksTitle) footerLinksTitle.textContent = f.linksTitle;
  if (footerCopy && f.copy) footerCopy.innerHTML = f.copy;

  if (footerLinksList && f.links) {
    footerLinksList.innerHTML = "";
    f.links.forEach(link => {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = link.href;
      a.textContent = link.label;
      li.appendChild(a);
      footerLinksList.appendChild(li);
    });
  }
}

// ---- Inicializar ----
cargarHome();
