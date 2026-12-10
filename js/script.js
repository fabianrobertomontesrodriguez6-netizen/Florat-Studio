// ===== Año en el footer =====
const yearEl = document.getElementById("year");
if (yearEl) {
  yearEl.textContent = new Date().getFullYear();
}

// ===== Resaltar enlace activo según la página actual =====
function setActiveNav() {
  const path = window.location.pathname.split("/").pop() || "index.html";
  const equivalencias = {
    "juego.html": "juegos.html",
    "programa.html": "programas.html"
  };
  const rutaActiva = equivalencias[path] || path;
  const links = document.querySelectorAll(".nav-link");

  links.forEach(link => {
    const href = link.getAttribute("href");
    if (href === rutaActiva) {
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

// ===== Descargas desde GitHub Releases (siempre la última versión) =====
// Los enlaces con "repo" en el JSON apuntan automáticamente al último
// release publicado. Si además se indica "asset", se usa el archivo con
// ese nombre; si no, se toma el único archivo subido al release.
const FLORAT_RELEASES_CACHE_KEY = "florat-releases-cache-v1";
const FLORAT_RELEASES_CACHE_TTL = 5 * 60 * 1000;
const floratReleaseRequests = new Map();

function floratLeerCacheReleases() {
  try {
    return JSON.parse(sessionStorage.getItem(FLORAT_RELEASES_CACHE_KEY)) || {};
  } catch {
    return {};
  }
}

function floratGuardarCacheReleases(cache) {
  try {
    sessionStorage.setItem(FLORAT_RELEASES_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // sessionStorage no disponible (modo privado, etc.)
  }
}

function floratUrlUltimoRelease(repo, asset) {
  const base = `https://github.com/${repo}/releases/latest`;
  return asset ? `${base}/download/${encodeURIComponent(asset)}` : base;
}

async function floratObtenerUltimoRelease(repo, asset) {
  const clave = `${repo}::${asset}`;
  const cache = floratLeerCacheReleases();
  const guardado = cache[clave];

  if (guardado && Date.now() - guardado.fecha < FLORAT_RELEASES_CACHE_TTL) {
    return guardado.datos;
  }

  if (floratReleaseRequests.has(clave)) {
    return floratReleaseRequests.get(clave);
  }

  const peticion = (async () => {
    const respuesta = await fetch(
      `https://api.github.com/repos/${repo}/releases/latest`,
      { headers: { Accept: "application/vnd.github+json" } }
    );

    if (!respuesta.ok) {
      throw new Error(`GitHub respondió ${respuesta.status} para ${repo}`);
    }

    const release = await respuesta.json();
    const assets = Array.isArray(release.assets) ? release.assets : [];
    let elegido = null;

    if (asset) {
      const buscado = asset.toLowerCase();
      elegido = assets.find(a => a.name.toLowerCase() === buscado)
        || assets.find(a => a.name.toLowerCase().includes(buscado));
    }

    if (!elegido && assets.length === 1) {
      elegido = assets[0];
    }

    return {
      // Si no se encuentra el archivo, no cambiamos el enlace: el botón
      // conserva la descarga directa del último release.
      url: elegido ? elegido.browser_download_url : "",
      version: release.tag_name || release.name || ""
    };
  })();

  floratReleaseRequests.set(clave, peticion);

  try {
    const datos = await peticion;
    cache[clave] = { fecha: Date.now(), datos };
    floratGuardarCacheReleases(cache);
    return datos;
  } finally {
    floratReleaseRequests.delete(clave);
  }
}

// Genera el HTML de un botón de descarga. Acepta enlaces normales (url)
// o enlaces automáticos a GitHub Releases (repo + asset opcional).
function crearEnlaceDescarga(enl) {
  const tipo = enl.tipo === "itch" ? "itch" : "github";
  const url = (enl.url || "").trim();
  const repo = (enl.repo || "").trim();
  const asset = (enl.asset || "").trim();
  const etiqueta = enl.etiqueta || "Descargar";

  if (!url && !repo) return "";

  const href = url || floratUrlUltimoRelease(repo, asset);
  const atributosRelease = repo
    ? ` data-release-repo="${repo}" data-release-asset="${asset}"`
    : "";

  return `<a href="${href}" class="btn-descarga ${tipo}" target="_blank" rel="noopener noreferrer"${atributosRelease}>${etiqueta}</a>`;
}

// Revisa los botones generados y los actualiza al release más reciente.
async function actualizarEnlacesRelease(contenedor = document) {
  const enlaces = contenedor.querySelectorAll("[data-release-repo]");

  await Promise.all(Array.from(enlaces).map(async (enlace) => {
    const repo = enlace.dataset.releaseRepo;
    const asset = enlace.dataset.releaseAsset || "";

    try {
      const release = await floratObtenerUltimoRelease(repo, asset);
      if (release.url) enlace.href = release.url;
      if (release.version) {
        enlace.title = `Última versión: ${release.version}`;
        enlace.dataset.version = release.version;
      }
    } catch (error) {
      // Si la API falla, el botón conserva su enlace directo de respaldo:
      // .../releases/latest/download/ARCHIVO
      console.warn(`No se pudo consultar el último release de ${repo}:`, error);
    }
  }));
}

window.crearEnlaceDescarga = crearEnlaceDescarga;
window.actualizarEnlacesRelease = actualizarEnlacesRelease;
