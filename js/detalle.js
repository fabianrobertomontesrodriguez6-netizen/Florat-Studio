// ===== Detalle de juego/programa: README + descargas =====
const DETALLE_TIPO = document.body.dataset.detalle === "programa" ? "programa" : "juego";

const DETALLE_CONFIG = {
  juego: {
    json: "data/juegos.json",
    seccion: "Juegos",
    seccionHref: "juegos.html",
    singular: "juego",
    noEncontrado: "Juego no encontrado"
  },
  programa: {
    json: "data/programas.json",
    seccion: "Programas",
    seccionHref: "programas.html",
    singular: "programa",
    noEncontrado: "Programa no encontrado"
  }
}[DETALLE_TIPO];

const detalleEls = {
  volver: document.getElementById("detalle-volver"),
  seccion: document.getElementById("detalle-migas-seccion"),
  categoria: document.getElementById("detalle-categoria"),
  titulo: document.getElementById("detalle-titulo"),
  descripcion: document.getElementById("detalle-descripcion"),
  autor: document.getElementById("detalle-autor"),
  tamano: document.getElementById("detalle-tamano"),
  meta: document.querySelector(".detalle-meta"),
  imagenWrap: document.getElementById("detalle-imagen-wrap"),
  imagen: document.getElementById("detalle-imagen"),
  readme: document.getElementById("detalle-readme"),
  descargas: document.getElementById("detalle-descargas"),
  descargasTitulo: document.getElementById("detalle-descargas-titulo"),
  descargasGrid: document.getElementById("detalle-descargas-grid"),
  version: document.getElementById("detalle-version")
};

function escaparHtml(texto) {
  return String(texto ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function repoDelItem(item) {
  if (item.repo && String(item.repo).trim()) return String(item.repo).trim();

  const enlace = (Array.isArray(item.enlaces) ? item.enlaces : [])
    .find(enl => enl.repo && String(enl.repo).trim());

  return enlace ? String(enlace.repo).trim() : "";
}

function urlRepositorio(item) {
  const repo = repoDelItem(item);
  if (repo) return `https://github.com/${repo}`;

  const enlace = (Array.isArray(item.enlaces) ? item.enlaces : [])
    .find(enl => enl.url && String(enl.url).trim());

  return enlace ? String(enlace.url).trim() : "#";
}

function candidatosReadme(item) {
  const candidatos = [];

  if (item.readme && String(item.readme).trim()) {
    candidatos.push(String(item.readme).trim());
  }

  const repo = repoDelItem(item);
  if (repo) {
    candidatos.push(
      `https://raw.githubusercontent.com/${repo}/HEAD/README.md`,
      `https://raw.githubusercontent.com/${repo}/HEAD/readme.md`,
      `https://raw.githubusercontent.com/${repo}/HEAD/Readme.md`
    );
  }

  return [...new Set(candidatos)];
}

async function obtenerReadme(item) {
  for (const url of candidatosReadme(item)) {
    try {
      const respuesta = await fetch(url);
      if (respuesta.ok) {
        return { url, markdown: await respuesta.text() };
      }
    } catch (error) {
      console.warn("No se pudo probar el README en", url, error);
    }
  }

  return null;
}

function basesReadme(readmeUrl) {
  try {
    const url = new URL(readmeUrl);
    const partes = url.pathname.split("/").filter(Boolean);

    if (url.hostname === "raw.githubusercontent.com" && partes.length >= 3) {
      const [owner, repo, ...resto] = partes;
      const branch = resto.shift();
      const carpeta = resto.slice(0, -1).join("/");
      const prefijo = carpeta ? `${carpeta}/` : "";

      return {
        imagenes: `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${prefijo}`,
        enlaces: `https://github.com/${owner}/${repo}/blob/${branch}/${prefijo}`
      };
    }

    const dir = new URL(".", url).href;
    return { imagenes: dir, enlaces: dir };
  } catch {
    return { imagenes: "", enlaces: "" };
  }
}

function esUrlAbsoluta(valor) {
  return /^(https?:)?\/\//i.test(valor) || /^(#|data:|mailto:|tel:)/i.test(valor);
}

function arreglarEnlacesReadme(contenedor, readmeUrl) {
  const bases = basesReadme(readmeUrl);

  contenedor.querySelectorAll("img[src], source[src]").forEach((img) => {
    const src = img.getAttribute("src");
    if (!src || esUrlAbsoluta(src)) return;

    try {
      img.setAttribute("src", new URL(src, bases.imagenes).href);
    } catch {
      // Si la ruta no se puede resolver, se deja tal cual.
    }
  });

  contenedor.querySelectorAll("a[href]").forEach((enlace) => {
    const href = enlace.getAttribute("href");
    if (!href || href.startsWith("#")) return;

    if (!esUrlAbsoluta(href)) {
      try {
        enlace.setAttribute("href", new URL(href, bases.enlaces).href);
      } catch {
        return;
      }
    }

    if (/^https?:\/\//i.test(enlace.getAttribute("href"))) {
      enlace.target = "_blank";
      enlace.rel = "noopener noreferrer";
    }
  });
}

function mostrarNoEncontrado(mensaje) {
  document.title = `${DETALLE_CONFIG.noEncontrado} | Florat Studio`;

  if (detalleEls.categoria) detalleEls.categoria.textContent = DETALLE_CONFIG.seccion.toUpperCase();
  if (detalleEls.titulo) detalleEls.titulo.textContent = DETALLE_CONFIG.noEncontrado;
  if (detalleEls.descripcion) detalleEls.descripcion.textContent = mensaje;
  if (detalleEls.meta) detalleEls.meta.hidden = true;
  if (detalleEls.imagenWrap) detalleEls.imagenWrap.hidden = true;
  if (detalleEls.descargas) detalleEls.descargas.hidden = true;

  if (detalleEls.readme) {
    detalleEls.readme.innerHTML = `
      <div class="readme-error">
        <p><strong>${escaparHtml(mensaje)}</strong></p>
        <p><a href="${DETALLE_CONFIG.seccionHref}">Volver a ${DETALLE_CONFIG.seccion}</a></p>
      </div>
    `;
  }
}

function renderCabecera(item) {
  document.title = `${item.titulo || DETALLE_CONFIG.noEncontrado} | Florat Studio`;

  const metaDescripcion = document.querySelector('meta[name="description"]');
  if (metaDescripcion && item.descripcion) metaDescripcion.content = item.descripcion;

  if (detalleEls.categoria) {
    detalleEls.categoria.textContent = (item.categoria || "").toUpperCase();
  }
  if (detalleEls.titulo) detalleEls.titulo.textContent = item.titulo || "Sin título";
  if (detalleEls.descripcion) detalleEls.descripcion.textContent = item.descripcion || "";
  if (detalleEls.autor) detalleEls.autor.textContent = item.autor || "Florat Studio";
  if (detalleEls.tamano) detalleEls.tamano.textContent = item["tamaño"] || "—";

  if (item.imagen && detalleEls.imagen && detalleEls.imagenWrap) {
    detalleEls.imagen.src = item.imagen;
    detalleEls.imagen.alt = item.titulo || "";
    detalleEls.imagenWrap.hidden = false;
    detalleEls.imagen.onerror = () => {
      detalleEls.imagenWrap.hidden = true;
    };
  } else if (detalleEls.imagenWrap) {
    detalleEls.imagenWrap.hidden = true;
  }
}

function renderDescargas(item) {
  const contenedor = detalleEls.descargas;
  const grid = detalleEls.descargasGrid;

  if (!contenedor || !grid) return;

  const enlaces = (Array.isArray(item.enlaces) ? item.enlaces : []).filter(enlace =>
    (enlace.url && String(enlace.url).trim() !== "") ||
    (enlace.repo && String(enlace.repo).trim() !== "")
  );

  if (detalleEls.descargasTitulo) {
    detalleEls.descargasTitulo.textContent = `Descargar ${item.titulo || ""}`.trim();
  }

  contenedor.hidden = false;

  if (enlaces.length === 0) {
    grid.innerHTML = `
      <p class="detalle-descargas__vacio">
        Todavía no hay descargas disponibles para este ${DETALLE_CONFIG.singular}.
      </p>
    `;
    return;
  }

  grid.innerHTML = enlaces.map((enlace) => {
    const repo = (enlace.repo || "").trim();
    const asset = (enlace.asset || "").trim();
    const url = (enlace.url || "").trim() || (
      repo
        ? (asset
            ? `https://github.com/${repo}/releases/latest/download/${encodeURIComponent(asset)}`
            : `https://github.com/${repo}/releases/latest`)
        : "#"
    );

    const sistema = enlace.etiqueta || "Descargar";
    const archivo = enlace.nota || asset || (enlace.tipo === "itch" ? "Itch.io" : "Descarga directa");
    const atributosRelease = repo
      ? ` data-release-repo="${escaparHtml(repo)}" data-release-asset="${escaparHtml(asset)}"`
      : "";

    return `
      <a class="descarga-card" href="${escaparHtml(url)}" target="_blank" rel="noopener noreferrer"${atributosRelease}>
        <span class="descarga-card__sistema">${escaparHtml(sistema)}</span>
        <span class="descarga-card__archivo">${escaparHtml(archivo)}</span>
        <span class="descarga-card__accion">Descargar →</span>
      </a>
    `;
  }).join("");

  if (typeof window.actualizarEnlacesRelease === "function") {
    window.actualizarEnlacesRelease(grid)
      .then(() => {
        const enlaceConVersion = grid.querySelector("[data-version]");
        if (enlaceConVersion && detalleEls.version) {
          detalleEls.version.textContent =
            `Última versión disponible: ${enlaceConVersion.dataset.version}`;
        }
      })
      .catch(() => {
        // Si falla la consulta, los botones mantienen su descarga directa.
      });
  }
}

async function renderReadme(item) {
  const contenedor = detalleEls.readme;

  if (!contenedor) return;

  contenedor.innerHTML = `<p class="readme-estado">Cargando README…</p>`;

  const readme = await obtenerReadme(item);

  if (!readme) {
    contenedor.innerHTML = `
      <div class="readme-error">
        <p><strong>Este ${DETALLE_CONFIG.singular} todavía no tiene un README disponible.</strong></p>
        <p>Puedes ver más información en <a href="${escaparHtml(urlRepositorio(item))}" target="_blank" rel="noopener noreferrer">su repositorio</a>.</p>
      </div>
    `;
    return;
  }

  try {
    if (window.marked && typeof window.marked.parse === "function") {
      contenedor.innerHTML = window.marked.parse(readme.markdown, { gfm: true });
      arreglarEnlacesReadme(contenedor, readme.url);
    } else {
      contenedor.innerHTML = `<pre class="readme-raw"></pre>`;
      contenedor.querySelector("pre").textContent = readme.markdown;
    }
  } catch (error) {
    console.error("No se pudo renderizar el README:", error);
    contenedor.innerHTML = `
      <div class="readme-error">
        <p><strong>No se pudo mostrar el README.</strong></p>
        <p>Puedes verlo directamente en <a href="${escaparHtml(urlRepositorio(item))}" target="_blank" rel="noopener noreferrer">GitHub</a>.</p>
      </div>
    `;
  }
}

async function cargarDetalle() {
  if (detalleEls.volver) {
    detalleEls.volver.href = DETALLE_CONFIG.seccionHref;
    detalleEls.volver.textContent = `← Volver a ${DETALLE_CONFIG.seccion}`;
  }
  if (detalleEls.seccion) {
    detalleEls.seccion.textContent = DETALLE_CONFIG.seccion;
  }

  const params = new URLSearchParams(window.location.search);
  const id = params.get("id");

  if (!id) {
    mostrarNoEncontrado(`Falta el identificador del ${DETALLE_CONFIG.singular}.`);
    return;
  }

  let items;

  try {
    const respuesta = await fetch(DETALLE_CONFIG.json);
    if (!respuesta.ok) throw new Error(`No se pudo cargar ${DETALLE_CONFIG.json}`);
    items = await respuesta.json();
  } catch (error) {
    console.error(error);
    mostrarNoEncontrado(`No se pudo cargar la información del ${DETALLE_CONFIG.singular}.`);
    return;
  }

  const item = Array.isArray(items)
    ? items.find(entrada => String(entrada.id) === String(id))
    : null;

  if (!item) {
    mostrarNoEncontrado(`El ${DETALLE_CONFIG.singular} que buscas no existe o fue eliminado.`);
    return;
  }

  renderCabecera(item);
  renderDescargas(item);
  await renderReadme(item);
}

cargarDetalle();
