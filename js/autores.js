// ===== Lógica de AUTORES (todoEditable desde data/autores.json) =====
const JSON_URL = "data/autores.json";

// Elementos
const navLogo = document.getElementById("nav-logo");
const navLinks = document.getElementById("nav-links");
const navDonate = document.getElementById("nav-donate");
const autoresEyebrow = document.getElementById("autores-eyebrow");
const autoresTitle = document.getElementById("autores-title");
const autoresLead = document.getElementById("autores-lead");
const sectionEyebrow = document.getElementById("autores-section-eyebrow");
const sectionTitle = document.getElementById("autores-section-title");
const sectionSubhead = document.getElementById("autores-section-subhead");
const autoresGrid = document.getElementById("autores-grid");
const footerLogo = document.getElementById("footer-logo");
const footerBrandText = document.getElementById("footer-brand-text");
const footerLinksTitle = document.getElementById("footer-links-title");
const footerLinksList = document.getElementById("footer-links-list");
const footerCopy = document.getElementById("footer-copy");

let datosAutores = {};

// Cargar autores.json
async function cargarAutores() {
  try {
    const respuesta = await fetch(JSON_URL);
    if (!respuesta.ok) throw new Error("No se pudo cargar data/autores.json");
    datosAutores = await respuesta.json();

    renderNavbar();
    renderCabecera();
    renderAutores();
    renderFooter();
    marcarEnlaceActivo();
  } catch (error) {
    console.error(error);
    document.body.insertAdjacentHTML("afterbegin", `
      <div style="padding:20px;background:#fee2e2;color:#991b1b;border:1px solid #fecaca;">
        ⚠️ No se pudo cargar <code>data/autores.json</code>. Asegúrate de que exista en el repositorio y de usar un servidor local (no abrir el archivo directamente).
      </div>
    `);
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
  const navbar = datosAutores.navbar || {
    logo: "Florat<span>Studio</span>",
    links: [
      { label: "HOME", href: "index.html" },
      { label: "JUEGOS", href: "juegos.html" },
      { label: "PROGRAMAS", href: "programas.html" },
      { label: "AUTORES", href: "autores.html" }
    ],
    donateUrl: "https://www.qvapay.com/payme/rockosempi?link=Donaci%C3%B3n"
  };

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
      li.appendChild(a);
      navLinks.appendChild(li);
    });
  }
}

// ---- Cabecera de página ----
function renderCabecera() {
  const s = datosAutores.section || {};
  if (autoresEyebrow && s.eyebrow) autoresEyebrow.textContent = s.eyebrow;
  if (autoresTitle && s.title) autoresTitle.textContent = s.title;
  if (autoresLead && s.subhead) autoresLead.innerHTML = s.subhead || "Conoce al equipo detrás de Florat Studio.";
}

// ---- Autores ----
function renderAutores() {
  const s = datosAutores.section || {};
  if (sectionEyebrow && s.eyebrow) sectionEyebrow.textContent = s.eyebrow;
  if (sectionTitle && s.title) sectionTitle.textContent = s.title;
  if (sectionSubhead && s.subhead) sectionSubhead.textContent = s.subhead;

  if (autoresGrid && datosAutores.autores) {
    autoresGrid.innerHTML = "";
    datosAutores.autores.forEach(autor => {
      const card = document.createElement("div");
      card.className = "autor-card";

      const socialHtml = (autor.social || []).map(s => `
        <a href="${s.url}" class="social-link" target="_blank" rel="noopener noreferrer">${s.label}</a>
      `).join("");

      const avatar = String(autor.avatar || "").trim();
      const avatarEsImagen =
        /^(https?:\/\/|\.{0,2}\/|assets\/)/i.test(avatar) ||
        /\.(png|jpe?g|webp|gif|avif|svg)(\?.*)?$/i.test(avatar);
      const inicial = (autor.nombre || "?").trim().charAt(0).toUpperCase();
      const avatarHtml = avatarEsImagen
        ? `<img src="${avatar}" alt="${autor.nombre}" loading="lazy" onerror="this.parentElement.textContent='${inicial}';">`
        : avatar;

      card.innerHTML = `
        <div class="autor-avatar">${avatarHtml}</div>
        <h3 class="autor-nombre">${autor.nombre}</h3>
        <p class="autor-rol">${autor.rol}</p>
        <div class="autor-social">${socialHtml}</div>
      `;
      autoresGrid.appendChild(card);
    });
  }
}

// ---- Footer ----
function renderFooter() {
  const f = {
    brand: "Florat<span>Studio</span>",
    brandText: "Proyectos descargables gratuitos.",
    linksTitle: "Enlaces",
    links: [
      { label: "Home", href: "index.html" },
      { label: "Juegos", href: "juegos.html" },
      { label: "Programas", href: "programas.html" },
      { label: "Autores", href: "autores.html" }
    ],
    copy: "&copy; <span id=\"year\"></span> Florat Studio. Hecho con ❤️ por Fabian Roberto y Brayan Manuel."
  };

  if (footerLogo) footerLogo.innerHTML = f.brand;
  if (footerBrandText) footerBrandText.textContent = f.brandText;
  if (footerLinksTitle) footerLinksTitle.textContent = f.linksTitle;
  if (footerCopy) footerCopy.innerHTML = f.copy;

  if (footerLinksList) {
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

// ---- Resaltar enlace activo ----
function marcarEnlaceActivo() {
  const path = window.location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".nav-link").forEach(link => {
    if (link.href.endsWith(path)) link.classList.add("active");
  });
}

// ---- Inicializar ----
cargarAutores();
