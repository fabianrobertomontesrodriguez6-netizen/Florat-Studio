// ===== Lógica de PROGRAMAS (filtro dinámico sin recargar) =====
const JSON_URL = "data/programas.json";
const filtrosContainer = document.querySelector(".filtros");
const proyectosGrid = document.getElementById("proyectosGrid");

let proyectos = [];
let filtroActual = "todos";

// Cargar programas desde JSON
async function cargarProyectos() {
  try {
    const respuesta = await fetch(JSON_URL);
    if (!respuesta.ok) throw new Error("No se pudo cargar la base de datos");
    proyectos = await respuesta.json();

    if (!Array.isArray(proyectos) || proyectos.length === 0) {
      mostrarSinProgramas();
      return;
    }

    crearBotonesFiltro();
    renderProyectos(filtroActual);
  } catch (error) {
    console.error(error);
    if (proyectosGrid) {
      proyectosGrid.innerHTML = `
        <div class="empty-state">
          <p>⚠️ No se pudieron cargar los programas.</p>
          <p>Asegúrate de que el archivo <code>data/programas.json</code> exista en el repositorio.</p>
        </div>
      `;
    }
  }
}

// Estado vacío: todavía no hay programas desarrollados
function mostrarSinProgramas() {
  if (filtrosContainer) filtrosContainer.style.display = "none";
  if (!proyectosGrid) return;

  proyectosGrid.innerHTML = `
    <div class="empty-state">
      <div class="empty-state-icon" aria-hidden="true">🛠️</div>
      <h2>Ninguno desarrollado todavía</h2>
      <p>Estamos trabajando en nuevos programas para Florat Studio. Vuelve pronto.</p>
    </div>
  `;
}

// Crear botones de filtro dinámicamente
function crearBotonesFiltro() {
  if (!filtrosContainer) return;

  const categorias = ["todos", ...new Set(proyectos.map(p => p.categoria))];

  filtrosContainer.innerHTML = "";

  categorias.forEach(cat => {
    const btn = document.createElement("button");
    btn.className = `filtro-btn ${cat === filtroActual ? "activo" : ""}`;
    btn.dataset.filter = cat;
    btn.setAttribute("role", "tab");
    btn.setAttribute("aria-selected", cat === filtroActual);
    btn.textContent = cat === "todos" ? "Todos" : cat.charAt(0).toUpperCase() + cat.slice(1);

    btn.addEventListener("click", () => {
      filtrosContainer.querySelectorAll(".filtro-btn").forEach(b => {
        b.classList.remove("activo");
        b.setAttribute("aria-selected", "false");
      });
      btn.classList.add("activo");
      btn.setAttribute("aria-selected", "true");
      filtroActual = cat;
      renderProyectos(cat);
    });

    filtrosContainer.appendChild(btn);
  });
}

// Renderizar tarjetas
function renderProyectos(filtro) {
  if (!proyectosGrid) return;

  proyectosGrid.innerHTML = "";

  const filtrados = filtro === "todos"
    ? proyectos
    : proyectos.filter(p => p.categoria === filtro);

  if (filtrados.length === 0) {
    proyectosGrid.innerHTML = `
      <div class="empty-state">
        No se encontraron programas en esta categoría.
      </div>
    `;
    return;
  }

  filtrados.forEach((proyecto, index) => {
    const card = document.createElement("article");
    card.className = "proyecto-card scroll-reveal";
    card.style.animationDelay = `${index * 0.08}s`;
    card.dataset.categoria = proyecto.categoria;

    const imagenHtml = proyecto.imagen
      ? `<img src="${proyecto.imagen}" alt="${proyecto.titulo}" loading="lazy" onerror="this.style.display='none'; this.previousElementSibling.style.display='flex';">`
      : `<div class="proyecto-imagen-placeholder"></div>`;

    const placeholderHtml = proyecto.imagen
      ? ""
      : `<div class="proyecto-imagen-placeholder">Sin imagen</div>`;

    // Botones de descarga (solo se muestran enlaces con URL definida)
    const enlacesValidos = Array.isArray(proyecto.enlaces)
      ? proyecto.enlaces.filter(enl => enl.url && enl.url.trim() !== "")
      : [];

    const enlacesHtml = enlacesValidos.length > 0
      ? enlacesValidos.map(enl => `
          <a href="${enl.url}" class="btn-descarga ${enl.tipo === 'itch' ? 'itch' : 'github'}" target="_blank" rel="noopener noreferrer">
            ${enl.etiqueta || 'Descargar'}
          </a>
        `).join("")
      : `<a href="#" class="btn-descarga" disabled>Sin enlace</a>`;

    const detalleHref = `programa.html?id=${encodeURIComponent(proyecto.id)}`;

    card.innerHTML = `
      <a class="proyecto-enlace" href="${detalleHref}" aria-label="Ver README y descargas de ${proyecto.titulo}">
        <div class="proyecto-imagen">
          ${imagenHtml}
          ${placeholderHtml}
        </div>
        <div class="proyecto-info">
          <span class="proyecto-categoria">${proyecto.categoria.toUpperCase()}</span>
          <h3 class="proyecto-titulo">${proyecto.titulo}</h3>
          <p class="proyecto-descripcion">${proyecto.descripcion}</p>
          <div class="proyecto-meta">
            <span><strong>Autor:</strong> ${proyecto.autor}</span>
            <span><strong>Tamaño:</strong> ${proyecto.tamaño}</span>
          </div>
          <span class="proyecto-ver">Ver README y capturas →</span>
        </div>
      </a>
      ${window.floratHtmlMetricas ? window.floratHtmlMetricas("programa", proyecto) : ""}
      <div class="proyecto-footer">
        ${enlacesHtml}
      </div>
    `;

    proyectosGrid.appendChild(card);
  });

  // Descargas totales y me gusta / no me gusta
  if (typeof window.floratActivarMetricas === "function") {
    window.floratActivarMetricas(proyectosGrid);
  }

  // Activar animaciones de entrada
  if (typeof window.initScrollReveal === "function") {
    window.initScrollReveal();
  }
}

// Inicializar solo si estamos en la página de programas
if (proyectosGrid) {
  cargarProyectos();
}
